// lib/jolpica.ts
// Jolpica F1 API Client - Provides live F1 data for current season

const JOLPICA_BASE_URL = 'https://api.jolpi.ca/ergast/f1';

// Type definitions for Jolpica API responses
interface Driver {
  driverId: string;
  permanentNumber: string;
  code: string;
  url: string;
  givenName: string;
  familyName: string;
  dateOfBirth: string;
  nationality: string;
}

interface Constructor {
  constructorId: string;
  url: string;
  name: string;
  nationality: string;
}

interface DriverStanding {
  position: string;
  positionText: string;
  points: string;
  wins: string;
  Driver: Driver;
  Constructors: Constructor[];
}

interface ConstructorStanding {
  position: string;
  positionText: string;
  points: string;
  wins: string;
  Constructor: Constructor;
}

interface Circuit {
  circuitId: string;
  url: string;
  circuitName: string;
  Location: {
    lat: string;
    long: string;
    locality: string;
    country: string;
  };
}

interface RaceResult {
  number: string;
  position: string;
  positionText: string;
  points: string;
  Driver: Driver;
  Constructor: Constructor;
  grid: string;
  laps: string;
  status: string;
  Time?: {
    millis: string;
    time: string;
  };
}

interface Race {
  season: string;
  round: string;
  url: string;
  raceName: string;
  Circuit: Circuit;
  date: string;
  time?: string;
  Results?: RaceResult[];
}

interface StandingsTable {
  season: string;
  DriverStandings?: DriverStanding[];
  ConstructorStandings?: ConstructorStanding[];
}

interface JolpicaResponse {
  MRData: {
    xmlns: string;
    series: string;
    url: string;
    limit: string;
    offset: string;
    total: string;
    StandingsTable?: {
      season: string;
      StandingsLists: StandingsTable[];
    };
    RaceTable?: {
      season: string;
      Races: Race[];
    };
  };
}

/**
 * Jolpica F1 API Client
 */
class JolpicaClient {
  private baseUrl: string;

