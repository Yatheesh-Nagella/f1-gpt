/**
 * Query Classification System
 *
 * Responsible for: inspecting a natural-language query and deciding
 * - what TYPE of question it is (standings, driver_info, etc.)
 * - which DATA SOURCE to prefer (live Jolpica API vs. vector DB vs. hybrid)
 * - whether the query REQUIRES live/current data
 * - a simple CONFIDENCE score (0..1) for downstream logic/analytics
 *
 * This module is intentionally lightweight and deterministic so it can run
 * server-side without additional model calls.
 */
/**
 * Query Classification System
 * Determines if query needs current data or historical data
 */

/**
 * High-level categories for user queries.
 */
// lib/queryClassifier.ts
// Smart Query Router for F1 GPT - Routes queries to appropriate data sources

export interface QueryClassification {
  type: 'standings' | 'race_results' | 'schedule' | 'driver_info' | 'team_info' | 'historical' | 'current_season' | 'general';
  source: 'jolpica' | 'vector_db' | 'hybrid';
  requiresLiveData: boolean;
  confidence: number;
  year?: number;
}

/**
 * Classifies a user query to determine the best data source(s) to use
 */
export function classifyQuery(query: string): QueryClassification {
  const lowerQuery = query.toLowerCase().trim();
  
  // Extract year if mentioned
  const yearMatch = lowerQuery.match(/\b(20\d{2})\b/);
  const mentionedYear = yearMatch ? parseInt(yearMatch[1]) : null;
  const currentYear = new Date().getFullYear();
  
  // --- HIGH PRIORITY: 2025 / Current Season Detection ---
  const is2025Query = 
    lowerQuery.includes('2025') ||
    lowerQuery.includes('this season') ||
    lowerQuery.includes('current season') ||
    lowerQuery.includes('this year') ||
    lowerQuery.includes('currently') ||
    lowerQuery.includes('right now') ||
    lowerQuery.includes('today') ||
    lowerQuery.includes('latest') ||
    lowerQuery.includes('recent') ||
    (lowerQuery.includes('current') && !lowerQuery.includes('currency')) ||
    (mentionedYear === currentYear);
  
  // --- STANDINGS Queries ---
  const isStandings = 
    lowerQuery.includes('standing') ||
    lowerQuery.includes('championship') ||
    lowerQuery.includes('leader') ||
    lowerQuery.includes('leading') ||
    lowerQuery.includes('points') ||
    lowerQuery.includes('ranking') ||
    lowerQuery.includes('position') ||
    (lowerQuery.includes('who') && (lowerQuery.includes('first') || lowerQuery.includes('top')));
  
  if (isStandings && is2025Query) {
    return {
      type: 'standings',
      source: 'jolpica',
      requiresLiveData: true,
      confidence: 0.95,
      year: currentYear,
    };
  }
  
  if (isStandings && !mentionedYear) {
    // Ambiguous - could be current or historical
    return {
      type: 'standings',
      source: 'hybrid',
      requiresLiveData: true,
      confidence: 0.7,
    };
  }
  
  // --- RACE RESULTS Queries ---
  const isRaceResults = 
    lowerQuery.includes('result') ||
    lowerQuery.includes('winner') ||
    lowerQuery.includes('won') ||
    lowerQuery.includes('finish') ||
    lowerQuery.includes('podium') ||
    lowerQuery.includes('grand prix') ||
    lowerQuery.includes('gp ') ||
    lowerQuery.includes('race');
  
  if (isRaceResults && is2025Query) {
    return {
      type: 'race_results',
      source: 'jolpica',
      requiresLiveData: true,
      confidence: 0.9,
      year: currentYear,
    };
  }
  
  if (isRaceResults && !mentionedYear) {
    return {
      type: 'race_results',
      source: 'hybrid',
      requiresLiveData: true,
      confidence: 0.7,
    };
  }
  
  // --- SCHEDULE Queries ---
  const isSchedule = 
    lowerQuery.includes('schedule') ||
    lowerQuery.includes('calendar') ||
    lowerQuery.includes('next race') ||
    lowerQuery.includes('when') ||
    lowerQuery.includes('upcoming') ||
    (lowerQuery.includes('race') && lowerQuery.includes('date'));
  
  if (isSchedule && (is2025Query || !mentionedYear)) {
    return {
      type: 'schedule',
      source: 'jolpica',
      requiresLiveData: true,
      confidence: 0.9,
      year: mentionedYear || currentYear,
    };
  }
  
  // --- DRIVER INFO Queries ---
  const isDriverQuery = 
    lowerQuery.includes('driver') ||
    lowerQuery.includes('hamilton') ||
    lowerQuery.includes('verstappen') ||
    lowerQuery.includes('leclerc') ||
    lowerQuery.includes('norris') ||
    lowerQuery.includes('piastri') ||
    lowerQuery.includes('sainz') ||
    lowerQuery.includes('russell') ||
    lowerQuery.includes('alonso') ||
    lowerQuery.includes('perez');
  
  if (isDriverQuery && is2025Query) {
    return {
      type: 'driver_info',
      source: 'hybrid', // Use both for complete picture
      requiresLiveData: true,
      confidence: 0.8,
      year: currentYear,
    };
  }
  
  if (isDriverQuery) {
    return {
      type: 'driver_info',
      source: 'vector_db',
      requiresLiveData: false,
      confidence: 0.7,
    };
  }
  
  // --- TEAM INFO Queries ---
  const isTeamQuery = 
    lowerQuery.includes('team') ||
    lowerQuery.includes('constructor') ||
    lowerQuery.includes('mercedes') ||
    lowerQuery.includes('ferrari') ||
    lowerQuery.includes('red bull') ||
    lowerQuery.includes('mclaren') ||
    lowerQuery.includes('alpine') ||
    lowerQuery.includes('aston martin');
  
  if (isTeamQuery && is2025Query) {
    return {
      type: 'team_info',
      source: 'hybrid',
      requiresLiveData: true,
      confidence: 0.8,
      year: currentYear,
    };
  }
  
  if (isTeamQuery) {
    return {
      type: 'team_info',
      source: 'vector_db',
      requiresLiveData: false,
      confidence: 0.7,
    };
  }
  
  // --- HISTORICAL Queries ---
  const isHistorical = 
    lowerQuery.includes('history') ||
    lowerQuery.includes('ever') ||
    lowerQuery.includes('all time') ||
    lowerQuery.includes('most') ||
    lowerQuery.includes('record') ||
    lowerQuery.includes('fastest') ||
    (mentionedYear && mentionedYear < currentYear - 1);
  
  if (isHistorical) {
    return {
      type: 'historical',
      source: 'vector_db',
      requiresLiveData: false,
      confidence: 0.85,
    };
  }
  
  // --- CURRENT SEASON (Catch-all for 2025) ---
  if (is2025Query) {
    return {
      type: 'current_season',
      source: 'jolpica',
      requiresLiveData: true,
      confidence: 0.8,
      year: currentYear,
    };
  }
  
  // --- DEFAULT: General query, prefer vector DB ---
  return {
    type: 'general',
    source: 'vector_db',
    requiresLiveData: false,
    confidence: 0.5,
  };
}

/**
 * Determines if Jolpica API should be used based on classification
 */
export function shouldUseJolpica(classification: QueryClassification): boolean {
  return classification.source === 'jolpica' || classification.source === 'hybrid';
}

/**
 * Determines if Vector DB should be used based on classification
 */
export function shouldUseVectorDB(classification: QueryClassification): boolean {
  return classification.source === 'vector_db' || classification.source === 'hybrid';
}

/**
 * Formats classification for logging
 */
export function formatClassification(classification: QueryClassification): string {
  return `Type: ${classification.type}, Source: ${classification.source}, Live: ${classification.requiresLiveData}, Confidence: ${classification.confidence}`;
}