import type { Server as SocketIOServer } from 'socket.io';
import { Notification } from '../models/Notification.model.js';

let ioInstance: SocketIOServer | null = null;

export function registerSocketServer(io: SocketIOServer): void {
  ioInstance = io;
}

export async function createNotification(input: {
  userId: string;
  title: string;
  message: string;
  type: string;
  referenceId?: string;
}) {
  const notification = await Notification.create({
    user_id: input.userId,
    title: input.title,
    message: input.message,
    notification_type: input.type,
    reference_id: input.referenceId,
  });

  if (ioInstance) {
    ioInstance.to(`user:${input.userId}`).emit('notification:new', notification);
  }

  return notification;
}
