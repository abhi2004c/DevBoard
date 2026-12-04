import { Server } from 'socket.io';
import { verifyToken, getMembership } from './auth.js';

let io;
let joinHook;

// Lets other modules react when a client opens a workspace (avoids a circular import with github.js).
export const onWorkspaceJoin = (fn) => { joinHook = fn; };

export function initRealtime(httpServer, origin) {
  io = new Server(httpServer, { cors: { origin, credentials: true } });

  io.use((socket, next) => {
    try {
      socket.userId = verifyToken(socket.handshake.auth?.token).uid;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    // Clients may only join rooms of workspaces they belong to (tenant isolation).
    socket.on('workspace:join', async (wid, ack) => {
      const role = await getMembership(Number(wid), socket.userId);
      if (!role) return ack?.({ ok: false });
      for (const r of socket.rooms) if (r.startsWith('ws:')) socket.leave(r);
      socket.join(`ws:${wid}`);
      ack?.({ ok: true });
      joinHook?.(Number(wid));
    });
  });
  return io;
}

export const emitToWorkspace = (wid, event, payload) => io?.to(`ws:${wid}`).emit(event, payload);

// True while at least one browser/desktop client has this workspace open (used to limit background polling).
export const workspaceOnline = (wid) => (io?.sockets.adapter.rooms.get(`ws:${wid}`)?.size || 0) > 0;
