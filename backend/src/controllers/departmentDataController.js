import {
  canSubmitDepartmentData,
  createWeeklyDepartmentRecord,
  getAllowedSectionsForUser,
  getDepartmentDashboardBundle,
  getWeeklyRecordById,
  isMainAdminUser,
  listWeeklyDepartmentRecords,
  updateWeeklyDepartmentRecord,
  validateWeeklyPayload,
} from '../services/departmentDataService.js';

function resolveAuthorizedDepartmentFilter(req, requestedDeptId) {
  if (isMainAdminUser(req.user)) {
    return requestedDeptId ? Number(requestedDeptId) : undefined;
  }
  const userDeptId = Number(req.user?.department_id || 0);
  if (!userDeptId) {
    const err = new Error('Your account is not assigned to a department.');
    err.status = 403;
    throw err;
  }
  if (requestedDeptId && Number(requestedDeptId) !== userDeptId) {
    const err = new Error('Access denied: you cannot view another department’s submitted data.');
    err.status = 403;
    throw err;
  }
  return userDeptId;
}

export async function listDepartmentRecords(req, res) {
  try {
    const department_id = resolveAuthorizedDepartmentFilter(req, req.query.department_id);
    const records = await listWeeklyDepartmentRecords({
      department_id,
      week_start: req.query.week_start,
      week_end: req.query.week_end,
    });
    return res.json({ success: true, source: 'department', data: records });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
}

export async function getDepartmentDashboard(req, res) {
  try {
    const department_id = resolveAuthorizedDepartmentFilter(req, req.query.department_id);
    const bundle = await getDepartmentDashboardBundle({
      department_id,
      week_start: req.query.week_start,
      week_end: req.query.week_end,
    });
    return res.json({ success: true, data: bundle });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
}

export async function createDepartmentRecord(req, res) {
  try {
    if (!canSubmitDepartmentData(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Read-only or student accounts cannot submit weekly department data.',
      });
    }

    const userDeptId = Number(req.user?.department_id || 0);
    const requestedDeptId = req.body.department_id ? Number(req.body.department_id) : userDeptId;

    let targetDeptId;
    if (isMainAdminUser(req.user)) {
      targetDeptId = requestedDeptId || 1;
    } else {
      if (!userDeptId) {
        return res.status(403).json({ success: false, message: 'No department assigned to your account.' });
      }
      if (req.body.department_id && Number(req.body.department_id) !== userDeptId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: you can only submit data for your own department.',
        });
      }
      targetDeptId = userDeptId;
    }

    const allowedSections = getAllowedSectionsForUser(req.user);
    const { errors, data } = validateWeeklyPayload(req.body, allowedSections);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors.join('; '), errors });
    }

    const record = await createWeeklyDepartmentRecord(targetDeptId, data, req.user);
    const io = req.app.get('io');
    io?.emit('department_data:updated', { action: 'created', record });

    return res.status(201).json({ success: true, data: record });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message,
      existingId: err.existingId,
    });
  }
}

export async function updateDepartmentRecord(req, res) {
  try {
    if (!canSubmitDepartmentData(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Read-only or student accounts cannot edit weekly department data.',
      });
    }

    const existing = await getWeeklyRecordById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Weekly department record not found' });
    }

    if (!isMainAdminUser(req.user)) {
      const userDeptId = Number(req.user?.department_id || 0);
      if (Number(existing.department_id) !== userDeptId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: you cannot edit another department’s record.',
        });
      }
      if (req.body.department_id && Number(req.body.department_id) !== userDeptId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: cannot reassign record to another department.',
        });
      }
    }

    const allowedSections = getAllowedSectionsForUser(req.user);
    const { errors, data } = validateWeeklyPayload(req.body, allowedSections);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors.join('; '), errors });
    }

    const updated = await updateWeeklyDepartmentRecord(req.params.id, data, req.user);
    const io = req.app.get('io');
    io?.emit('department_data:updated', { action: 'updated', record: updated });

    return res.json({ success: true, data: updated });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message,
      existingId: err.existingId,
    });
  }
}
