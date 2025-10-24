import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { format } from 'date-fns';
import {
  FaBell,
  FaComment,
  FaCalendarAlt,
  FaShoppingCart,
  FaCheck,
  FaTrash,
  FaEye,
  
} from 'react-icons/fa';
import {
  MdError,
  MdNotificationsOff
} from 'react-icons/md';
import { IoMdAlert } from 'react-icons/io';
import { BsChatDots, BsChatDotsFill } from 'react-icons/bs';
import { motion } from 'framer-motion';
import StatusBadge  from '../components/ui/StatusBadge';
import { formatDistanceToNow } from 'date-fns/formatDistanceToNow';

interface Notification {
  notificationId: string;
  type: "message" | "systemAlert" | "direct-message" | "comment" | "calendar" | "order" | "diary";
  sendTo: {
    all: boolean;
    special: Record<string, string>;
  };
  origin: {
    originName: string;
    priority: 'low' | 'normal' | 'high' | 'critical';
    timeStamp?: string;
    avatar?: string;
  };
  message: {
    senderUID: string;
    senderName?: string;
    text: string;
    comment?: boolean;
    actionLink?: string;
    metadata?: Record<string, unknown>;
  };
  viewedBy: Record<string, boolean>;
  createdAt: string;
  updatedAt: string;
}

interface Practitioner {
  practitionerId: string;
  identifier: string;
  name: string;
  avatar?: string;
  picURL?: string;
}

interface SenderProfile {
  picURL?: string;
  name: string;
}

const notificationConfig = {
  message: {
    icon: <BsChatDots className="text-blue-500" />,
    bg: "bg-blue-50",
    text: "text-blue-800",
    darkBg: "dark:bg-blue-900/30",
    darkText: "dark:text-blue-200",
    label: "Message"
  },
  "direct-message": {
    icon: <BsChatDotsFill className="text-purple-500" />,
    bg: "bg-purple-50",
    text: "text-purple-800",
    darkBg: "dark:bg-purple-900/30",
    darkText: "dark:text-purple-200",
    label: "Direct Message"
  },
  systemAlert: {
    icon: <IoMdAlert className="text-red-500" />,
    bg: "bg-red-50",
    text: "text-red-800",
    darkBg: "dark:bg-red-900/30",
    darkText: "dark:text-red-200",
    label: "System Alert"
  },
  comment: {
    icon: <FaComment className="text-teal-500" />,
    bg: "bg-teal-50",
    text: "text-teal-800",
    darkBg: "dark:bg-teal-900/30",
    darkText: "dark:text-teal-200",
    label: "Comment"
  },
  calendar: {
    icon: <FaCalendarAlt className="text-indigo-500" />,
    bg: "bg-indigo-50",
    text: "text-indigo-800",
    darkBg: "dark:bg-indigo-900/30",
    darkText: "dark:text-indigo-200",
    label: "Calendar"
  },
  order: {
    icon: <FaShoppingCart className="text-orange-500" />,
    bg: "bg-orange-50",
    text: "text-orange-800",
    darkBg: "dark:bg-orange-900/30",
    darkText: "dark:text-orange-200",
    label: "Order"
  },
  diary: {
    icon: <FaCalendarAlt className="text-indigo-500" />,
    bg: "bg-indigo-50",
    text: "text-indigo-800",
    darkBg: "dark:bg-indigo-900/30",
    darkText: "dark:text-indigo-200",
    label: "Diary"
  }
};

const priorityConfig = {
  low: {
    bg: "bg-blue-100",
    text: "text-blue-800",
    darkBg: "dark:bg-blue-900",
    darkText: "dark:text-blue-200"
  },
  normal: {
    bg: "bg-green-100",
    text: "text-green-800",
    darkBg: "dark:bg-green-900",
    darkText: "dark:text-green-200"
  },
  high: {
    bg: "bg-yellow-100",
    text: "text-yellow-800",
    darkBg: "dark:bg-yellow-900",
    darkText: "dark:text-yellow-200"
  },
  critical: {
    bg: "bg-red-100",
    text: "text-red-800",
    darkBg: "dark:bg-red-900",
    darkText: "dark:text-red-200"
  }
};

