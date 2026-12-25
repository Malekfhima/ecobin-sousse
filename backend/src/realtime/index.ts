import type { Server as HttpServer } from 'node:http';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { corsOrigins, env } from '../config/env.js';
import type { JwtPayload } from '../types/index.js';

let io: Server | null = null;

/** Rooms : `admin`, `driver`, `citizen` (par role) et `user:<id>`. */
const STAFF = ['admin', 'driver'];

export const realtime = {
  init(server: HttpServer) {
    io = new Server(server, { cors: { origin: corsOrigins } });
    io.on('connection', (socket) => {
      try {
        const user = jwt.verify(socket.handshake.auth?.token, env.JWT_SECRET) as JwtPayload;
        socket.join([user.role, `user:${user.sub}`]);
      } catch {
        // Visiteur anonyme : ne recoit que l'etat public des bacs.
      }
    });
    return io;
  },
  async close() {
    await io?.close();
    io = null;
  },
  emitBinUpdate(payload: unknown) { io?.emit('bin:update', payload); },
  emitAlertNew(payload: unknown) { io?.to(STAFF).emit('alert:new', payload); },
  emitAlertUpdate(payload: unknown) { io?.to(STAFF).emit('alert:update', payload); },
  emitRouteUpdate(payload: unknown) { io?.to(STAFF).emit('route:update', payload); },
  emitReportNew(payload: unknown) { io?.to('admin').emit('report:new', payload); },
  emitPredictions(payload: unknown) { io?.to('admin').emit('bin:prediction', payload); },
  emitAnomaly(payload: unknown) { io?.to('admin').emit('bin:anomaly', payload); },
  emitNotificationNew(n: { user_id: string | null; role_target: string | null }) {
    if (n.user_id) io?.to(`user:${n.user_id}`).emit('notification:new', n);
    else if (n.role_target) io?.to(n.role_target).emit('notification:new', n);
    else io?.emit('notification:new', n);
  },
};
