import { Server } from 'socket.io';
import type { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

let io: Server | null = null;

export const realtime = {
  init(server: HttpServer) {
    io = new Server(server, { cors: { origin: env.CORS_ORIGINS.split(',') } });
    io.use((socket, next) => {
      const token = socket.handshake.auth?.token;
      if (token) {
        try { (socket as any).user = jwt.verify(token, env.JWT_SECRET); } catch { /* anonymous */ }
      }
      next();
    });
    io.on('connection', (socket) => {
      const user = (socket as any).user;
      if (user?.role === 'admin') socket.join('admin');
      if (user?.role === 'driver') socket.join(`driver:${user.driverId ?? user.sub}`);
      socket.join('citizen');
      socket.on('disconnect', () => {});
    });
    return io;
  },
  getIO() { return io; },
  emitBinUpdate(payload: any) { io?.emit('bin:update', payload); },
  emitAlertNew(payload: any) { io?.emit('alert:new', payload); },
  emitFire(payload: any) { io?.emit('alert:new', payload); },
  emitAlertUpdate(payload: any) { io?.emit('alert:update', payload); },
  emitRouteUpdate(payload: any) { io?.emit('route:update', payload); },
  emitReportNew(payload: any) { io?.to('admin').emit('report:new', payload); },
  emitNotificationNew(payload: any) { io?.emit('notification:new', payload); },
};