const NotificationsPage = () => {
  const currentPractitioner = JSON.parse(localStorage.getItem("practitioner") || '{}');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'unread' | 'priority'>('all');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
  const [senderProfiles, setSenderProfiles] = useState<Record<string, SenderProfile>>({});
  const navigate = useNavigate();

  const practitioner: Practitioner | null = {
    practitionerId: currentPractitioner.practitionerId,
    identifier: currentPractitioner.identifier,
    name: currentPractitioner.name || 'Unknown',
    picURL: currentPractitioner.picURL
  };

  const API_BASE_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const response = await axios.get<Notification[]>(`${API_BASE_URL}/api/notification`);
      
      const filtered = response.data
        .filter(notification => {
          if (!practitioner) return true;
          if (notification.sendTo.all) return true;
          const specialRecipients = Object.values(notification.sendTo.special || {});
          return specialRecipients.includes(practitioner.identifier);
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      setNotifications(filtered);
      setError(null);

      // Fetch sender profiles for message notifications
      const messageNotifications = filtered.filter(
        n => (n.type === 'message' || n.type === 'direct-message') && n.message.senderUID
      );
      await fetchSenderProfiles(messageNotifications);
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError('Failed to load notifications. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const fetchSenderProfiles = async (notifications: Notification[]) => {
    try {
      const senderUIDs = Array.from(
        new Set(notifications.map(n => n.message.senderUID))
      ).filter(Boolean);

      const profiles: Record<string, SenderProfile> = {};

      await Promise.all(
        senderUIDs.map(async uid => {
          try {
            const response = await axios.get<Practitioner>(`${API_BASE_URL}/api/practitioner/id/${uid}`);
            profiles[uid] = {
              picURL: response.data.picURL,
              name: response.data.name || 'Unknown'
            };
          } catch (err) {
            console.error(`Error fetching profile for sender ${uid}:`, err);
            profiles[uid] = { name: 'Unknown' };
          }
        })
      );

      setSenderProfiles(prev => ({ ...prev, ...profiles }));
    } catch (err) {
      console.error('Error fetching sender profiles:', err);
    }
  };

  const markAsRead = async (notificationId: string) => {
    if (!practitioner) return;
    
    try {
      await axios.post(`${API_BASE_URL}/api/notification/${notificationId}/viewed`, {
        userId: practitioner.identifier
      });
      
      setNotifications(prev => 
        prev.map(n => 
          n.notificationId === notificationId 
            ? { ...n, viewedBy: { ...n.viewedBy, [practitioner.identifier]: true } } 
            : n
        )
      );
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    if (!practitioner) return;
    
    try {
      setIsMarkingAllRead(true);
      await axios.post(`${API_BASE_URL}/api/notification/mark-all-read`, {
        userId: practitioner.identifier
      });
      
      setNotifications(prev => 
        prev.map(n => ({
          ...n,
          viewedBy: {
            ...n.viewedBy,
            [practitioner.identifier]: true
          }
        }))
      );
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    } finally {
      setIsMarkingAllRead(false);
    }
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/notification/${notificationId}`);
      setNotifications(prev => prev.filter(n => n.notificationId !== notificationId));
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!practitioner) return;
    
    if (!notification.viewedBy[practitioner.identifier]) {
      markAsRead(notification.notificationId);
    }

    if (notification.message.actionLink) {
      navigate(notification.message.actionLink);
      return;
    }

    switch (notification.type) {
      case 'message':
      case 'direct-message':
        navigate(`/dashboard/messages/${notification.message.senderUID}`);
        break;
      case 'calendar':
        navigate(`/dashboard/calendar`);
        break;
      case 'order':
        navigate(`/dashboard/orders`);
        break;
      default:
        navigate(`/dashboard/noti_centre/${notification.notificationId}`);
        break;
    }
  };

  useEffect(() => {
    fetchNotifications();
    
    const intervalId = setInterval(fetchNotifications, 30000);
    
    return () => clearInterval(intervalId);
  }, []);

  const filteredNotifications = notifications.filter(notification => {
    if (selectedFilter === 'unread' && practitioner) {
      if (notification.viewedBy[practitioner.identifier]) return false;
    }
    
    if (selectedFilter === 'priority') {
      if (notification.origin.priority !== 'high' && notification.origin.priority !== 'critical') {
        return false;
      }
    }
    
    if (selectedType && notification.type !== selectedType) {
      return false;
    }
    
    return true;
  });

  const groupedNotifications = filteredNotifications.reduce((acc, notification) => {
    const date = format(new Date(notification.createdAt), 'yyyy-MM-dd');
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(notification);
    return acc;
  }, {} as Record<string, Notification[]>);

  const unreadCount = practitioner 
    ? notifications.filter(n => !n.viewedBy[practitioner.identifier]).length 
    : 0;

  const renderNotificationIcon = (notification: Notification) => {
    if ((notification.type === 'message' || notification.type === 'direct-message') && 
        senderProfiles[notification.message.senderUID]?.picURL) {
      return (
        <img 
          src={senderProfiles[notification.message.senderUID].picURL} 
          alt={senderProfiles[notification.message.senderUID].name} 
          className="w-10 h-10 rounded-full object-cover border-2 border-white dark:border-gray-700"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.onerror = null;
            target.src = '';
            target.className = 'w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center border-2 border-white dark:border-gray-700';
            target.innerHTML = '<svg class="w-5 h-5 text-gray-500 dark:text-gray-400" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd"></path></svg>';
          }}
        />
      );
    }
    
    return (
      <div className={`p-2 rounded-full ${
        notificationConfig[notification.type].bg.replace('50', '100')} ${
        notificationConfig[notification.type].darkBg.replace('30', '50')
      }`}>
        {notificationConfig[notification.type].icon}
      </div>
    );
  };

  const getSenderName = (notification: Notification): string => {
    if (notification.type === 'message' || notification.type === 'direct-message') {
      return senderProfiles[notification.message.senderUID]?.name || 'Unknown';
    }
    return notification.origin.originName;
  };

  if (loading && notifications.length === 0) {
    return (
      <div className="min-h-screen p-6 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen p-6 bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="max-w-4xl mx-auto text-center">
          <MdError className="mx-auto text-5xl text-red-500 mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Error Loading Notifications</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">{error}</p>
          <button
            onClick={fetchNotifications}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white flex items-center">
            <FaBell className="mr-3 text-blue-500" />
            Notifications
            {unreadCount > 0 && (
              <StatusBadge status="active" count={unreadCount} className="ml-3" />
            )}
          </h1>
          
          <div className="flex space-x-2">
            <button
              onClick={markAllAsRead}
              disabled={unreadCount === 0 || isMarkingAllRead}
              className={`flex items-center px-3 py-2 rounded-lg ${
                unreadCount === 0 ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400' : 
                'bg-blue-600 hover:bg-blue-700 text-white'
              } transition-colors`}
            >
              <FaCheck className="mr-2" />
              {isMarkingAllRead ? 'Marking...' : 'Mark all as read'}
            </button>
          </div>
        </div>

        <div className="mb-6 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Filter:</span>
              <button
                onClick={() => setSelectedFilter('all')}
                className={`px-3 py-1 text-sm rounded-full ${
                  selectedFilter === 'all' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 
                  'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setSelectedFilter('unread')}
                className={`px-3 py-1 text-sm rounded-full ${
                  selectedFilter === 'unread' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 
                  'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                }`}
              >
                Unread
              </button>
              <button
                onClick={() => setSelectedFilter('priority')}
                className={`px-3 py-1 text-sm rounded-full ${
                  selectedFilter === 'priority' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 
                  'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                }`}
              >
                Priority
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Type:</span>
              <button
                onClick={() => setSelectedType(null)}
                className={`px-3 py-1 text-sm rounded-full ${
                  selectedType === null ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 
                  'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                }`}
              >
                All
              </button>
              {Object.keys(notificationConfig).map(type => (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={`px-3 py-1 text-sm rounded-full flex items-center ${
                    selectedType === type ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 
                    'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                  }`}
                >
                  <span className="mr-1">{notificationConfig[type as keyof typeof notificationConfig].icon}</span>
                  {notificationConfig[type as keyof typeof notificationConfig].label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredNotifications.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
            <MdNotificationsOff className="mx-auto text-4xl text-gray-400 mb-4" />
            <h3 className="text-xl font-medium text-gray-700 dark:text-gray-300 mb-2">
              No notifications found
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              {selectedFilter === 'all' && selectedType === null
                ? "You don't have any notifications yet."
                : "No notifications match your current filters."}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedNotifications).map(([date, dailyNotifications]) => (
              <div key={date} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {format(new Date(date), 'MMMM d, yyyy')}
                  </h3>
                </div>
                
                <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                  {dailyNotifications.map((notification) => {
                    const isUnread = practitioner && !notification.viewedBy[practitioner.identifier];
                    const config = notificationConfig[notification.type];
                    const priority = priorityConfig[notification.origin.priority];
                    const senderName = getSenderName(notification);
                    
                    return (
                      <motion.li
                        key={notification.notificationId}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                        className={`${isUnread ? `${config.bg} ${config.darkBg}` : ''} hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors`}
                      >
                        <div 
                          className="px-4 py-3 flex items-start cursor-pointer"
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="flex-shrink-0">
                            {renderNotificationIcon(notification)}
                          </div>
                          
                          <div className="ml-3 flex-1 min-w-0">
                            <div className="flex justify-between">
                              <p className={`text-sm font-medium ${
                                isUnread ? "text-gray-900 dark:text-white" : "text-gray-700 dark:text-gray-300"
                              }`}>
                                {senderName}
                              </p>
                              <div className="flex items-center space-x-2">
                                {notification.origin.priority !== 'normal' && (
                                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                                    priority.bg
                                  } ${priority.text} ${priority.darkBg} ${priority.darkText}`}>
                                    {notification.origin.priority}
                                  </span>
                                )}
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                                </span>
                              </div>
                            </div>
                            
                            <p className={`mt-1 text-sm ${
                              isUnread ? `${config.text} ${config.darkText}` : 'text-gray-600 dark:text-gray-400'
                            }`}>
                              {notification.message.text}
                            </p>
                            
                            {notification.message.comment && (
                              <span className="inline-block mt-1 text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 px-2 py-0.5 rounded">
                                Comment
                              </span>
                            )}
                          </div>
                          
                          <div className="ml-4 flex-shrink-0 flex space-x-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/dashboard/noti_centre/${notification.notificationId}`);
                              }}
                              className="text-gray-400 hover:text-green-500 dark:text-gray-500 dark:hover:text-green-400"
                              title="View details"
                            >
                              <FaEye size={14} />
                            </button>
                            {isUnread && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  markAsRead(notification.notificationId);
                                }}
                                className="text-gray-400 hover:text-blue-500 dark:text-gray-500 dark:hover:text-blue-400"
                                title="Mark as read"
                              >
                                <FaCheck size={14} />
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteNotification(notification.notificationId);
                              }}
                              className="text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400"
                              title="Delete"
                            >
                              <FaTrash size={14} />
                            </button>
                          </div>
                        </div>
                      </motion.li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;