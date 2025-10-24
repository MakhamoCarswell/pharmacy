
import { Server } from 'socket.io';
import { WebSocketServer } from 'ws';
import { Notification } from '../redix/models/notification.model';

let io: Server;
let wss: WebSocketServer;

export const initializeNotificationSystem = (socketIo: Server, webSocketServer: any) => {
  io = socketIo;
  wss = webSocketServer;
};

export const sendNotification = (notification: Notification) => {
  // Broadcast via WebSocket
  const recipients = notification.sendTo.all 
    ? Array.from(wss.clients.keys())
    : Object.values(notification.sendTo.special || {});
  
  recipients.forEach(id => {
    for (const client of wss.clients) {
      // Assuming each client has an 'id' property set somewhere in your code
      if ((client as any).id === id && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({
          type: 'new-notification',
          data: notification
        }));
      }
    }
  });
  
  // Fallback to Socket.IO if needed
  if (notification.sendTo.all) {
    io.emit("newNotification", notification);
  } else {
    Object.keys(notification.sendTo.special || {}).forEach(practitionerId => {
      io.to(practitionerId).emit("newNotification", notification);
    });
  }
};