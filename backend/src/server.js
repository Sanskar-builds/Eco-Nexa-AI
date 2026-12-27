import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';

import { initDb, isMySqlConnected } from './config/db.js';
import { getCampusOverview, getDepartments } from './services/trackingService.js';
import { startWasteSimulator } from './scripts/wasteSimulator.js';
import { startWaterAndPowerSimulator } from './scripts/waterAndPowerSimulator.js';
import { startWeeklyReportScheduler } from './services/aiService.js';

import authRoutes from './routes/authRoutes.js';
import electricityRoutes from './routes/electricityRoutes.js';
import waterRoutes from './routes/waterRoutes.js';
import wasteRoutes from './routes/wasteRoutes.js';
import impactRoutes from './routes/impactRoutes.js';
import actionRoutes from './routes/actionRoutes.js';
import rankingRoutes from './routes/rankingRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import departmentDataRoutes from './routes/departmentDataRoutes.js';

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  },
});

app.set('io', io);

app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json());

// Health & Overview
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'EcoCampus AI Backend',
    database: isMySqlConnected() ? 'mysql' : 'in-memory-demo',
    ai_configured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/departments', async (_req, res) => {
  const departments = await getDepartments();
  res.json({ success: true, data: departments });
});

app.get('/api/overview', async (_req, res) => {
  const overview = await getCampusOverview();
  res.json({ success: true, data: overview });
});

// 8 Feature Routes + Auth
app.use('/api/auth', authRoutes);
app.use('/api/electricity', electricityRoutes);
app.use('/api/water', waterRoutes);
app.use('/api/waste', wasteRoutes);
app.use('/api/impact', impactRoutes);
app.use('/api/actions', actionRoutes);
app.use('/api/rankings', rankingRoutes);
app.use('/api/ranking', rankingRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/department-data', departmentDataRoutes);

// 404 & Error Handlers
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
  console.error('[Error]', err);
  res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
});

// Socket.IO for Live IoT & Action Updates
io.on('connection', (socket) => {
  console.log('[Socket.IO] Client connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('[Socket.IO] Client disconnected:', socket.id);
  });
});

const PORT = Number(process.env.PORT || 5000);

initDb().then(() => {
  server.listen(PORT, () => {
    console.log(`[Server] EcoCampus AI Backend running on http://localhost:${PORT}`);
    startWasteSimulator(io);
    startWaterAndPowerSimulator(io);
    startWeeklyReportScheduler(io);
  });
});
