/**
 * Dashboard creation script (scaffold)
 *
 * Purpose:
 * - Provide a safe, configurable Node.js entrypoint to create/update analytics dashboards
 *   (e.g., in PostHog) using environment variables and a simple spec.
 * - Defaults to DRY_RUN to avoid accidental writes. Flip DRY_RUN=false to execute.
 *
 * Usage:
 *   npm run dashboards
 *
 * Required env vars (example for PostHog):
 *   - POSTHOG_API_KEY        (personal API key for server-side API access)
 *   - POSTHOG_HOST           (defaults to https://app.posthog.com or your self-hosted URL)
 *   - POSTHOG_PROJECT_ID     (numeric project ID; needed for project-scoped endpoints)
 */

import 'dotenv/config';

// Node 18+ has fetch built-in

const DRY_RUN = process.env.DRY_RUN !== 'false'; // default true

const POSTHOG_API_KEY = process.env.POSTHOG_API_KEY;
const POSTHOG_HOST = process.env.POSTHOG_HOST || 'https://app.posthog.com';
const POSTHOG_PROJECT_ID = process.env.POSTHOG_PROJECT_ID; // required for project-scoped endpoints

type DashboardSpec = {
  name: string;
  description?: string;
  // Add more fields as needed for your analytics provider
};

// Example: define your dashboards here
const dashboards: DashboardSpec[] = [
  {
    name: 'F1 GPT — Chat Analytics',
    description: 'Key chat KPIs: volume, latency, confidence, flags',
  },
];

function assertEnv(name: string, value: string | undefined) {
  if (!value) throw new Error(`Missing required env var: ${name}`);
}

async function createPostHogDashboard(spec: DashboardSpec) {
  assertEnv('POSTHOG_API_KEY', POSTHOG_API_KEY);
  assertEnv('POSTHOG_PROJECT_ID', POSTHOG_PROJECT_ID);

  const url = `${POSTHOG_HOST.replace(/\/$/, '')}/api/projects/${POSTHOG_PROJECT_ID}/dashboards/`;

  const payload = {
    name: spec.name,
    description: spec.description ?? '',
    // More options: { filters, tags, restriction_level } as supported by PostHog
  } as Record<string, unknown>;

  if (DRY_RUN) {
    console.log('[DRY_RUN] Would create dashboard:', { url, payload });
    return { id: 'dry_run', name: spec.name };
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${POSTHOG_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to create dashboard (${res.status}): ${text}`);
  }
  return res.json();
}

async function main() {
  console.log('Starting dashboard creation...');
  console.log('DRY_RUN =', DRY_RUN);

  for (const spec of dashboards) {
    try {
      const result = await createPostHogDashboard(spec);
      console.log('Dashboard created:', result);
    } catch (err) {
      console.error('Error creating dashboard:', spec.name, err);
    }
  }

  console.log('Done.');
}

main().catch((e) => {
  console.error('Fatal error:', e);
  process.exit(1);
});
