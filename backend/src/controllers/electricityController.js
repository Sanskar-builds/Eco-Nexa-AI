import { getElectricityRecords, createElectricityRecord } from '../services/trackingService.js';
import {
  evaluateClassroomPower,
  getSchedules,
  addSchedule,
  getClassroomAlertHistory,
} from '../services/classroomEnergyService.js';

export async function listElectricity(req, res) {
  try {
    const records = await getElectricityRecords(req.query);
    const totalKwh = records.reduce((s, r) => s + Number(r.kwh_used), 0);
    const alerts = records.filter((r) => r.is_unusual);
    res.json({ success: true, summary: { total_kwh: +totalKwh.toFixed(2), alerts_count: alerts.length }, data: records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function listUnusualElectricity(req, res) {
  try {
    const records = await getElectricityRecords(req.query);
    const unusual = records.filter((r) => r.is_unusual);
    res.json({ success: true, count: unusual.length, data: unusual });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function listApplianceStatus(req, res) {
  try {
    const records = await getElectricityRecords(req.query);
    const latestByRoom = Object.values(
      records.reduce((acc, r) => {
        if (!acc[r.room_number]) {
          acc[r.room_number] = {
            department_id: r.department_id,
            department_code: r.department_code,
            room_number: r.room_number,
            watts: r.watts ?? 0,
            occupancy: r.occupancy ?? null,
            fan_status: r.fan_status || ((r.watts ?? 0) >= 45 ? 'ON' : 'OFF'),
            estimated_fans_running: r.estimated_fans_running ?? 0,
            waste_alert: Boolean(r.waste_alert),
            alert_message: r.alert_message || null,
          };
        }
        return acc;
      }, {})
    );
    res.json({
      success: true,
      summary: {
        total_rooms: latestByRoom.length,
        fans_on_rooms: latestByRoom.filter((r) => r.fan_status === 'ON').length,
        empty_room_waste_alerts: latestByRoom.filter((r) => r.waste_alert).length,
      },
      data: latestByRoom,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function addElectricity(req, res) {
  try {
    const { room_number, month, kwh_used } = req.body;
    if (!room_number || !month || kwh_used === undefined) {
      return res.status(400).json({ success: false, message: 'room_number, month, and kwh_used are required' });
    }
    const io = req.app.get('io');
    const created = await createElectricityRecord(req.body);
    const scheduleCheck =
      req.body.watts !== undefined
        ? evaluateClassroomPower({
            room_number,
            watts: req.body.watts,
            check_time: req.body.check_time,
            io,
          })
        : null;
    io?.emit('iot:electricity', { ...created, scheduleCheck });
    res.status(201).json({ success: true, data: created, schedule_check: scheduleCheck });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export function checkClassroomReadings(req, res) {
  try {
    const io = req.app.get('io');
    const readings = Array.isArray(req.body) ? req.body : req.body.readings || [req.body];
    const results = readings.map((r) =>
      evaluateClassroomPower({
        room_number: r.room_number,
        watts: r.watts,
        timestamp: r.timestamp,
        check_time: r.check_time,
        io,
      })
    );
    res.json({
      success: true,
      alerts_triggered: results.filter((r) => r.alert_triggered).length,
      data: results,
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
}

export function listSchedules(_req, res) {
  res.json({ success: true, data: getSchedules() });
}

export function createSchedule(req, res) {
  const { room_number, start_time, end_time } = req.body;
  if (!room_number || !start_time || !end_time) {
    return res.status(400).json({ success: false, message: 'room_number, start_time, and end_time are required' });
  }
  const created = addSchedule(req.body);
  res.status(201).json({ success: true, data: created });
}

export function listClassroomAlerts(req, res) {
  const data = getClassroomAlertHistory(req.query.room_number);
  res.json({ success: true, count: data.length, data });
}
