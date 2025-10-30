// test-jolpica.ts
import { jolpicaClient } from "../lib/jolpica";

async function test() {
  console.log("Testing Jolpica API...");
  
  // Test current standings
  const standings = await jolpicaClient.getCurrentDriverStandings();
  console.log("Current leader:", standings?.DriverStandings?.[0]);
  
  // Test latest race
  const race = await jolpicaClient.getLatestRaceResults();
  console.log("Latest race:", race?.raceName);
}

test();