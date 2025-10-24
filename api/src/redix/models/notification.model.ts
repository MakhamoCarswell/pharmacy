import { Redis } from '@upstash/redis';
import { randomUUID } from 'crypto';

export interface SendTo {
  all: boolean;
  special?: Record<string, string>;
}

export interface Origin {
  senderId: string;
  role: string;
  timeStamp?: string;
}

export interface Message {
  title: string;
  body: string;
}

export interface OrderDetails {
  orderPriority: 'low' | 'normal' | 'high';
  cost: string;
  quality: string;
  supplier: string;
  expectedDate: string;
  notes: string;
  status: 'pending' | 'active' | 'completed' | 'cancelled';
  wasNotified: boolean;
}

export interface CalendarDetails {
  calendarPriority: 'low' | 'normal' | 'high';
  updatedAt: string;
  topic: string;
  notes: string;
  setArlemDate: string;
  wasNotified: boolean;
}

export interface Notification {
  notificationId: string;
  type: "message" | "groupChat" | "systemAlert" | "order" | "calendar";
  sendTo: SendTo;
  viewedBy: Record<string, boolean>;
  origin: Origin;
  message: Message;
  order?: OrderDetails;
  calendar?: CalendarDetails;
  createdAt: string;
}

export class NotificationSystem {
  private static instance: NotificationSystem;
  private redis: Redis;

  private constructor() {
    this.redis = new Redis({
        url: process.env.REDIS_URL2,
        token: process.env.REDIS_TOKEN2,
    });
}

  public static getInstance(): NotificationSystem {
    if (!NotificationSystem.instance) {
      NotificationSystem.instance = new NotificationSystem();
    }
    return NotificationSystem.instance;
  }

  async createNotification(
    type: "message" | "groupChat" | "systemAlert" | "order" | "calendar",
    sendTo: SendTo,
    origin: Origin,
    message: Message,
    order?: OrderDetails,
    calendar?: CalendarDetails
  ): Promise<Notification> {
    const notificationId = `notif_${randomUUID()}`;
    const timestamp = new Date().toISOString();

    const notification: Notification = {
      notificationId,
      type,
      sendTo: {
        all: sendTo.all,
        special: sendTo.special || {}
      },
      viewedBy: {},
      origin: {
        ...origin,
        timeStamp: timestamp
      },
      message,
      order,
      calendar,
      createdAt: timestamp
    };

    await this.redis.set(`notification:${notificationId}`, JSON.stringify(notification));
    return notification;
  }

  async getNotification(notificationId: string): Promise<Notification | null> {
    const data = await this.redis.get(`notification:${notificationId}`);
    
    if (!data) return null;
    
    try {
      return typeof data === 'string' 
        ? JSON.parse(data) 
        : data as unknown as Notification;
    } catch (e) {
      console.error('Failed to parse notification:', data);
      return null;
    }
  }

  async getAllNotifications(parsedLimit: number, parsedOffset: number): Promise<Notification[]> {
    try {
      const allKeys: string[] = [];
      let cursor = 0;
      
      do {
        const [newCursor, keys] = await this.redis.scan(
          cursor,
          { match: 'notification:*', count: 100 }
        );
        allKeys.push(...keys);
        cursor = Number(newCursor);
      } while (cursor !== 0);

      console.log('Found keys:', allKeys);
      
      if (allKeys.length === 0) return [];

      const values = await this.redis.mget(...allKeys);
      
      return values.map(v => {
        try {
          if (typeof v === 'object' && v !== null) {
            return v as unknown as Notification;
          }
          return JSON.parse(v as string);
        } catch (e) {
          console.error('Failed to parse notification:', v);
          return null;
        }
      }).filter((v): v is Notification => v !== null);
    } catch (error) {
      console.error("Failed to fetch notifications:", {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
      return [];
    }
  }

  async deleteNotification(notificationId: string): Promise<void> {
    await this.redis.del(`notification:${notificationId}`);
  }

  async markAsViewed(notificationId: string, userId: string): Promise<Notification | null> {
    const notif = await this.getNotification(notificationId);
    if (!notif) return null;

    notif.viewedBy[userId] = true;

    await this.redis.set(`notification:${notificationId}`, JSON.stringify(notif));
    return notif;
  }
}