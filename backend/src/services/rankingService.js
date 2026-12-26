import { Ranking } from '../models/Ranking.js';

export async function getLeaderboard(query) {
  const rankings = await Ranking.findAll(query);
  return rankings.map((entry, idx) => ({
    rank: idx + 1,
    ...entry,
  }));
}

export async function addOrUpdateRanking(payload) {
  return Ranking.upsertScore(payload);
}
