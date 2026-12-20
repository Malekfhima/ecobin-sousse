import { io, Socket } from 'socket.io-client';
import { apiUrl, getToken } from './api';

let socket: Socket | null = null;

export function getSocket(): Socket | null {
  const url = apiUrl;
  if (!url) return null;
  if (socket) return socket;
  socket = io(url, {
    auth: { token: getToken() },
    transports: ['websocket', 'polling'],
    reconnection: true,
  });
  return socket;
}

export function reconnectSocket() {
  if (socket) {
    socket.auth = { token: getToken() };
    socket.disconnect().connect();
  }
}