# F1-GPT 🏎️

![Next.js](https://img.shields.io/badge/Next.js_14-black?style=for-the-badge&logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-412991?style=for-the-badge&logo=openai&logoColor=white)
![Astra DB](https://img.shields.io/badge/Astra_DB-5C2D91?style=for-the-badge&logo=datastax&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![PostHog](https://img.shields.io/badge/PostHog-000000?style=for-the-badge&logo=posthog&logoColor=white)

> **The "Knowledge Cutoff" is solved.** F1-GPT is a Hybrid Intelligence Engine that fuses real-time 2025 season data with deep historical context.

**Live Demo**: [https://f1-gpt-eta.vercel.app/](https://f1-gpt-eta.vercel.app/)

---

## 🧠 The Architecture: Hybrid RAG

Most LLMs hallucinate when asked about yesterday's race. F1-GPT doesn't. We use a **Semantic Router** to intelligently direct queries between live APIs and vector storage.

```mermaid
graph TD
    A[User Query] --> B{Query Classifier}
    B -- "Who won today?" --> C[Live Data Route]
    B -- "History of Senna?" --> D[Vector Search Route]
    B -- "Compare Max vs. Lewis" --> E[Hybrid Route]
    
    C --> F[Jolpica F1 API]
    D --> G[Astra DB Vector Store]
    E --> F & G
    
    F --> H[Context Assembly]
    G --> H
    
    H --> I[OpenAI GPT-3.5]
    I --> J[Streaming Response]
```

## 🚀 Why F1-GPT?

Standard chatbots fail at sports because the data changes every millisecond. F1-GPT solves this with a **Federated Retrieval System**:

1.  **Zero Hallucinations on Stats**: We bypass the LLM for stats. When you ask "Who is leading?", we fetch the exact JSON from the Jolpica API.
2.  **Deep Historical Context**: We scraped Wikipedia's entire F1 history and indexed it in **DataStax Astra DB**. Ask about the 1950 season or the 2025 season—we cover both.
3.  **Premium UX**: No generic chat bubbles. We built a custom **Glassmorphism UI** with vanilla CSS to match the high-tech aesthetic of Formula 1.

## 🎯 Features

### Core Capabilities
- **⚡ Real-Time 2025 Data**: Live standings, race results, and schedules via Jolpica API.
- **📚 Vector Knowledge Base**: Semantic search through decades of F1 history.
- **🧠 Smart Routing**: The system knows *where* to look before it answers.
- **🌊 Streamed Responses**: Low-latency text generation that feels instant.
- **📊 Analytics**: Full query observability via PostHog.

### User Experience
- **Glassmorphism Design**: A stunning, translucent UI with animated background orbs.
- **Smart Suggestions**: Context-aware prompt starters.
- **Feedback Loop**: Integrated user feedback (👍/👎) to fine-tune the RAG pipeline.

## 🛠️ Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Vanilla CSS (No Tailwind).
- **AI Engine**: OpenAI GPT-3.5-turbo + `text-embedding-3-small`.
- **Vector DB**: DataStax Astra DB (Serverless).
- **Live Data**: Jolpica F1 API (The new standard for F1 data).
- **Deployment**: Vercel Edge Functions.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- DataStax Astra DB account
- OpenAI API key

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Yatheesh-Nagella/f1-gpt.git
   cd f1-gpt
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env.local` file:
   ```env
   OPENAI_API_KEY=your_key
   ASTRA_DB_API_ENDPOINT=your_endpoint
   ASTRA_DB_APPLICATION_TOKEN=your_token
   ASTRA_DB_COLLECTION=f1gpt
   ```

4. **Seed the database** (First time only)
   ```bash
   npm run seed
   ```
   *This scrapes F1 history and populates your vector store.*

5. **Start the engine**
   ```bash
   npm run dev
   ```

## 📁 Project Structure

```
f1-gpt/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts              # Hybrid RAG: Jolpica API + Astra DB + OpenAI streaming
│   ├── components/
│   │   ├── Bubble.tsx                # Chat message bubble with feedback buttons
│   │   ├── LoadingBubble.tsx         # Animated loading indicator
│   │   ├── PromptSuggestionButton.tsx # Individual suggestion card
│   │   └── PromptSuggestionsRow.tsx  # Grid of prompt suggestions
│   ├── providers/
│   │   └── PostHogProvider.tsx       # PostHog analytics initialization
│   ├── global.css                    # Global styles and animations
│   ├── layout.tsx                    # Root layout with metadata
│   └── page.tsx                      # Main chat interface
├── lib/
│   ├── jolpica.ts                    # Jolpica F1 API client
│   └── queryClassifier.ts            # Query classification & routing logic
├── scripts/
│   └── loaddb.ts                     # Database seeding script (Puppeteer + LangChain)
```

## 🤝 Contributing

Got a better way to calculate tire degradation? Fork it.
1. Fork the repo
2. Create your feature branch (`git checkout -b feature/fast-pitstop`)
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

MIT License - see the [LICENSE](LICENSE) file for details.

---

**Built with ❤️ for the Tifosi, the Orange Army, and every fan in between.**
*Powered by OpenAI, Astra DB, and Jolpica.*
