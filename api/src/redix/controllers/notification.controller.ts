import { Request, Response } from 'express';
import { 
  NotificationSystem,
  Message,
  Origin,
  SendTo,
  OrderDetails,
  CalendarDetails,
  Notification
} from '../models/notification.model';

const notificationSystem = NotificationSystem.getInstance();

// Cache setup
const cache = new Map<string, { data: any, timestamp: number, etag: string }>();
const CACHE_TTL = 30000; // 30 seconds cache lifetime

// Helper function to generate ETag
const generateETag = (data: any): string => {
  const str = JSON.stringify(data);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return `"${hash.toString(16)}"`;
};

// Cache middleware
const checkCache = (key: string): { data: any, etag: string } | null => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return { data: cached.data, etag: cached.etag };
  }
  return null;
};

export const createNotification = async (req: Request, res: Response) => {
  try {
    console.log("Incoming request body:", req.body);
    
    const { type, sendTo, origin, message, order, calendar } = req.body;

    // Validate required fields
    if (!type || !sendTo || !origin || !message) {
      console.log("Missing fields:", { type, sendTo, origin, message });
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: {
          type: "string (message|groupChat|systemAlert|order|calendar)",
          sendTo: "{ all: boolean, special?: object }",
          origin: "{ senderId: string, role: string }",
          message: "{ title: string, body: string }",
          optional: {
            order: "OrderDetails (required for type=order)",
            calendar: "CalendarDetails (required for type=calendar)"
          }
        }
      });
    }

    // Type-specific validation
    if (type === 'order' && !order) {
      return res.status(400).json({ 
        error: 'Order details required for order notifications',
        requiredFields: {
          orderPriority: "low|normal|high",
          cost: "string",
          quality: "string",
          supplier: "string",
          expectedDate: "ISO string",
          notes: "string",
          status: "pending|active|completed|cancelled",
          wasNotified: "boolean"
        }
      });
    }

    if (type === 'calendar' && !calendar) {
      return res.status(400).json({ 
        error: 'Calendar details required for calendar notifications',
        requiredFields: {
          calendarPriority: "low|normal|high",
          updatedAt: "ISO string",
          topic: "string",
          notes: "string",
          setArlemDate: "ISO string",
          wasNotified: "boolean"
        }
      });
    }

    // Create notification
    const notification = await notificationSystem.createNotification(
      type as "message" | "groupChat" | "systemAlert" | "order" | "calendar",
      sendTo as SendTo,
      origin as Origin,
      message as Message,
      order as OrderDetails,
      calendar as CalendarDetails
    );
    
    // Invalidate relevant caches
    cache.clear();
    
    console.log("Notification created:", notification);
    return res.status(201).json(notification);
  } catch (error) {
    let errorMessage = 'Unknown error';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    console.error("Create error details:", {
      error: errorMessage,
      rawError: error
    });
    return res.status(500).json({ 
      error: 'Failed to create notification',
      details: errorMessage
    });
  }
};

export const getAllNotifications = async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;
    
    // Create cache key based on request parameters
    const cacheKey = `notifications:${limit}:${offset}`;
    
    // Check for conditional request
    const ifNoneMatch = req.headers['if-none-match'];
    const cached = checkCache(cacheKey);
    
    if (cached && ifNoneMatch === cached.etag) {
      return res.status(304).end(); // Not Modified
    }
    
    // If we have fresh cached data, return it
    if (cached) {
      res.setHeader('ETag', cached.etag);
      return res.status(200).json(cached.data);
    }
    
    // Fetch fresh data from Redis
    const notifications = await notificationSystem.getAllNotifications(limit, offset);
    const etag = generateETag(notifications);
    
    // Cache the response
    cache.set(cacheKey, { 
      data: notifications, 
      timestamp: Date.now(),
      etag
    });
    
    // Set headers and return
    res.setHeader('ETag', etag);
    return res.status(200).json(notifications);
  } catch (error) {
    console.error("Get all error:", error);
    return res.status(500).json({ error: 'Failed to get notifications' });
  }
};

export const getNotification = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const cacheKey = `notification:${id}`;
    
    // Check cache first
    const cached = checkCache(cacheKey);
    const ifNoneMatch = req.headers['if-none-match'];
    
    if (cached && ifNoneMatch === cached.etag) {
      return res.status(304).end();
    }
    
    if (cached) {
      res.setHeader('ETag', cached.etag);
      return res.status(200).json(cached.data);
    }
    
    const notification = await notificationSystem.getNotification(id);

    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    
    const etag = generateETag(notification);
    cache.set(cacheKey, {
      data: notification,
      timestamp: Date.now(),
      etag
    });
    
    res.setHeader('ETag', etag);
    return res.status(200).json(notification);
  } catch (error) {
    console.error("Get error:", error);
    return res.status(500).json({ error: 'Failed to get notification' });
  }
};

export const deleteNotification = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await notificationSystem.deleteNotification(id);
    
    // Invalidate caches
    cache.clear();
    
    return res.status(200).json({ message: 'Notification deleted' });
  } catch (error) {
    console.error("Delete error:", error);
    return res.status(500).json({ error: 'Failed to delete notification' });
  }
};

export const markNotificationAsViewed = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "Missing userId" });
    }

    const updated = await notificationSystem.markAsViewed(id, userId);
    if (!updated) {
      return res.status(404).json({ error: "Notification not found" });
    }

    // Invalidate relevant caches
    cache.forEach((_, key) => {
      if (key.startsWith('notification:') || key.startsWith('notifications:')) {
        cache.delete(key);
      }
    });
    
    return res.status(200).json(updated);
  } catch (error) {
    console.error("Mark as viewed error:", error);
    return res.status(500).json({ error: 'Failed to mark as viewed' });
  }
};

export const markAllAsRead = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: "Missing userId" });
    }

    // Get all notifications for this user
    const allNotifications = await notificationSystem.getAllNotifications(1000, 0);
    const userNotifications = allNotifications.filter(notification => 
      notification.sendTo.all || 
      (notification.sendTo.special && Object.values(notification.sendTo.special).includes(userId))
    );

    // Mark each as viewed
    const updatePromises = userNotifications
      .filter(notification => !notification.viewedBy[userId])
      .map(notification => 
        notificationSystem.markAsViewed(notification.notificationId, userId)
      );

    await Promise.all(updatePromises);
    
    // Clear all notification caches
    cache.clear();
    
    return res.status(200).json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error("Mark all as read error:", error);
    return res.status(500).json({ error: 'Failed to mark all as read' });
  }
};