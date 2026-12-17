/**
 * Initial preview / offline fallback dataset preserving full schema parity
 * with Cloud Firestore collections and Android seed data.
 */
export const SAMPLE_SEED_DATA = {
  settings: {
    tournamentName: 'OSL Winter Championship',
    seasonLabel: 'Amazon Winter Hacks • Season 2026',
    tournamentStatus: 'League Stage Active',
    darkThemeEnabled: false
  },
  teams: [
    { id: 'team_ballari', name: 'Ballari FC', primaryColorHex: '#1E3A8A', badgeIcon: '', logoUrl: '' },
    { id: 'team_arakkal', name: 'Arakkal FC', primaryColorHex: '#047857', badgeIcon: '', logoUrl: '' },
    { id: 'team_mundakkal', name: 'Mundakkal FC', primaryColorHex: '#B45309', badgeIcon: '', logoUrl: '' },
    { id: 'team_harath', name: 'Harath FC', primaryColorHex: '#B91C1C', badgeIcon: '', logoUrl: '' },
    { id: 'team_angamali', name: 'Angamali FC', primaryColorHex: '#6D28D9', badgeIcon: '', logoUrl: '' }
  ],
  players: [
    { id: 'p_01', name: 'Salih', teamId: 'team_ballari', position: 'GK', jerseyNumber: 1, matchesPlayed: 2, goals: 0, assists: 0, cleanSheets: 1, saves: 7, yellowCards: 0, redCards: 0, motmAwards: 0, isAvailable: true },
    { id: 'p_02', name: 'Shahanad', teamId: 'team_ballari', position: 'CB', jerseyNumber: 4, matchesPlayed: 2, goals: 0, assists: 0, cleanSheets: 1, saves: 0, yellowCards: 1, redCards: 0, motmAwards: 0, isAvailable: true },
    { id: 'p_03', name: 'Michu Uvais', teamId: 'team_ballari', position: 'CB', jerseyNumber: 5, matchesPlayed: 2, goals: 0, assists: 0, cleanSheets: 1, saves: 0, yellowCards: 0, redCards: 0, motmAwards: 0, isAvailable: true },
    { id: 'p_04', name: 'Adil', teamId: 'team_ballari', position: 'CM', jerseyNumber: 8, matchesPlayed: 2, goals: 0, assists: 2, cleanSheets: 0, saves: 0, yellowCards: 0, redCards: 0, motmAwards: 0, isAvailable: true },
    { id: 'p_05', name: 'Sinan Adakka', teamId: 'team_ballari', position: 'CM', jerseyNumber: 10, matchesPlayed: 2, goals: 2, assists: 2, cleanSheets: 0, saves: 0, yellowCards: 0, redCards: 0, motmAwards: 1, isAvailable: true },
    { id: 'p_06', name: 'Irfan', teamId: 'team_ballari', position: 'ST', jerseyNumber: 9, matchesPlayed: 2, goals: 3, assists: 1, cleanSheets: 0, saves: 0, yellowCards: 0, redCards: 0, motmAwards: 1, isAvailable: true },
    { id: 'p_07', name: 'Ramees', teamId: 'team_arakkal', position: 'GK', jerseyNumber: 1, matchesPlayed: 1, goals: 0, assists: 0, cleanSheets: 0, saves: 4, yellowCards: 0, redCards: 0, motmAwards: 0, isAvailable: true },
    { id: 'p_08', name: 'Nihal', teamId: 'team_arakkal', position: 'ST', jerseyNumber: 9, matchesPlayed: 1, goals: 2, assists: 0, cleanSheets: 0, saves: 0, yellowCards: 0, redCards: 0, motmAwards: 1, isAvailable: true },
    { id: 'p_09', name: 'Fayas', teamId: 'team_mundakkal', position: 'ST', jerseyNumber: 11, matchesPlayed: 1, goals: 2, assists: 0, cleanSheets: 0, saves: 0, yellowCards: 0, redCards: 0, motmAwards: 0, isAvailable: true },
    { id: 'p_10', name: 'Ameen', teamId: 'team_harath', position: 'CM', jerseyNumber: 8, matchesPlayed: 1, goals: 1, assists: 0, cleanSheets: 0, saves: 0, yellowCards: 1, redCards: 0, motmAwards: 0, isAvailable: true },
    { id: 'p_11', name: 'Savad', teamId: 'team_angamali', position: 'GK', jerseyNumber: 1, matchesPlayed: 1, goals: 0, assists: 0, cleanSheets: 0, saves: 5, yellowCards: 0, redCards: 0, motmAwards: 0, isAvailable: true }
  ],
  fixtures: [
    { id: 'f_01', matchday: 1, homeTeamId: 'team_ballari', awayTeamId: 'team_harath', homeScore: 3, awayScore: 1, status: 'COMPLETED', dateLabel: 'Matchday 1 • Fri 7:30 PM', venue: 'OSL Turf A' },
    { id: 'f_02', matchday: 1, homeTeamId: 'team_arakkal', awayTeamId: 'team_mundakkal', homeScore: 2, awayScore: 2, status: 'COMPLETED', dateLabel: 'Matchday 1 • Fri 9:00 PM', venue: 'OSL Turf A' },
    { id: 'f_03', matchday: 2, homeTeamId: 'team_angamali', awayTeamId: 'team_ballari', homeScore: 0, awayScore: 2, status: 'COMPLETED', dateLabel: 'Matchday 2 • Sat 7:30 PM', venue: 'OSL Turf B' },
    { id: 'f_04', matchday: 2, homeTeamId: 'team_harath', awayTeamId: 'team_arakkal', homeScore: null, awayScore: null, status: 'UPCOMING', dateLabel: 'Matchday 2 • Sat 9:00 PM', venue: 'OSL Turf B' },
    { id: 'f_05', matchday: 3, homeTeamId: 'team_mundakkal', awayTeamId: 'team_angamali', homeScore: null, awayScore: null, status: 'UPCOMING', dateLabel: 'Matchday 3 • Sun 8:00 PM', venue: 'OSL Main Arena' }
  ],
  matchPlayerStats: [],
  transfers: [
    {
      id: 'tr_01',
      playerId: 'p_08',
      playerName: 'Nihal',
      fromTeamId: 'team_harath',
      toTeamId: 'team_arakkal',
      type: 'INCOMING',
      status: 'COMPLETED',
      feeLabel: 'Free Transfer',
      notes: 'Pre-season marquee signing',
      timestampMillis: Date.now() - 86400000
    }
  ]
};
