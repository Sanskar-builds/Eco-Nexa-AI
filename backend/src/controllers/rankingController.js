import { getLeaderboard, addOrUpdateRanking } from '../services/rankingService.js';

export async function listRankings(req, res) {
  try {
    const leaderboard = await getLeaderboard(req.query);
    res.json({ success: true, data: leaderboard });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function submitRanking(req, res) {
  try {
    const { department_id, electricity_score, water_score, waste_score } = req.body;
    if (!department_id || electricity_score === undefined || water_score === undefined || waste_score === undefined) {
      return res.status(400).json({
        success: false,
        message: 'department_id, electricity_score, water_score, and waste_score are required',
      });
    }
    const created = await addOrUpdateRanking(req.body);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
