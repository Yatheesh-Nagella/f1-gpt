// Load env from project root
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// === CONFIG ===
const PROJECT_ID = process.env.POSTHOG_PROJECT_ID; // numeric PostHog project ID
const DASHBOARD_ID = process.env.POSTHOG_DASHBOARD_ID; // dashboard ID to attach new insights
const API_KEY = process.env.POSTHOG_API_KEY; // Personal API key (starts with `phx_`)
const POSTHOG_HOST = process.env.POSTHOG_HOST || 'https://app.posthog.com'; // ingestion host often set to us.i.posthog.com; we derive API base below

// Derive correct API base for region. Do NOT use ingestion host (us.i.posthog.com) for API requests.
function deriveApiBase(host) {
  const h = (host || '').toLowerCase();
  if (h.includes('us.')) return 'https://us.posthog.com';
  if (h.includes('eu.')) return 'https://eu.posthog.com';
  // Default global
  return 'https://app.posthog.com';
}

const API_BASE = process.env.POSTHOG_API_BASE || deriveApiBase(POSTHOG_HOST);

function assertEnv(name, value) {
  if (!value) {
    throw new Error(`Missing required env var ${name}. Please set it in .env or your environment.`);
  }
}

// Validate env early for clearer errors
assertEnv('POSTHOG_API_KEY', API_KEY);
assertEnv('POSTHOG_PROJECT_ID', PROJECT_ID);
assertEnv('POSTHOG_DASHBOARD_ID', DASHBOARD_ID);

// === DASHBOARD CONFIG ===
const dashboardData = {
  name: "F1 GPT Analytics",
  description:
    "Comprehensive analytics for F1 GPT chatbot performance, user engagement, and response quality",
  tiles: [
    {
      name: "Daily Active Users",
      description: "Number of unique users visiting the F1 GPT app each day",
      filters: {
        events: [
          { id: "$pageview", type: "events", order: 0 }
        ],
        display: "ActionsLineGraph",
        insight: "TRENDS",
        interval: "day",
        date_from: "-30d",
        show_legend: true
      }
    },
    {
      name: "Total Feedback Events",
      description: "Total number of feedback interactions from users",
      filters: {
        events: [{ id: "message_feedback", type: "events", order: 0 }],
        display: "BoldNumber",
        insight: "TRENDS",
        date_from: "-30d"
      }
    },
    {
      name: "Positive Feedback Rate",
      description: "Percentage of positive feedback responses",
      filters: {
        events: [
          {
            id: "message_feedback",
            type: "events",
            order: 0,
            properties: [
              {
                key: "feedback_type",
                value: ["positive"],
                operator: "exact",
                type: "event"
              }
            ]
          }
        ],
        display: "BoldNumber",
        insight: "TRENDS",
        date_from: "-30d"
      }
    },
    {
      name: "Feedback Distribution",
      description: "Breakdown of feedback by type (positive, negative, incorrect)",
      filters: {
        events: [
          { id: "message_feedback", type: "events", order: 0 }
        ],
        display: "ActionsPie",
        insight: "TRENDS",
        breakdown: "feedback_type",
        breakdown_type: "event",
        date_from: "-30d"
      }
    },
    {
      name: "Feedback Trends Over Time",
      description: "Track positive, negative, and incorrect feedback over time",
      filters: {
        events: [
          {
            id: "message_feedback",
            name: "Positive",
            type: "events",
            order: 0,
            properties: [{ key: "feedback_type", value: ["positive"], operator: "exact", type: "event" }]
          },
          {
            id: "message_feedback",
            name: "Negative",
            type: "events",
            order: 1,
            properties: [{ key: "feedback_type", value: ["negative"], operator: "exact", type: "event" }]
          },
          {
            id: "message_feedback",
            name: "Incorrect",
            type: "events",
            order: 2,
            properties: [{ key: "feedback_type", value: ["incorrect"], operator: "exact", type: "event" }]
          }
        ],
        display: "ActionsLineGraph",
        insight: "TRENDS",
        interval: "day",
        date_from: "-30d",
        show_legend: true
      }
    },
    {
      name: "Form Submissions (Chat Queries)",
      description: "Number of questions asked by users",
      filters: {
        events: [
          {
            id: "$autocapture",
            type: "events",
            order: 0,
            properties: [{ key: "$event_type", value: ["submit"], operator: "exact", type: "event" }]
          }
        ],
        display: "ActionsLineGraph",
        insight: "TRENDS",
        interval: "day",
        date_from: "-30d"
      }
    },
    {
      name: "User Engagement Funnel",
      description: "Conversion from page view to query submission to feedback",
      filters: {
        events: [
          { id: "$pageview", name: "Page Visit", type: "events", order: 0 },
          {
            id: "$autocapture",
            name: "Submit Query",
            type: "events",
            order: 1,
            properties: [{ key: "$event_type", value: ["submit"], operator: "exact", type: "event" }]
          },
          { id: "message_feedback", name: "Give Feedback", type: "events", order: 2 }
        ],
        display: "FunnelViz",
        insight: "FUNNELS",
        date_from: "-30d",
        funnel_viz_type: "steps"
      }
    },
    {
      name: "Session Duration",
      description: "Average time users spend on F1 GPT",
      filters: {
        events: [{ id: "$pageview", type: "events", order: 0 }],
        display: "ActionsLineGraph",
        insight: "TRENDS",
        interval: "day",
        date_from: "-30d",
        formula: "A",
        math: "avg",
        math_property: "$session_duration"
      }
    },
    {
      name: "Weekly Active Users",
      description: "Unique users per week",
      filters: {
        events: [{ id: "$pageview", type: "events", order: 0 }],
        display: "ActionsLineGraph",
        insight: "TRENDS",
        interval: "week",
        date_from: "-3m"
      }
    }
  ]
};

// === HELPER FUNCTION ===
async function checkAuth() {
  const url = `${API_BASE}/api/projects/${PROJECT_ID}/dashboards/?limit=1`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${API_KEY}` },
  });
  if (res.status === 401 || res.status === 403) {
    const text = await res.text();
    throw new Error(`Authentication failed against ${API_BASE}. Check personal API key and region. Response: ${text}`);
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Auth probe failed (${res.status}). Response: ${text}`);
  }
}

async function createInsight(tile) {
  const response = await fetch(
    `${API_BASE}/api/projects/${PROJECT_ID}/insights/`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: tile.name,
        description: tile.description,
        filters: tile.filters,
        dashboards: [DASHBOARD_ID]
      })
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    console.error(`❌ Failed to create ${tile.name}:`, errText);
    return false;
  }
  const data = await response.json();
  console.log(`✅ Created insight: ${data.name} (ID: ${data.id})`);
  return true;
}

// === MAIN RUN ===
(async () => {
  console.log(`🚀 Creating insights for dashboard "${dashboardData.name}"...`);
  try {
    await checkAuth();
  } catch (e) {
    console.error('❌ Auth check failed:', e.message);
    console.error('Hints:');
    console.error('- Ensure POSTHOG_API_KEY is a Personal API Key (starts with phx_)');
    console.error('- Use correct region API base: set POSTHOG_API_BASE=https://us.posthog.com for US region');
    console.error('- Confirm POSTHOG_PROJECT_ID is correct (numeric) and key has access to it');
    process.exit(1);
  }

  let allOk = true;
  for (const tile of dashboardData.tiles) {
    const ok = await createInsight(tile);
    allOk &&= ok;
  }
  if (allOk) {
    console.log("🎉 All insights created successfully!");
  } else {
    console.log("⚠️ Some insights failed. See errors above.");
  }
})();
