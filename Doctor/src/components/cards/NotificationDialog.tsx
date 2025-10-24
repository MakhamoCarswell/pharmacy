import React, { useState, useEffect, useRef } from "react";
import { 
  FaComment, 
  FaCalendarAlt, 
  FaShoppingCart, 
  FaBell,
  FaBellSlash,
  FaCheckCircle,
  FaChevronLeft} from "react-icons/fa";
import { MdClose } from "react-icons/md";
import { IoMdAlert } from "react-icons/io";
import { BsChatDots, BsChatDotsFill } from "react-icons/bs";
import axios from 'axios';
import { format } from 'date-fns';
import { AnimatePresence, motion } from 'framer-motion';
import { useAudio } from 'react-use';
import notificationSound from '../../assets/sounds/dod.mp3';
import StatusBadge  from '../ui/StatusBadge';
import { formatDistanceToNow } from "date-fns/formatDistanceToNow";

interface NotificationProps {
  practitioner: Practitioner | null;  
  API_BASE_URL: string;
  unreadMessageCount: number;
  navigate: (path: string) => void;
  darkMode?: boolean;
}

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

const NotificationComponent: React.FC<NotificationProps> = ({
  practitioner,
  API_BASE_URL,
  navigate
}) => {
   const [isMobile, setIsMobile] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [senderAvatars, setSenderAvatars] = useState<Record<string, string>>({});
  const [senderNames, setSenderNames] = useState<Record<string, string>>({});
  const [, setIsHoveringBell] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
   useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth <= 768); // 768px is a common breakpoint for mobile
    };
    
    // Initial check
    checkIfMobile();
    
    // Add event listener for window resize
    window.addEventListener('resize', checkIfMobile);
    
    // Cleanup
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  const [audio, , audioControls] = useAudio({
    src: notificationSound,
    autoPlay: false
  });
  const notificationsRef = useRef<HTMLDivElement>(null);

  // Notification types configuration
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

  // Close notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchPractitionerDetails = async (practitionerId: string): Promise<{name: string, avatar: string | null}> => {
    try {
      const response = await axios.get<Practitioner>(`${API_BASE_URL}/api/practitioner/id/${practitionerId}`);
      return {
        name: response.data.name,
        avatar: response.data.picURL || null
      };
    } catch (error) {
      console.error('Error fetching practitioner details:', error);
      return {
        name: 'Unknown',
        avatar: null
      };
    }
  };

  const fetchNotifications = async (): Promise<{notifications: Notification[], latestUpdate: string | null}> => {
    try {
      const response = await axios.get<Notification[]>(`${API_BASE_URL}/api/notification`, {
        headers: {
          'Cache-Control': 'no-cache',
          'If-Modified-Since': lastUpdated || ''
        }
      });

      // Check if we got a 304 Not Modified response
      if (response.status === 304) {
        return { notifications: [], latestUpdate: null };
      }

      // Get the latest update timestamp from headers if available
      const serverLastUpdated = response.headers['last-modified'] || null;

      if (!practitioner) {
        return { notifications: response.data, latestUpdate: serverLastUpdated };
      }
      
      const filtered = response.data
        .filter(notification => {
          if (notification.sendTo.all) return true;
          const specialRecipients = Object.values(notification.sendTo.special || {});
          return specialRecipients.includes(practitioner.identifier);
        })
        .sort((a, b) => {
          const priorityOrder = { 'critical': 4, 'high': 3, 'normal': 2, 'low': 1 };
          return priorityOrder[b.origin.priority] - priorityOrder[a.origin.priority] || 
                 new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

      // Update unread count
      const newUnreadCount = filtered.filter(n => 
        (n.sendTo.all || Object.values(n.sendTo.special || {}).includes(practitioner.identifier)) &&
        !n.viewedBy[practitioner.identifier]
      ).length;
      setUnreadCount(newUnreadCount);

      // Fetch details for messages and direct messages
      const messages = filtered.filter(n => n.type === 'message' || n.type === 'direct-message');
      for (const message of messages) {
        if (!senderNames[message.message.senderUID] || !senderAvatars[message.message.senderUID]) {
          const { name, avatar } = await fetchPractitionerDetails(message.message.senderUID);
          setSenderNames(prev => ({
            ...prev,
            [message.message.senderUID]: name
          }));
          if (avatar) {
            setSenderAvatars(prev => ({
              ...prev,
              [message.message.senderUID]: avatar
            }));
          }
        }
      }

      return { notifications: filtered, latestUpdate: serverLastUpdated };
    } catch (error) {
      if (
        //@ts-ignore
        axios.isAxiosError(error) &&
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        
        (error as any).response?.status === 304
      ) {
        // Not modified - no changes
        return { notifications: [], latestUpdate: null };
      }
      console.error('Error fetching notifications:', error);
      return { notifications: [], latestUpdate: null };
    }
  };

  const markNotificationAsViewed = async (notificationId: string, userId: string): Promise<boolean> => {
    try {
      await axios.post(`${API_BASE_URL}/api/notification/${notificationId}/viewed`, {
        userId
      });
      return true;
    } catch (error) {
      console.error('Error marking notification as viewed:', error);
      return false;
    }
  };

  const markAllAsRead = async () => {
    if (!practitioner) return;
    
    try {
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
      
      setUnreadCount(0);
      audioControls.play(); // Play sound when marking all as read
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    if (practitioner && !notification.viewedBy[practitioner.identifier]) {
      const success = await markNotificationAsViewed(
        notification.notificationId, 
        practitioner.identifier
      );
      
      if (success) {
        setNotifications(prev => 
          prev.map(n => {
            if (n.notificationId === notification.notificationId) {
              return {
                ...n,
                viewedBy: {
                  ...n.viewedBy,
                  [practitioner.identifier]: true
                }
              };
            }
            return n;
          })
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    }
    
    navigateToNotificationDetail(notification);
    setNotificationsOpen(false);
  };

  const navigateToNotificationDetail = (notification: Notification) => {
    if (notification.message.actionLink) {
      navigate(notification.message.actionLink);
      return;
    }

    switch (notification.type) {
      case 'message':
      case 'direct-message':
        navigate(`/dashboard/noti_centre/${notification.notificationId}`);
        break;
      case 'calendar':
        navigate(`/dashboard/calendar`);
        break;
      case 'order':
        navigate(`/dashboard/orders`);
        break;
      case 'systemAlert':
      case 'comment':
      case 'diary':
      default:
        navigate(`/dashboard/noti_centre/${notification.notificationId}`);
        break;
    }
  };

  useEffect(() => {
    if (practitioner) {
      // This function will be called to check for updates
      const checkForUpdates = async () => {
        const { notifications: newNotifications, latestUpdate } = await fetchNotifications();
        
        if (newNotifications.length > 0) {
          setNotifications(prev => {
            // Merge new notifications with existing ones, avoiding duplicates
            const existingIds = new Set(prev.map(n => n.notificationId));
            const uniqueNew = newNotifications.filter(n => !existingIds.has(n.notificationId));
            return [...uniqueNew, ...prev].slice(0, 100); // Keep only the latest 100
          });
          
          // Update last modified timestamp if we got one
          if (latestUpdate) {
            setLastUpdated(latestUpdate);
          }

          // Play sound if there are new unread notifications
          const newUnread = newNotifications.filter(n => 
            (n.sendTo.all || Object.values(n.sendTo.special || {}).includes(practitioner.identifier)) &&
            !n.viewedBy[practitioner.identifier]
          );
          
          if (newUnread.length > 0) {
            audioControls.play();
          }
        }
      };

      // Initial load
      checkForUpdates();
      
      // Set up polling with exponential backoff when no updates are found
      let retryCount = 0;
      const maxRetryInterval = 300000; // 5 minutes
      let pollInterval = 30000; // Start with 30 seconds

      const pollForUpdates = () => {
        checkForUpdates().then(() => {
          // If we got updates, reset to normal polling interval
          retryCount = 0;
          pollInterval = 30000;
        }).catch(() => {
          // On error or no updates, increase interval with exponential backoff
          retryCount++;
          pollInterval = Math.min(30000 * Math.pow(2, retryCount), maxRetryInterval);
        });

        // Schedule next poll
        const timer = setTimeout(pollForUpdates, pollInterval);
        return () => clearTimeout(timer);
      };

      // Start polling
      const timer = setTimeout(pollForUpdates, pollInterval);
      return () => clearTimeout(timer);
    }
  }, [practitioner, lastUpdated]);

  const filteredNotifications = notifications
    .filter(notification => {
      return notification.sendTo.all || 
             (notification.sendTo.special && 
              practitioner && Object.values(notification.sendTo.special).includes(practitioner.identifier));
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const groupedNotifications = filteredNotifications.reduce((acc, notification) => {
    const date = format(new Date(notification.createdAt), 'yyyy-MM-dd');
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(notification);
    return acc;
  }, {} as Record<string, Notification[]>);

 
  return (
    <>
      {audio}
      
      {/* Notification Bell */}
      <div className="relative">
        <button 
          className={`relative p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
            notificationsOpen ? 'bg-gray-100 dark:bg-gray-700' : ''
          }`}
          onClick={() => {
            setNotificationsOpen(!notificationsOpen);
            if (!notificationsOpen && unreadCount > 0) {
              audioControls.play();
            }
          }}
          onMouseEnter={() => setIsHoveringBell(true)}
          onMouseLeave={() => setIsHoveringBell(false)}
          aria-label="Notifications"
          aria-expanded={notificationsOpen}
        >
          {unreadCount > 0 ? (
            <FaBell className="text-blue-500 dark:text-blue-400 h-5 w-5" />
          ) : (
            <FaBellSlash className="text-gray-500 dark:text-gray-400 h-5 w-5" />
          )}
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Notifications Panel */}
        <AnimatePresence>
          {notificationsOpen && (
            <motion.div
              initial={{ opacity: 0, y: isMobile ? '100%' : -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: isMobile ? '100%' : -20 }}
              transition={{ duration: 0.2 }}
              ref={notificationsRef}
              className={`
                ${isMobile ? 
                  'fixed inset-0 z-50 bg-white dark:bg-gray-800' : 
                  'fixed right-4 top-16 w-96 bg-white dark:bg-gray-800 shadow-xl rounded-lg z-50 border border-gray-200 dark:border-gray-700'
                }
              `}
            >
              {/* Header */}
              <div className={`p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center ${
                isMobile ? 'sticky top-0 bg-white dark:bg-gray-800 z-10' : ''
              }`}>
                {isMobile && (
                  <button 
                    onClick={() => setNotificationsOpen(false)}
                    className="text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-100 mr-2"
                  >
                    <FaChevronLeft size={20} />
                  </button>
                )}
                <div className="flex items-center space-x-2 flex-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white">Notifications</h3>
                  {unreadCount > 0 && (
                    <StatusBadge status="active" count={unreadCount} />
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  {unreadCount > 0 && (
                    <button 
                      onClick={markAllAsRead}
                      className={`${
                        isMobile ? 'text-sm' : 'text-xs'
                      } bg-blue-100 hover:bg-blue-200 dark:bg-blue-900 dark:hover:bg-blue-800 px-2 py-1 rounded flex items-center`}
                    >
                      <FaCheckCircle className="mr-1" />
                      {isMobile ? 'Mark all as read' : 'Mark all read'}
                    </button>
                  )}
                  {!isMobile && (
                    <button 
                      onClick={() => setNotificationsOpen(false)}
                      className="text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-100"
                      aria-label="Close notifications"
                    >
                      <MdClose size={20} />
                    </button>
                  )}
                </div>
              </div>
              
              {/* Notifications Content */}
              <div className={`${isMobile ? 'h-[calc(100vh-120px)] overflow-y-auto p-2' : 'max-h-[70vh] overflow-y-auto'}`}>
                {filteredNotifications.length === 0 ? (
                  <div className={`${isMobile ? 'h-[70vh]' : 'p-8'} text-center text-gray-500 dark:text-gray-400 flex flex-col items-center justify-center`}>
                    <FaBellSlash className="mx-auto h-8 w-8 mb-2" />
                    <p>No new notifications</p>
                  </div>
                ) : (
                  Object.entries(groupedNotifications).map(([date, dailyNotifications]) => (
                    <div key={date} className={`mb-4 ${isMobile ? 'mb-6' : ''}`}>
                      <div className="px-4 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700">
                        {format(new Date(date), 'MMMM d, yyyy')}
                      </div>
                      {dailyNotifications.map((notification) => {
                        const isViewed = practitioner 
                          ? notification.viewedBy[practitioner.identifier] 
                          : false;
                        const config = notificationConfig[notification.type];
                        const priority = priorityConfig[notification.origin.priority];
                        
                        const senderAvatar = (notification.type === 'message' || notification.type === 'direct-message') 
                          ? senderAvatars[notification.message.senderUID] 
                          : null;
                        const senderName = (notification.type === 'message' || notification.type === 'direct-message') 
                          ? senderNames[notification.message.senderUID] || 'Unknown'
                          : notification.origin.originName;

                        return (
                          <motion.div
                            key={notification.notificationId}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            className={`${isMobile ? 'p-3 mb-2' : 'p-4'} border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors ${
                              !isViewed ? `${config.bg} ${config.darkBg}` : ''
                            }`}
                            onClick={() => handleNotificationClick(notification)}
                          >
                            <div className="flex items-start space-x-3">
                              {senderAvatar ? (
                                <img 
                                  src={senderAvatar} 
                                  alt={senderName}
                                  className={`${isMobile ? 'h-12 w-12' : 'h-10 w-10'} rounded-full object-cover`}
                                />
                              ) : (
                                <div className={`p-2 rounded-full ${config.bg} ${config.darkBg} ${
                                  isMobile ? 'h-12 w-12 flex items-center justify-center' : ''
                                }`}>
                                  {React.cloneElement(config.icon, { size: isMobile ? 20 : undefined })}
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <p className={`${isMobile ? 'text-base' : 'text-sm'} font-medium ${
                                      !isViewed ? "text-gray-900 dark:text-white" : "text-gray-700 dark:text-gray-300"
                                    }`}>
                                      {senderName}
                                    </p>
                                    <p className={`${isMobile ? 'text-sm' : 'text-xs'} ${
                                      !isViewed ? "font-semibold" : ""
                                    } ${config.text} ${config.darkText}`}>
                                      {notification.message.text}
                                    </p>
                                  </div>
                                  {notification.origin.priority !== 'normal' && (
                                    <span className={`text-xs px-2 py-1 rounded-full ${
                                      priority.bg
                                    } ${priority.text} ${priority.darkBg} ${priority.darkText}`}>
                                      {notification.origin.priority}
                                    </span>
                                  )}
                                </div>
                                <div className={`mt-1 flex items-center ${
                                  isMobile ? 'text-sm' : 'text-xs'
                                } text-gray-500 dark:text-gray-400`}>
                                  <span className="capitalize">{config.label}</span>
                                  <span className="mx-2">•</span>
                                  <span>{formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}</span>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>
              
              {/* Footer */}
              <div className={`${isMobile ? 'p-4' : 'p-3'} border-t border-gray-200 dark:border-gray-700 flex justify-between items-center ${
                isMobile ? 'sticky bottom-0 bg-white dark:bg-gray-800' : ''
              }`}>
                <button 
                  className={`${isMobile ? 'text-base' : 'text-sm'} text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300`}
                  onClick={() => {
                    setNotificationsOpen(false);
                    navigate('/dashboard/noti_centre');
                  }}
                >
                  View all notifications
                </button>
                {isMobile && (
                  <button 
                    className={`${isMobile ? 'text-base' : 'text-sm'} text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100`}
                    onClick={() => setNotificationsOpen(false)}
                  >
                    Close
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};

export default NotificationComponent;