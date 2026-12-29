import axios from 'axios';

const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? '/api'
    : 'https://eco-nexa-ai.onrender.com/api');

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export const http = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Attach JWT token automatically if present
http.interceptors.request.use((config) => {
  const token = localStorage.getItem('ecocampus_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize API responses & errors consistently
http.interceptors.response.use(
  (response) => {
    const data = response.data;
    if (data && data.success === false) {
      return Promise.reject(
        new ApiError(data.message || 'Request failed', response.status, data)
      );
    }
    return data;
  },
  (error) => {
    const status = error.response?.status ?? 0;
    const data = error.response?.data ?? null;
    const message =
      data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out'
        : error.message || `Request failed (${status})`);
    return Promise.reject(new ApiError(message, status, data));
  }
);

function cleanParams(params = {}) {
  const cleaned = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      cleaned[k] = v;
    }
  });
  return cleaned;
}

export const api = {
  // System & Overview
  health: () => http.get('/health'),
  departments: () => http.get('/departments'),
  overview: () => http.get('/overview'),

  // Auth
  login: (payload) => http.post('/auth/login', payload),
  register: (payload) => http.post('/auth/register', payload),
  googleLogin: (payload) => http.post('/auth/google', payload),
  forgotPassword: (email) => http.post('/auth/forgot-password', { email }),
  resetPassword: (payload) => http.post('/auth/reset-password', payload),
  me: () => http.get('/auth/me'),
  getUsers: () => http.get('/auth/users'),
  saveUserAccess: (payload) => http.post('/auth/users', payload),
  triggerDemoIncident: (payload = {}) => http.post('/actions/demo-incident', payload),
  checkAdminAccess: () => http.get('/auth/admin-only'),
  checkStaffAccess: () => http.get('/auth/staff-only'),

  // Electricity
  getElectricity: (params) =>
    http.get('/electricity', { params: cleanParams(params) }),
  getUnusualElectricity: (params) =>
    http.get('/electricity/unusual', { params: cleanParams(params) }),
  getApplianceStatus: () => http.get('/electricity/appliances'),
  getElectricitySchedules: () => http.get('/electricity/schedules'),
  addElectricitySchedule: (payload) => http.post('/electricity/schedules', payload),
  getClassroomAlerts: (room_number) =>
    http.get('/electricity/classroom-alerts', { params: cleanParams({ room_number }) }),
  checkClassroomReadings: (payload) => http.post('/electricity/classroom-check', payload),
  addElectricity: (payload) => http.post('/electricity', payload),

  // Water
  getWater: (params) => http.get('/water', { params: cleanParams(params) }),
  getWaterLeakages: (params) =>
    http.get('/water/leakages', { params: cleanParams(params) }),
  getWaterTanks: () => http.get('/water/tanks'),
  addWater: (payload) => http.post('/water', payload),

  // Waste
  getWaste: (params) => http.get('/waste', { params: cleanParams(params) }),
  addWaste: (payload) => http.post('/waste', payload),

  // AI (cached by default; pass { forceRefresh: true } only on manual button clicks)
  getAiAnalysis: (options = {}) =>
    http.get('/ai/analysis', { params: cleanParams({ forceRefresh: options.forceRefresh ? 'true' : undefined }) }),
  getAiSuggestions: (options = {}) =>
    http.get('/ai/suggestions', { params: cleanParams({ forceRefresh: options.forceRefresh ? 'true' : undefined }) }),
  runWasteAnalysis: (payload = {}, options = {}) =>
    http.post('/ai/waste-analysis', payload, {
      params: cleanParams({ forceRefresh: options.forceRefresh ? 'true' : undefined }),
    }),
  getMonthlyReport: (month, options = {}) =>
    http.get('/ai/report/monthly', {
      params: cleanParams({ month, forceRefresh: options.forceRefresh ? 'true' : undefined }),
    }),
  getWeeklyReport: () => http.get('/ai/report/weekly'),
  refreshWeeklyReport: (options = {}) =>
    http.post('/ai/report/weekly/refresh', null, {
      params: cleanParams({ forceRefresh: options.forceRefresh === false ? 'false' : 'true' }),
    }),
  exportReportCsvUrl: (month) => {
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    return `${API_BASE}/ai/report/export${qs}`;
  },
  fullReportUrl: (month, format = 'html') => {
    const params = new URLSearchParams({ format });
    if (month) params.set('month', month);
    return `${API_BASE.replace(/\/$/, '')}/ai/report/full?${params.toString()}`;
  },
  chatAi: (message, language, source = 'demo') => http.post('/ai/chat', { message, language, source }),

  // Rankings / Leaderboard
  getLeaderboard: (params) =>
    http.get('/rankings/leaderboard', { params: cleanParams(params) }),
  getDepartmentRankings: (params) =>
    http.get('/rankings/departments', { params: cleanParams(params) }),
  getClassRankings: (params) =>
    http.get('/rankings/classes', { params: cleanParams(params) }),
  getRewards: (params) =>
    http.get('/rankings/rewards', { params: cleanParams(params) }),
  submitRanking: (payload) => http.post('/rankings', payload),

  // Impact Calculator
  getImpact: () => http.get('/impact'),
  calculateImpact: (payload) => http.post('/impact/calculate', payload),
  saveImpact: (payload) => http.post('/impact', payload),
  verifyImpact: (id, payload) => http.patch(`/impact/${id}/verify`, payload),

  // Actions & Complaints
  getComplaints: (params) =>
    http.get('/actions/complaints', { params: cleanParams(params) }),
  createComplaint: (payload) => http.post('/actions/complaints', payload),
  assignComplaint: (id, payload) =>
    http.patch(`/actions/complaints/${id}/assign`, payload),
  updateComplaintStatus: (id, payload) =>
    http.patch(`/actions/complaints/${id}/status`, payload),
  getActionHistory: (complaintId) =>
    http.get('/actions/history', {
      params: cleanParams({ complaint_id: complaintId }),
    }),
  getQrRoomTemplate: (room) =>
    http.get(`/actions/qr/${encodeURIComponent(room)}`),
  submitQrComplaint: (room, payload) =>
    http.post(`/actions/qr/${encodeURIComponent(room)}`, payload),

  // Weekly Department Data (persistent, strictly separate from demo data)
  getDepartmentData: (params) =>
    http.get('/department-data', { params: cleanParams(params) }),
  getDepartmentDashboard: (params) =>
    http.get('/department-data/dashboard', { params: cleanParams(params) }),
  createDepartmentRecord: (payload) => http.post('/department-data', payload),
  updateDepartmentRecord: (id, payload) => http.put(`/department-data/${id}`, payload),
};
