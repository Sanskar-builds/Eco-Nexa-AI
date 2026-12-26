import { getLeaderboard, addOrUpdateRanking } from '../services/rankingService.js';

export async function listRankings(req, res) {
  try {
    const leaderboard = await getLeaderboard(req.query);
    res.json({ success: true, data: leaderboard });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function listDepartmentRankings(req, res) {
  try {
    const leaderboard = await getLeaderboard(req.query);
    res.json({ success: true, count: leaderboard.length, data: leaderboard });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function listClassRankings(req, res) {
  try {
    const leaderboard = await getLeaderboard(req.query);
    const classes = leaderboard.map((entry) => ({
      rank: entry.rank,
      class_or_room: entry.class_or_room,
      department_code: entry.department_code,
      total_eco_score: entry.total_eco_score,
      badge: entry.badge,
    }));
    res.json({ success: true, count: classes.length, data: classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function listRewards(req, res) {
  try {
    const leaderboard = await getLeaderboard(req.query);
    const rewards = leaderboard.map((entry) => ({
      rank: entry.rank,
      department_name: entry.department_name,
      department_code: entry.department_code,
      badge: entry.badge,
      reward_title: entry.reward_title,
      total_eco_score: entry.total_eco_score,
    }));
    res.json({ success: true, data: rewards });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function getDepartmentRanking(req, res) {
  try {
    const leaderboard = await getLeaderboard(req.query);
    const dept = leaderboard.find((e) => Number(e.department_id) === Number(req.params.id));
    if (!dept) {
      return res.status(404).json({ success: false, message: 'Department ranking not found' });
    }
    res.json({ success: true, data: dept });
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
