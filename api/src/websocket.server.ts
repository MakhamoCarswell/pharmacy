// websocket.server.ts
import { WebSocketServer, WebSocket } from 'ws';
import { NotificationSystem, Notification as AppNotification } from './redix/models/notification.model';
import { sendNotification } from './utils/notification.utils';

const notificationSystem = NotificationSystem.getInstance();

export const setupWebSocketServer = (server: any) => {
  const wss = new WebSocketServer({ server, path: '/ws/notifications' });
  const clients = new Map<string, WebSocket>();

  wss.on('connection', (ws, req) => {
    console.log('New WebSocket connection');
    
    let practitionerId: string | null = null;
    
    // Handle authentication and initial data
    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        if (data.type === 'auth' && data.practitionerId) {
          practitionerId = data.practitionerId;
          if (practitionerId) {
            clients.set(practitionerId, ws);
          }
          
          // Send initial notifications
          const allNotifications = await notificationSystem.getAllNotifications(50, 0);
          const filtered = allNotifications.filter(notification => 
            notification.sendTo.all || 
            (notification.sendTo.special && 
             practitionerId !== null && Object.values(notification.sendTo.special).includes(practitionerId as string))
          );
          
          ws.send(JSON.stringify({
            type: 'all-notifications',
            data: filtered
          }));
        }
        
        if (data.type === 'mark-viewed' && practitionerId) {
          const updated = await notificationSystem.markAsViewed(
            data.notificationId, 
            data.userId
          );
          
          if (updated) {
            // Broadcast update to all relevant clients
            broadcastNotificationUpdate(updated);
          }
        }
        
        if (data.type === 'mark-all-read' && practitionerId) {
          const allNotifications = await notificationSystem.getAllNotifications(1000, 0);
          const userNotifications = allNotifications.filter(notification => 
            notification.sendTo.all || 
            (notification.sendTo.special && 
             practitionerId !== null && Object.values(notification.sendTo.special).includes(practitionerId))
          );

          const updatePromises = userNotifications
            .filter(notification => practitionerId !== null && !notification.viewedBy[practitionerId])
            .map(notification => 
              notificationSystem.markAsViewed(notification.notificationId, practitionerId as string)
            );

          const updated = await Promise.all(updatePromises);
          updated.forEach(notif => {
            if (notif) broadcastNotificationUpdate(notif);
          });
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', () => {
      if (practitionerId) {
        clients.delete(practitionerId);
      }
    });
    
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      if (practitionerId) {
        clients.delete(practitionerId);
      }
    });
  });

  const broadcastNotificationUpdate = (notification: AppNotification) => {
    // Send to all recipients who have this notification
    const recipients = notification.sendTo.all 
      ? Array.from(clients.keys())
      : Object.values(notification.sendTo.special || {});
    
    recipients.forEach(id => {
      const client = clients.get(id);
      if (client?.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({
          type: 'notification-update',
          data: notification
        }));
      }
    });
  };

  return wss;
};