/**
 * The competitions offered in admin → Site settings → Live scores are saved under their old
 * API-Football numbers (kept so no data had to move). This turns them into Highlightly's
 * competition IDs. "Other competitions" in the admin are Highlightly IDs already.
 */
export const HIGHLIGHTLY_LEAGUES: Record<string, number> = {
  "399": 340333, // Nigeria · NPFL
  "6": 5890, // Africa Cup of Nations
  "29": 25463, // World Cup qualifiers · Africa
  "12": 10996, // CAF Champions League
  "20": 17804, // CAF Confederation Cup
  "39": 33973, // England · Premier League
  "2": 2486, // UEFA Champions League
  "3": 3337, // UEFA Europa League
  "140": 119924, // Spain · La Liga
  "135": 115669, // Italy · Serie A
  "78": 67162, // Germany · Bundesliga
  "61": 52695, // France · Ligue 1
  "307": 262041, // Saudi Pro League
  "203": 173537, // Turkey · Süper Lig
  "1": 1635, // FIFA World Cup
};