  constructor(baseUrl: string = JOLPICA_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  /**
   * Generic fetch method with error handling
   */
  private async fetchJolpica<T>(endpoint: string): Promise<T | null> {
    const url = `${this.baseUrl}${endpoint}`;
    console.log('📡 Fetching Jolpica API:', url);

    try {
      const response = await fetch(url, {
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        console.error(`❌ Jolpica API error: ${response.status} ${response.statusText}`);
        return null;
      }

      const data = await response.json();
      return data as T;
    } catch (error: any) {
      console.error('❌ Jolpica fetch error:', error.message);
      return null;
    }
  }

  /**
   * Get current driver standings (2025 season)
   */
  async getCurrentDriverStandings(): Promise<StandingsTable | null> {
    const data = await this.fetchJolpica<JolpicaResponse>('/current/driverStandings.json');
    return data?.MRData?.StandingsTable?.StandingsLists?.[0] || null;
  }

  /**
   * Get current constructor standings (2025 season)
   */
  async getCurrentConstructorStandings(): Promise<StandingsTable | null> {
    const data = await this.fetchJolpica<JolpicaResponse>('/current/constructorStandings.json');
    return data?.MRData?.StandingsTable?.StandingsLists?.[0] || null;
  }

  /**
   * Get latest race results
   */
  async getLatestRaceResults(): Promise<Race | null> {
    const data = await this.fetchJolpica<JolpicaResponse>('/current/last/results.json');
    return data?.MRData?.RaceTable?.Races?.[0] || null;
  }

  /**
   * Get specific race results by round number
   */
  async getRaceResults(round: number): Promise<Race | null> {
    const data = await this.fetchJolpica<JolpicaResponse>(`/current/${round}/results.json`);
    return data?.MRData?.RaceTable?.Races?.[0] || null;
  }

  /**
   * Get current season schedule
   */
  async getCurrentSchedule(): Promise<Race[] | null> {
    const data = await this.fetchJolpica<JolpicaResponse>('/current.json');
    return data?.MRData?.RaceTable?.Races || null;
  }

  /**
   * Get driver info for current season
   */
  async getDriverInfo(driverId: string): Promise<Driver | null> {
    const data = await this.fetchJolpica<JolpicaResponse>(`/current/drivers/${driverId}.json`);
    const races = data?.MRData?.RaceTable?.Races;
    return races?.[0]?.Results?.[0]?.Driver || null;
  }

  /**
   * Search appropriate endpoint based on query type
   */
  async searchByQuery(query: string, queryType: string): Promise<any | null> {
    const lowerQuery = query.toLowerCase();

    // Map query types to API calls
    switch (queryType) {
      case 'standings':
        if (lowerQuery.includes('constructor') || lowerQuery.includes('team')) {
          return await this.getCurrentConstructorStandings();
        }
        return await this.getCurrentDriverStandings();

      case 'race_results':
        return await this.getLatestRaceResults();

      case 'schedule':
        return await this.getCurrentSchedule();

      case 'driver_info':
      case 'team_info':
      case 'current_season':
        // Return both standings for hybrid queries
        const [driverStandings, constructorStandings] = await Promise.all([
          this.getCurrentDriverStandings(),
          this.getCurrentConstructorStandings(),
        ]);
        return { driverStandings, constructorStandings };

      default:
        return await this.getCurrentDriverStandings();
    }
  }
}

/**
 * Format Jolpica data for GPT context
 */
export function formatJolpicaDataForContext(data: any, queryType: string): string {
  if (!data) return 'No current F1 data available.';

  const currentYear = new Date().getFullYear();

  try {
    switch (queryType) {
      case 'standings':
        if (data.DriverStandings) {
          const standings = data.DriverStandings
            .slice(0, 10)
            .map((standing: DriverStanding, index: number) => {
              return `${parseInt(standing.position)}. ${standing.Driver.givenName} ${standing.Driver.familyName} (${standing.Constructors[0]?.name}) - ${standing.points} points, ${standing.wins} wins`;
            })
            .join('\n');
          return `${currentYear} F1 DRIVER STANDINGS:\n${standings}`;
        }
        if (data.ConstructorStandings) {
          const standings = data.ConstructorStandings
            .slice(0, 10)
            .map((standing: ConstructorStanding, index: number) => {
              return `${parseInt(standing.position)}. ${standing.Constructor.name} - ${standing.points} points, ${standing.wins} wins`;
            })
            .join('\n');
          return `${currentYear} F1 CONSTRUCTOR STANDINGS:\n${standings}`;
        }
        break;

      case 'race_results':
        if (data.Results) {
          const results = data.Results
            .slice(0, 10)
            .map((result: RaceResult) => {
              return `${result.position}. ${result.Driver.givenName} ${result.Driver.familyName} (${result.Constructor.name}) - ${result.points} points`;
            })
            .join('\n');
          return `${data.raceName} (${data.date}) at ${data.Circuit.circuitName}:\n${results}`;
        }
        break;

      case 'schedule':
        if (Array.isArray(data)) {
          const races = data
            .map((race: Race) => {
              return `Round ${race.round}: ${race.raceName} at ${race.Circuit.circuitName} (${race.Circuit.Location.country}) - ${race.date}`;
            })
            .join('\n');
          return `${currentYear} F1 CALENDAR:\n${races}`;
        }
        break;

      case 'driver_info':
      case 'team_info':
      case 'current_season':
        // Hybrid data
        let formatted = '';
        if (data.driverStandings?.DriverStandings) {
          const top5 = data.driverStandings.DriverStandings.slice(0, 5)
            .map((standing: DriverStanding) => {
              return `${standing.position}. ${standing.Driver.givenName} ${standing.Driver.familyName} - ${standing.points} pts`;
            })
            .join('\n');
          formatted += `${currentYear} DRIVER STANDINGS (Top 5):\n${top5}\n\n`;
        }
        if (data.constructorStandings?.ConstructorStandings) {
          const top5 = data.constructorStandings.ConstructorStandings.slice(0, 5)
            .map((standing: ConstructorStanding) => {
              return `${standing.position}. ${standing.Constructor.name} - ${standing.points} pts`;
            })
            .join('\n');
          formatted += `${currentYear} CONSTRUCTOR STANDINGS (Top 5):\n${top5}`;
        }
        return formatted;

      default:
        return JSON.stringify(data, null, 2);
    }
  } catch (error: any) {
    console.error('❌ Error formatting Jolpica data:', error.message);
    return 'Error formatting F1 data.';
  }

  return 'F1 data retrieved successfully.';
}

// Export singleton instance
export const jolpicaClient = new JolpicaClient();