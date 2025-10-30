import OpenAI from "openai";
import { OpenAIStream, StreamingTextResponse } from "ai";
import { DataAPIClient } from "@datastax/astra-db-ts";
import { jolpicaClient, formatJolpicaDataForContext } from "@/lib/jolpica";
import {
  classifyQuery,
  formatClassification,
  shouldUseJolpica,
  shouldUseVectorDB
} from "@/lib/queryClassifier";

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

    // Classify the query first
    const classification = classifyQuery(latestMessage);
    console.log('🏷️ Classification:', formatClassification(classification));
/*
    // DEBUG: Show routing decision
    console.log('🔍 DEBUG - Routing Decision:', {
      query: latestMessage.substring(0, 50) + '...',
      type: classification.type,
      source: classification.source,
      requiresLiveData: classification.requiresLiveData,
      shouldUseJolpica: shouldUseJolpica(classification),
      shouldUseVectorDB: shouldUseVectorDB(classification),
      confidence: classification.confidence,
    });
    */

    // NEW: Array to collect context from different sources
    let contextParts: string[] = [];
    let vectorResultsCount = 0;
    let vectorDocs: any[] = [];
    let hasLiveData = false;

    // NEW SECTION: Get live data from Jolpica API if needed
    if (shouldUseJolpica(classification)) {
      console.log('📡 Fetching live F1 data from Jolpica API...');
      try {
        const jolpicaData = await jolpicaClient.searchByQuery(latestMessage, classification.type);
        if (jolpicaData) {
          const formattedData = formatJolpicaDataForContext(jolpicaData, classification.type);
          contextParts.push(`CURRENT F1 DATA (${new Date().getFullYear()} Season):\n${formattedData}`);
          hasLiveData = true;
          console.log('✅ Jolpica data retrieved successfully');
          console.log('📊 Data preview:', formattedData.substring(0, 200) + '...');
        } else {
          console.log('⚠️ Jolpica returned null');
        }
      } catch (jolpicaError: any) {
        console.error('❌ Jolpica API error:', jolpicaError.message);
        // Continue without live data - graceful degradation
      }
    } else {
      console.log('⏭️ Skipping Jolpica API (not needed for this query)');
    }

    // MODIFIED SECTION: Vector DB search (only if needed)
    if (shouldUseVectorDB(classification)) {
      console.log('🔮 Creating embedding for vector search...');
      try {
        const embedding = await openai.embeddings.create({
          model: "text-embedding-3-small",
          input: latestMessage,
          encoding_format: "float",
        });
        console.log('✅ Embedding created');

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

        console.log(`✅ Found ${vectorResultsCount} vector documents`);

        // NEW: Add to context parts
        if (vectorResultsCount > 0) {
          const docsText = vectorDocs.map((doc: any) => doc.text).join('\n\n');
          contextParts.push(`HISTORICAL F1 KNOWLEDGE:\n${docsText}`);
        }
      } catch (dbError: any) {
        console.error('❌ Astra DB Error:', dbError);
        console.error('Error details:', {
          message: dbError.message,
          name: dbError.name,
        });
        // Continue without vector DB data
      }
    } else {
      console.log('⏭️ Skipping Vector DB (not needed for this query)');
    }

    // Build system prompt with available context
    const systemPrompt = `You are an expert Formula 1 AI assistant with access to both current and historical F1 data.

${contextParts.length > 0 ? `AVAILABLE CONTEXT:
${contextParts.join('\n\n---\n\n')}

Use this context to provide accurate, specific answers about Formula 1.` : 'No specific context available for this query, but use your general F1 knowledge.'}

FORMATTING INSTRUCTIONS:
- Write in clear, natural language
- For lists, use simple numbered format: "1. Item"
- For nested information, use plain indentation with dashes: "  - Sub-item"
- DO NOT use markdown formatting
- Do NOT use ** or __ for bold or italics
- Keep responses clean and easy to read
- Use line breaks to separate sections

CONTENT INSTRUCTIONS:
- ${hasLiveData ? 'Prioritize the CURRENT F1 DATA for questions about the 2025 season' : 'If asked about the current season without live data, acknowledge you may not have the latest information'}
- Be specific with numbers, dates, and names when available
- Present standings and results in clear, scannable format
- Do not mention your data sources - just provide the answer
- If you don't have current data for a 2025 query, be honest about it

EXAMPLE FORMAT:
The 2025 F1 teams and their drivers are:

1. Mercedes
  - Lewis Hamilton (40 years old)
  - George Russell (27 years old)

2. Red Bull Racing
  - Max Verstappen (28 years old)
  - Sergio Perez (35 years old)

3. Ferrari
  - Charles Leclerc (27 years old)
  - Carlos Sainz (30 years old)

QUESTION: ${latestMessage}`;

    const template = {
      role: "system" as const,
      content: systemPrompt,
    };

    // Call OpenAI
    console.log('🤖 Calling OpenAI with enhanced context...');
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      stream: true,
      messages: [template, ...messages],
    });
    console.log('✅ OpenAI streaming started');

    // Track analytics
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

        // Enhanced analytics logging
        console.log('📊 Analytics:', {
          query: latestMessage,
          query_type: queryType,
          classification_type: classification.type,
          data_source: classification.source,
          requires_live_data: classification.requiresLiveData,
          has_live_data: hasLiveData,
          vector_results_count: vectorResultsCount,
          response_length: fullText.length,
          confidence_score: confidence,
          latency_ms: Math.round(latency),
          flagged_for_review: flagged,
        });
      },
    });

    return new StreamingTextResponse(stream, {
      headers: {
        'X-Session-Id': sessionId,
        'X-Query-Type': classification.type,
        'X-Data-Source': classification.source,
        'X-Has-Live-Data': hasLiveData.toString(),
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