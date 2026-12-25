import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { corsOrigins } from '../config/env.js';
import { verifySession } from '../modules/auth/session.js';

let io: Server | null = null;

/** Rooms : `admin`, `driver`, `citizen` (par role) et `user:<id>`. */
const STAFF = ['admin', 'driver'];

export const realtime = {
  init(server: HttpServer) {
    io = new Server(server, { cors: { origin: corsOrigins } });
    io.on('connection', async (socket) => {
      try {
        const user = await verifySession(socket.handshake.auth?.token);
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
  disconnectUser(userId: string) { io?.in(`user:${userId}`).disconnectSockets(); },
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
