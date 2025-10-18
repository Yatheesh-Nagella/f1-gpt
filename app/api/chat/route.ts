import OpenAI from "openai";
import { OpenAIStream, StreamingTextResponse } from "ai";
import { DataAPIClient } from "@datastax/astra-db-ts";

const {
  ASTRA_DB_API_ENDPOINT,
  ASTRA_DB_APPLICATION_TOKEN,
  ASTRA_DB_NAMESPACE,
  ASTRA_DB_COLLECTION,
  OPENAI_API_KEY,
} = process.env;

// Validate required environment variables
if (!ASTRA_DB_API_ENDPOINT) {
  throw new Error('ASTRA_DB_API_ENDPOINT is required');
}
if (!ASTRA_DB_APPLICATION_TOKEN) {
  throw new Error('ASTRA_DB_APPLICATION_TOKEN is required');
}
if (!ASTRA_DB_COLLECTION) {
  throw new Error('ASTRA_DB_COLLECTION is required');
}
if (!OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is required');
}

const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
const client = new DataAPIClient(ASTRA_DB_APPLICATION_TOKEN);
const db = client.db(ASTRA_DB_API_ENDPOINT, { namespace: ASTRA_DB_NAMESPACE });

// --- Analytics helpers ---
const categorizeQuery = (query: string): string => {
  const lowerQuery = query?.toLowerCase?.() || "";
  if (lowerQuery.includes('2025') || lowerQuery.includes('current')) return 'current_season';
  if (lowerQuery.includes('standing') || lowerQuery.includes('championship')) return 'standings';
  if (lowerQuery.includes('driver') || lowerQuery.includes('hamilton') || lowerQuery.includes('verstappen')) return 'driver_info';
  if (lowerQuery.includes('team') || lowerQuery.includes('mercedes') || lowerQuery.includes('ferrari')) return 'team_info';
  if (lowerQuery.includes('race') || lowerQuery.includes('monaco') || lowerQuery.includes('circuit')) return 'race_info';
  if (lowerQuery.includes('rules') || lowerQuery.includes('regulation')) return 'technical';
  if (lowerQuery.includes('history') || lowerQuery.includes('record')) return 'historical';
  return 'general';
};

type VectorDoc = Record<string, any> & { similarity?: number; $similarity?: number; score?: number };

const calculateConfidence = (vectorResults: VectorDoc[]): number => {
  if (!vectorResults || vectorResults.length === 0) return 0;
  const sims = vectorResults
    .map((d) => d.$similarity ?? d.similarity ?? d.score)
    .filter((v) => typeof v === 'number') as number[];
  if (sims.length === 0) {
    return Math.min(1, vectorResults.length / 10);
  }
  const avg = sims.reduce((a, b) => a + b, 0) / sims.length;
  return Math.max(0, Math.min(1, avg));
};

const shouldFlag = (query: string, response: string): boolean => {
  const q = (query || '').toLowerCase();
  return q.includes('2025') ||
    q.includes('current') ||
    response.includes("I don't have") ||
    response.includes('check news sources') ||
    response.includes('I cannot') ||
    response.includes('not sure');
};

export async function POST(req: Request) {
  const startTime = performance.now();
  
  try {
    console.log('🚀 Chat API called');
    
    const { messages } = await req.json();
    const latestMessage = messages[messages?.length - 1]?.content as string;
    const sessionId = req.headers.get('x-session-id') || crypto.randomUUID();

    console.log('📝 Query:', latestMessage);
    console.log('🔑 Session ID:', sessionId);

    let docContext = "";

    // Create embedding
    console.log('🔮 Creating embedding...');
    const embedding = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: latestMessage,
      encoding_format: "float",
    });
    console.log('✅ Embedding created');

    // Search vector database
    let vectorResultsCount = 0;
    let vectorDocs: any[] = [];
    
    try {
      console.log('🔎 Searching Astra DB...');
      const collection = await db.collection(ASTRA_DB_COLLECTION as string);
      
      const cursor = collection.find({}, {
        sort: {
          $vector: embedding.data[0].embedding,
        },
        limit: 10,
      });
      
      const documents = await cursor.toArray();
      vectorDocs = documents || [];
      vectorResultsCount = vectorDocs.length;
      
      console.log(`✅ Found ${vectorResultsCount} documents`);
      
      const docsMap = vectorDocs.map((doc) => doc.text);
      docContext = JSON.stringify(docsMap);
    } catch (dbError: any) {
      console.error('❌ Astra DB Error:', dbError);
      console.error('Error details:', {
        message: dbError.message,
        name: dbError.name,
        stack: dbError.stack
      });
      
      return new Response(
        JSON.stringify({ 
          error: "Database error", 
          details: dbError.message 
        }), 
        { 
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Create prompt
    const template = {
      role: "system" as const,
      content: `You are an AI assistant who knows everything about Formula one. Use the below context to augment what you know about Formula one. The context will provide you with the most recent page data from wikipedia and others.
If the context doesn't include the information you need answer based on your existing knowledge and don't mention the source of your information or what the context does or doesn't include.
Format response using markdown where applicable and don't return images.
---------------
START CONTEXT
${docContext}
END CONTEXT
---------------
QUESTION: ${latestMessage}
---------------`,
    };

    // Call OpenAI
    console.log('🤖 Calling OpenAI...');
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      stream: true,
      messages: [template, ...messages],
    });
    console.log('✅ OpenAI streaming started');

    // Track analytics client-side via response header
    let fullText = "";
    const stream = OpenAIStream(response as any, {
      onToken: (token) => {
        fullText += token;
      },
      onCompletion: async () => {
        const latency = performance.now() - startTime;
        const confidence = calculateConfidence(vectorDocs as any);
        const queryType = categorizeQuery(latestMessage || '');
        const flagged = shouldFlag(latestMessage || '', fullText);
        
        // Log analytics metadata (will be picked up by client-side PostHog)
        console.log('📊 Analytics:', {
          query: latestMessage,
          response_length: fullText.length,
          confidence_score: confidence,
          latency_ms: latency,
          vector_results_count: vectorResultsCount,
          query_type: queryType,
          flagged_for_review: flagged,
        });
      },
    });

    return new StreamingTextResponse(stream, {
      headers: {
        'X-Session-Id': sessionId,
        'X-Query-Type': categorizeQuery(latestMessage || ''),
        'X-Vector-Results': vectorResultsCount.toString(),
      },
    });
    
  } catch (error: any) {
    console.error('❌ Chat API Error:', error);
    console.error('Error stack:', error.stack);
    
    return new Response(
      JSON.stringify({ 
        error: "Internal server error", 
        message: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      }), 
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}