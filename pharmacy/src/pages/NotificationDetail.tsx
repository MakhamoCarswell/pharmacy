import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { format } from 'date-fns';
import {
  FaComment,
  FaCalendarAlt,
  FaShoppingCart,
  FaArrowLeft,
  FaTrash,
  FaBell,
  FaBellSlash
} from 'react-icons/fa';
import { IoMdAlert } from 'react-icons/io';
import { BsChatDots, BsChatDotsFill } from 'react-icons/bs';
import { MdError, MdNotificationsOff } from 'react-icons/md';
import { motion } from 'framer-motion';
import StatusBadge from '../components/ui/StatusBadge';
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
  updatedAt?: string;
}

interface Practitioner {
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

const NotificationDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [notification, setNotification] = useState<Notification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMarkingViewed, setIsMarkingViewed] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [senderProfile, setSenderProfile] = useState<Practitioner | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  
  const currentPractitioner = JSON.parse(localStorage.getItem("practitioner") || '{}');
  const API_BASE_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

  useEffect(() => {
    const fetchNotification = async () => {
      try {
        setLoading(true);
        const response = await axios.get<Notification>(`${API_BASE_URL}/api/notification/${id}`);
        
        const notificationData = {
          ...response.data,
          updatedAt: response.data.updatedAt || response.data.createdAt,
          origin: {
            originName: response.data.origin?.originName || 'System',
            priority: response.data.origin?.priority || 'normal',
            avatar: response.data.origin?.avatar,
            timeStamp: response.data.origin?.timeStamp
          },
          message: {
            senderUID: response.data.message?.senderUID || '',
            senderName: response.data.message?.senderName,
            text: response.data.message?.text || 'No message content',
            comment: response.data.message?.comment || false,
            actionLink: response.data.message?.actionLink,
            metadata: response.data.message?.metadata || {}
          },
          viewedBy: response.data.viewedBy || {}
        };

        setNotification(notificationData);
        
        if (currentPractitioner?.identifier && 
            (!notificationData.viewedBy || !notificationData.viewedBy[currentPractitioner.identifier])) {
          await markAsViewed(notificationData.notificationId);
        }
        
        if ((notificationData.type === 'message' || notificationData.type === 'direct-message') && 
            notificationData.message.senderUID) {
          fetchSenderProfile(notificationData.message.senderUID);
        }
        
        setError(null);
      } catch (err) {
        console.error('Error fetching notification:', err);
        setError('Failed to load notification. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    const fetchSenderProfile = async (senderUID: string) => {
      try {
        const response = await axios.get<Practitioner>(`${API_BASE_URL}/api/practitioner/id/${senderUID}`);
        setSenderProfile(response.data);
      } catch (err) {
        console.error('Error fetching sender profile:', err);
        setSenderProfile(null);
      }
    };

    const markAsViewed = async (notificationId: string) => {
      try {
        setIsMarkingViewed(true);
        await axios.post(`${API_BASE_URL}/api/notification/${notificationId}/viewed`, {
          userId: currentPractitioner.identifier
        });
        
        setNotification(prev => ({
          ...prev!,
          viewedBy: {
            ...prev?.viewedBy,
            [currentPractitioner.identifier]: true
          },
          updatedAt: new Date().toISOString()
        }));
      } catch (err) {
        console.error('Error marking notification as viewed:', err);
      } finally {
        setIsMarkingViewed(false);
      }
    };

    fetchNotification();
  }, [id, currentPractitioner.identifier, API_BASE_URL]);

  const handleDelete = async () => {
    if (!notification) return;
    
    try {
      setIsDeleting(true);
      await axios.delete(`${API_BASE_URL}/api/notification/${notification.notificationId}`);
      navigate('/dashboard/noti_centre', { state: { deleted: true } });
    } catch (err) {
      console.error('Error deleting notification:', err);
      setError('Failed to delete notification. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
    // Here you would typically make an API call to update mute status
  };

  if (loading) {
    return (
      <div className="min-h-screen p-6 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
            <div className="h-20 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-screen p-6 bg-gray-50 dark:bg-gray-900 flex items-center justify-center"
      >
        <div className="max-w-4xl mx-auto text-center">
          <MdError className="mx-auto text-5xl text-red-500 mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Error Loading Notification</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">{error}</p>
          <div className="flex justify-center space-x-4">
            <button
              onClick={() => navigate(-1)}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Go Back
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  if (!notification) {
    return (
      <div className="min-h-screen p-6 bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="max-w-4xl mx-auto text-center">
          <MdNotificationsOff className="mx-auto text-5xl text-gray-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Notification Not Found</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">The requested notification could not be found.</p>
          <button
            onClick={() => navigate('/dashboard/noti_centre')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Notifications
          </button>
        </div>
      </div>
    );
  }

  const config = notificationConfig[notification.type];
  const priority = priorityConfig[notification.origin.priority];
  const isUnread = currentPractitioner?.identifier && 
                   (!notification.viewedBy || !notification.viewedBy[currentPractitioner.identifier]);

  const renderIcon = () => {
    if ((notification.type === 'message' || notification.type === 'direct-message') && senderProfile?.picURL) {
      return (
        <img 
          src={senderProfile.picURL} 
          alt={senderProfile.name} 
          className="w-12 h-12 rounded-full object-cover border-2 border-white dark:border-gray-700"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.onerror = null;
            target.src = '';
            target.className = 'w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center border-2 border-white dark:border-gray-700';
            target.innerHTML = '<svg class="w-6 h-6 text-gray-500 dark:text-gray-400" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd"></path></svg>';
          }}
        />
      );
    }
    
    return (
      <div className={`p-3 rounded-full ${config.bg.replace('50', '100')} ${config.darkBg.replace('30', '50')}`}>
        {config.icon}
      </div>
    );
  };

  const getActionButtonText = () => {
    if (notification.message.actionLink) return 'View Details';
    switch (notification.type) {
      case 'message':
      case 'direct-message':
        return 'View Chat';
      case 'calendar':
        return 'View Calendar';
      case 'order':
        return 'View Order';
      default:
        return 'View Related Content';
    }
  };

  const handleActionClick = () => {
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
        navigate('/dashboard/calendar');
        break;
      case 'order':
        navigate('/dashboard/orders');
        break;
      default:
        navigate('/dashboard/noti_centre');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen p-6 bg-gray-50 dark:bg-gray-900"
    >
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => navigate('/dashboard/noti_centre')}
            className="flex items-center text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
            disabled={isMarkingViewed}
          >
            <FaArrowLeft className="mr-2" />
            Back to Notifications
          </button>
          
          <div className="flex items-center space-x-3">
            <button
              onClick={toggleMute}
              className={`p-2 rounded-full ${isMuted ? 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300' : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400'}`}
              title={isMuted ? 'Unmute notifications' : 'Mute notifications'}
            >
              {isMuted ? <FaBellSlash /> : <FaBell />}
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-2 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-800/50"
              title="Delete notification"
            >
              <FaTrash />
            </button>
          </div>
        </div>

        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden ${isUnread ? config.bg + ' ' + config.darkBg : ''}`}
        >
          <div className="p-6">
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-start space-x-4">
                {renderIcon()}
                <div>
                  <h2 className="text-xl font-bold text-gray-800 dark:text-white">
                    {notification.origin.originName}
                  </h2>
                  <div className="flex items-center mt-1 space-x-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${priority.bg} ${priority.text} ${priority.darkBg} ${priority.darkText}`}>
                      {notification.origin.priority}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                    </span>
                    {isUnread && (
                      <StatusBadge status="active" count={1} />
                    )}
                  </div>
                </div>
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {format(new Date(notification.updatedAt || notification.createdAt), 'PPpp')}
              </div>
            </div>

            <div className="mb-6">
              <p className={`text-gray-700 dark:text-gray-300 text-lg mb-4 ${isUnread ? config.text + ' ' + config.darkText : ''}`}>
                {notification.message.text}
              </p>
              
              {notification.message.comment && (
                <div className={`${config.bg} ${config.darkBg} p-4 rounded-lg mb-4`}>
                  <span className={`${config.text} ${config.darkText} font-medium`}>Comment:</span>
                  <p className={`mt-1 ${isUnread ? config.text + ' ' + config.darkText : 'text-gray-700 dark:text-gray-300'}`}>
                    {(notification.message.metadata?.commentText as string) || "No comment text available"}
                  </p>
                </div>
              )}

              {notification.message.metadata && Object.keys(notification.message.metadata).length > 0 && (
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="text-sm font-medium mb-2 dark:text-gray-200">Details:</h4>
                  <pre className="text-xs text-gray-600 dark:text-gray-300 whitespace-pre-wrap">
                    {JSON.stringify(notification.message.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-400">
                <div>
                  <span className="font-medium">Type:</span>
                  <span className="ml-2 capitalize">{notification.type.replace('-', ' ')}</span>
                </div>
                <div>
                  <span className="font-medium">Created:</span>
                  <span className="ml-2">{format(new Date(notification.createdAt), 'PPpp')}</span>
                </div>
                {currentPractitioner?.identifier && !isUnread && (
                  <div>
                    <span className="font-medium">Viewed:</span>
                    <span className="ml-2">{format(new Date(notification.updatedAt || notification.createdAt), 'PPpp')}</span>
                  </div>
                )}
                {notification.message.senderName && (
                  <div>
                    <span className="font-medium">Sender:</span>
                    <span className="ml-2">{notification.message.senderName}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-700/50 px-6 py-4 flex justify-between items-center">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {notification.notificationId}
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => navigate(`/dashboard/noti_centre/${notification.notificationId}/forward`)}
                className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
              >
                Forward
              </button>
              <button
                onClick={handleActionClick}
                disabled={isMarkingViewed}
                className={`px-4 py-2 text-white rounded-lg hover:opacity-90 transition-opacity ${
                  notification.type === 'message' || notification.type === 'direct-message'
                    ? 'bg-blue-600 dark:bg-blue-700'
                    : notification.type === 'calendar'
                    ? 'bg-indigo-600 dark:bg-indigo-700'
                    : notification.type === 'order'
                    ? 'bg-orange-600 dark:bg-orange-700'
                    : 'bg-teal-600 dark:bg-teal-700'
                } ${isMarkingViewed ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isMarkingViewed ? 'Processing...' : getActionButtonText()}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default NotificationDetail;