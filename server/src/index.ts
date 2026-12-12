import express from 'express';
import http from 'node:http';
import cors from 'cors';
import { Server } from 'socket.io';
import { RoomManager } from './roomManager.js';
import { getLeaderboard } from './store.js';

const PORT = Number(process.env.PORT ?? 3001);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? '*';

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true, status: 'clubhouse-server-ready' });
});

app.get('/api/leaderboard', (_req, res) => {
  res.json(getLeaderboard());
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST'],
  },
  pingInterval: 10000,
  pingTimeout: 20000,
});

const roomManager = new RoomManager(io);
io.on('connection', (socket) => {
  roomManager.registerSocket(socket);
});

server.listen(PORT, () => {
  console.log(`Clubhouse multiplayer server listening on port ${PORT}`);
});
