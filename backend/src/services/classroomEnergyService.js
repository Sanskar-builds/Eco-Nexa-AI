import { seedStore } from '../data/seedStore.js';
import { createAutoComplaintIfMissing } from './actionService.js';

/**
 * Checks if a given HH:MM time (or Date) falls inside a scheduled class slot for the room.
 */
export function isClassScheduledAt(roomNumber, dateObj = new Date()) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const day = days[dateObj.getDay()];
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const mm = String(dateObj.getMinutes()).padStart(2, '0');
  const currentTime = `${hh}:${mm}`;

  const matchingSlot = seedStore.class_schedules.find(
    (s) =>
      s.room_number.toLowerCase() === String(roomNumber).toLowerCase() &&
      (s.days.includes(day) || s.days.includes('Daily')) &&
      currentTime >= s.start_time &&
      currentTime < s.end_time
  );

  return matchingSlot || null;
}

/**
 * Evaluates a classroom's live power reading against its timetable.
 * - Scheduled class + power > 0W => Normal (no alert)
 * - No scheduled class + power >= 2W (or > 0W) => Critical wastage alert
 * - No scheduled class + 0W => Normal (all devices OFF)
 */
export function evaluateClassroomPower({ room_number, watts, timestamp, check_time, io }) {
  const powerWatts = Number(watts ?? 0);
  const checkDate = check_time ? new Date(check_time) : new Date();
  const detectedAt = timestamp || checkDate.toISOString();
  const activeClass = isClassScheduledAt(room_number, checkDate);

  if (activeClass) {
    return {
      room_number,
      watts: powerWatts,
      scheduled_class: activeClass.subject,
      schedule_window: `${activeClass.start_time}-${activeClass.end_time}`,
      is_scheduled: true,
      alert_triggered: false,
      status: 'Normal (Scheduled Class Active)',
      timestamp: detectedAt,
    };
  }

  if (powerWatts > 0) {
    const alert = {
      id: seedStore.nextIds.classroomAlerts++,
      room_number,
      watts: powerWatts,
      is_scheduled: false,
      alert_triggered: true,
      status: 'Alert: Unnecessary Power Consumption',
      message: 'No scheduled class, but power is being consumed. Possible left-on fan/light/device.',
      suggested_action: 'Please check and switch off unused devices.',
      timestamp: detectedAt,
    };

    seedStore.classroom_alerts.unshift(alert);
    io?.emit('classroom-power-alert', alert);

    // Zero-touch automation: auto-log a maintenance complaint if none is open for this room
    createAutoComplaintIfMissing({
      location: room_number,
      title: `Auto-Alert: Left-on device in ${room_number} (${powerWatts}W)`,
      category: powerWatts >= 45 ? 'unnecessary_fans' : 'unnecessary_lights',
      description: alert.message,
      priority: 'high',
      io,
    }).catch(() => {});

    return alert;
  }

  return {
    room_number,
    watts: 0,
    is_scheduled: false,
    alert_triggered: false,
    status: 'Normal (No Class, All Devices OFF)',
    timestamp: detectedAt,
  };
}

export function getSchedules() {
  return seedStore.class_schedules;
}

export function addSchedule(slot) {
  const record = {
    id: seedStore.nextIds.schedules++,
    room_number: slot.room_number,
    subject: slot.subject || 'Scheduled Lecture',
    days: slot.days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    start_time: slot.start_time,
    end_time: slot.end_time,
  };
  seedStore.class_schedules.push(record);
  return record;
}

export function getClassroomAlertHistory(roomNumber) {
  if (!roomNumber) return seedStore.classroom_alerts;
  return seedStore.classroom_alerts.filter(
    (a) => a.room_number.toLowerCase() === String(roomNumber).toLowerCase()
  );
}
