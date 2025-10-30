


# F1-GPT 🏎️

An AI-powered Formula 1 chatbot built with Next.js, OpenAI, and DataStax Astra DB that provides intelligent answers about Formula 1 racing with **live 2025 season data** from the Jolpica F1 API.

**Live Demo**: [https://f1-gpt-eta.vercel.app/](https://f1-gpt-eta.vercel.app/)

## 🎯 Features

### Core Capabilities
- **Live 2025 Season Data**: Real-time F1 standings, race results, and schedules via Jolpica API
- **Smart Query Routing**: Automatically routes queries between live API and historical database
- **Hybrid Data Retrieval**: Combines current season data with historical knowledge for comprehensive answers
- **Intelligent F1 Assistant**: Powered by OpenAI GPT-3.5-turbo with RAG (Retrieval Augmented Generation)
- **Real-time Streaming**: Get responses instantly with streaming text output
- **Vector Search**: Semantic search through comprehensive F1 knowledge base using Astra DB
- **Analytics Tracking**: User engagement and query analytics via PostHog

### User Experience
- **Modern UI**: Clean, responsive interface with glassmorphism effects and F1-themed design
- **Smart Suggestions**: Pre-built prompts covering standings, records, champions, history, and rules
- **Feedback System**: Thumbs up/down/flag buttons for response quality tracking
- **Mobile Optimized**: Fully responsive design for all devices

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Pure CSS (no framework dependencies)
- **Icons**: Lucide React
- **State Management**: React Hooks

### Backend & APIs
- **AI Model**: OpenAI GPT-3.5-turbo
- **Embeddings**: OpenAI text-embedding-3-small (1536 dimensions)
- **Vector Database**: DataStax Astra DB
- **Live F1 Data**: Jolpica F1 API (Ergast replacement)
- **Streaming**: Vercel AI SDK v3.4.33

### Data & Analytics
- **Query Classification**: Custom heuristic classifier for intelligent routing
- **Analytics**: PostHog for user behavior and query tracking
- **Data Sources**: 
  - Jolpica API for current 2025 season data
  - Vector DB for historical F1 knowledge

### Deployment
- **Platform**: Vercel
- **CI/CD**: Automatic deployment on push to master

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- DataStax Astra DB account
- OpenAI API key
- (Optional) PostHog account for analytics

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
   
   Create a `.env.local` file in the root directory:
   
   ```env
   # OpenAI
   OPENAI_API_KEY=your_openai_api_key
   
   # Astra DB (Vector Database)
   ASTRA_DB_API_ENDPOINT=your_astra_db_endpoint
   ASTRA_DB_APPLICATION_TOKEN=your_astra_db_token
   ASTRA_DB_NAMESPACE=default_keyspace
   ASTRA_DB_COLLECTION=f1gpt
   
   # PostHog Analytics (Optional)
   NEXT_PUBLIC_POSTHOG_KEY=your_posthog_key
   NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
   ```

4. **Seed the database** (First time only)
   
   ```bash
   npm run seed
   ```
   
   This will scrape F1 Wikipedia data and populate your Astra DB vector database.

5. **Start the development server**
   
   ```bash
   npm run dev
   ```

6. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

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
├── test/
│   └── test-jolpica.ts               # Jolpica API integration tests
├── tools/
│   └── dashboards/
│       ├── create_insights.js        # PostHog insights automation
│       └── createDashboards.ts       # PostHog dashboard creation
├── .env.local                        # Environment variables (not committed)
├── package.json                      # Dependencies and scripts
└── README.md                         # This file
```

## 🎮 Usage

### Ask Questions About F1

The chatbot intelligently routes your queries to the appropriate data source:

#### Current Season Queries (Uses Jolpica API)
- "Who is leading the 2025 F1 championship?"
- "What are the current team standings?"
- "Show me the 2025 race schedule"
- "Who won the last race?"

#### Historical Queries (Uses Vector DB)
- "Who has the most F1 World Championships ever?"
- "Tell me about Ayrton Senna"
- "What is the history of the Monaco Grand Prix?"
- "What are the F1 rules and regulations?"

#### Hybrid Queries (Uses Both Sources)
- "How is Lewis Hamilton performing this season?"
- "Compare McLaren and Ferrari in 2025"
- "Tell me about Max Verstappen's championships"

### Built-in Features

- **Suggestion Cards**: Quick-start prompts covering popular F1 topics
- **Feedback Buttons**: Rate responses with 👍 (helpful), 👎 (not helpful), or 🚩 (incorrect)
- **Home Button**: Reset conversation and return to welcome screen
- **GitHub Button**: View source code repository
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile

## 🧠 How It Works

### Smart Query Routing

F1-GPT uses an intelligent classification system to route queries:

```
User Query
    ↓
Query Classifier
    ↓
    ├─→ Current Season? → Jolpica F1 API (2025 data)
    ├─→ Historical? → Vector DB (Wikipedia knowledge)
    └─→ Both? → Hybrid (combines sources)
    ↓
Combined Context
    ↓
OpenAI GPT-3.5 + Streaming
    ↓
User Interface
```

### Data Sources

1. **Jolpica F1 API** (Current Season)
   - Live 2025 driver standings
   - Live 2025 constructor standings
   - Race results and schedules
   - Real-time F1 data

2. **Astra DB Vector Database** (Historical)
   - F1 history and records
   - Driver biographies
   - Team information
   - Technical knowledge
   - Race circuit details

3. **OpenAI** (Intelligence Layer)
   - GPT-3.5-turbo for natural language understanding
   - text-embedding-3-small for semantic search
   - Streaming for real-time responses

## 🔧 Configuration

### Database Setup

1. **Create Astra DB Instance**
   - Sign up at [DataStax Astra](https://astra.datastax.com/)
   - Create a new Vector Database
   - Create collection with these settings:
     ```typescript
     {
       dimension: 1536,        // OpenAI embedding size
       metric: "dot_product"   // Similarity metric
     }
     ```

2. **Get Credentials**
   - API Endpoint from database dashboard
   - Application Token (Database Administrator role)
   - Note your namespace (default: `default_keyspace`)

### OpenAI Configuration

- **Chat Model**: GPT-3.5-turbo
- **Embedding Model**: text-embedding-3-small
- **Chunk Size**: 512 characters with 100 overlap
- **Top-K Results**: 10 most relevant chunks

### Jolpica F1 API

- **No API Key Required**: Free, open API
- **Base URL**: `https://api.jolpi.ca/ergast/f1/`
- **Endpoints Used**:
  - Current driver standings
  - Current constructor standings
  - Latest race results
  - Current season schedule

### PostHog Analytics (Optional)

1. Sign up at [PostHog](https://posthog.com)
2. Create a project
3. Get your Project API Key
4. Add to `.env.local` as `NEXT_PUBLIC_POSTHOG_KEY`

## 🎨 Design Features

### UI/UX Elements
- **Glassmorphism**: Semi-transparent cards with backdrop blur
- **F1 Theme**: Red and black color scheme inspired by Formula 1
- **Animated Backgrounds**: Subtle floating gradient orbs
- **Responsive Grid**: Suggestion cards adapt to all screen sizes
- **Smooth Animations**: Hover effects and loading indicators
- **Accessibility**: High contrast, clear feedback, keyboard navigation

### Performance Optimizations
- **Pure CSS**: No external CSS framework overhead
- **Streaming Responses**: Progressive rendering as AI generates text
- **Vector Search**: Fast semantic search with indexed embeddings
- **Edge Runtime**: API routes run on Vercel Edge for low latency
- **Optimized Images**: WebP format for logos and assets

## 📊 Performance Metrics

- **Response Time**: 2-4 seconds average (varies by query complexity)
- **Jolpica API**: ~1-2 seconds latency
- **Vector Search**: ~500ms query time
- **OpenAI Streaming**: Progressive output starts in ~1 second
- **Build Size**: ~110KB First Load JS
- **Lighthouse Score**: 95+ on performance

## 🧪 Testing

### Manual Testing

Run test queries to verify functionality:

```bash
# Test current season data
"Who is leading the 2025 F1 championship?"

# Test historical data
"Who has the most championships ever?"

# Test hybrid query
"Tell me about Lewis Hamilton this season"
```

### Automated Testing

```bash
# Run Jolpica API tests
npx ts-node test/test-jolpica.ts
```

## 🚨 Troubleshooting

### Common Issues

1. **"UNAUTHENTICATED: Invalid token"**
   - Regenerate Astra DB token
   - Ensure token has correct permissions
   - Check `.env.local` has correct `ASTRA_DB_APPLICATION_TOKEN`

2. **"Cannot find module '@/lib/jolpica'"**
   - Restart dev server: `npm run dev`
   - Check `lib/` folder exists with `jolpica.ts`
   - Verify TypeScript paths in `tsconfig.json`

3. **OpenAI Rate Limits**
   - Upgrade to higher tier plan
   - Implement request throttling
   - Add rate limiting middleware

4. **Jolpica API Returns No Data**
   - Check network/firewall
   - Verify API is online: `https://api.jolpi.ca/ergast/f1/current/driverStandings.json`
   - Check console logs for API errors

5. **PostHog Events Not Tracking**
   - Disable browser ad blockers
   - Check PostHog API key is correct
   - Verify `NEXT_PUBLIC_` prefix on environment variables

### Debug Mode

Enable verbose logging in development:

```typescript
// In route.ts, logs show:
🚀 Chat API called
📝 Query: [user question]
🏷️ Classification: [query type and source]
📡 Fetching live F1 data... (if Jolpica used)
🔮 Creating embedding... (if Vector DB used)
📊 Analytics: [performance metrics]
```

## 🔐 Security

- ✅ Never commit `.env.local` to version control
- ✅ Use environment variables for all sensitive data
- ✅ Implement rate limiting for production
- ✅ Consider adding authentication for production use
- ✅ No API keys exposed in client-side code
- ✅ Jolpica API requires no authentication

## 📈 Deployment

### Deploy to Vercel (Recommended)

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Deploy F1-GPT"
   git push origin master
   ```

2. **Connect Repository to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Vercel auto-detects Next.js

3. **Add Environment Variables**
   
   In Vercel dashboard → Settings → Environment Variables, add:
   - `OPENAI_API_KEY`
   - `ASTRA_DB_API_ENDPOINT`
   - `ASTRA_DB_APPLICATION_TOKEN`
   - `ASTRA_DB_NAMESPACE`
   - `ASTRA_DB_COLLECTION`
   - `NEXT_PUBLIC_POSTHOG_KEY` (optional)
   - `NEXT_PUBLIC_POSTHOG_HOST` (optional)

4. **Deploy**
   
   Vercel automatically builds and deploys. Future pushes to `master` auto-deploy.

### Build Configuration

- **Framework Preset**: Next.js
- **Build Command**: `npm run build`
- **Output Directory**: `.next`
- **Install Command**: `npm install`
- **Node.js Version**: 18.x or higher

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. Make your changes
4. Commit with descriptive message
   ```bash
   git commit -m "feat: Add amazing feature"
   ```
5. Push to your fork
   ```bash
   git push origin feature/amazing-feature
   ```
6. Open a Pull Request with detailed description

### Development Guidelines

- Follow existing code style
- Add comments for complex logic
- Test your changes locally
- Update documentation if needed
- Keep PRs focused and atomic

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **OpenAI** - GPT-3.5-turbo and embeddings API
- **DataStax** - Astra DB vector database
- **Jolpica** - F1 API (Ergast replacement)
- **Vercel** - AI SDK and deployment platform
- **PostHog** - Analytics and user tracking
- **LangChain** - Document processing utilities
- **Next.js Team** - Outstanding React framework
- **Lucide** - Beautiful open-source icons
- **Formula 1 Community** - Inspiration and passion

## 📞 Support & Contact

- **Issues**: [GitHub Issues](https://github.com/Yatheesh-Nagella/f1-gpt/issues)
- **Discussions**: [GitHub Discussions](https://github.com/Yatheesh-Nagella/f1-gpt/discussions)
- **Live Demo**: [https://f1-gpt-eta.vercel.app/](https://f1-gpt-eta.vercel.app/)

### Helpful Resources

- [DataStax Astra DB Docs](https://docs.datastax.com/en/astra-db-serverless/)
- [OpenAI API Docs](https://platform.openai.com/docs)
- [Jolpica F1 API Docs](https://documenter.getpostman.com/view/11586746/SztEa7bL)
- [Next.js Documentation](https://nextjs.org/docs)
- [Vercel AI SDK Docs](https://sdk.vercel.ai/docs)
- [PostHog Docs](https://posthog.com/docs)

---

**Built with ❤️ for Formula 1 fans and AI enthusiasts**

*Powered by OpenAI GPT-3.5, Astra DB, and Jolpica F1 API*

