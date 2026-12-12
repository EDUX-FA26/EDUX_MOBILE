import { io, Socket } from 'socket.io-client';
import { env } from './env';

let socket: Socket | null = null;
let currentAuth: { token: string; schoolId: string | null } | null = null;

export function initSocket(token: string, schoolId: string | null = null): Socket | null {
  if (!token || !env.SOCKET_URL) {
    return null;
  }

  const normalizedSchoolId = schoolId || null;

  if (
    socket &&
    currentAuth?.token === token &&
    currentAuth?.schoolId === normalizedSchoolId
  ) {
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  currentAuth = { token, schoolId: normalizedSchoolId };

  socket = io(env.SOCKET_URL, {
    auth: {
      token,
      schoolId: normalizedSchoolId,
    },
    autoConnect: true,
    transports: ['polling', 'websocket'],
    reconnection: true,
    reconnectionAttempts: 5,
    timeout: 10000,
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  currentAuth = null;
}
