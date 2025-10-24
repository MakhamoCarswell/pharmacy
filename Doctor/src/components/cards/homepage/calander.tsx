import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, List, ListItem, ListItemText, Divider,
  Box, Tabs, Tab, Chip, ListItemButton,
  IconButton, Tooltip, useMediaQuery, useTheme
} from '@mui/material';
import { 
  Add as AddIcon, 
  Delete as DeleteIcon, 
  CalendarToday,
  ChevronLeft,
  ChevronRight,
  Today,
  Note,
  LocalShipping,
  Event,
  Error as ErrorIcon,
  CheckCircle,
  Pending,
  Menu,
} from '@mui/icons-material';
import type { DashboardContext, Notification } from '../../../types/Pharmacy';
import { motion, AnimatePresence } from 'framer-motion';
import { styled } from '@mui/system';

// Custom styled components


const GradientButton = styled(Button)(({ theme }) => ({
  background: 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)',
  border: 0,
  borderRadius: '12px',
  color: 'white',
  padding: '8px 24px',
  boxShadow: '0 3px 5px 2px rgba(33, 203, 243, .3)',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 5px 8px 2px rgba(33, 203, 243, .4)'
  },
  [theme.breakpoints.down('sm')]: {
    padding: '6px 16px',
    fontSize: '0.875rem'
  }
}));

const CalendarDay = styled(motion.td)(({ theme }) => ({
  cursor: 'pointer',
  textAlign: 'center',
  padding: theme.spacing(1),
  borderRadius: '8px',
  transition: 'all 0.2s ease',
  '&:hover': {
    backgroundColor: 'rgba(33, 150, 243, 0.1)'
  },
  [theme.breakpoints.down('sm')]: {
    padding: '4px 2px',
    fontSize: '0.75rem'
  }
}));

const Home = () => {
  const { practitioner } = useOutletContext<DashboardContext>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedOrder, setSelectedOrder] = useState<Notification | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogMode, setDialogMode] = useState<'view' | 'add'>('view');
  const [diaryNotes, setDiaryNotes] = useState('');
  const [diaryTopic, setDiaryTopic] = useState('');
  const [eventsForDate, setEventsForDate] = useState<Notification[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [, setUnreadCount] = useState(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  // Fetch data on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
        const response = await fetch(`${serverUrl}/api/notification`);
        
        if (!response.ok) throw new globalThis.Error('Failed to fetch notifications');
        
        const notificationsData = await response.json();
        
        // Filter notifications for this practitioner
        const filteredNotifications: Notification[] = notificationsData.filter((notif: Notification) => 
          (notif.type === 'order' || notif.type === 'diary') && 
          notif.sendTo.special && Object.values(notif.sendTo.special).includes(practitioner.identifier)
        );
        
        setNotifications(filteredNotifications);
        setUnreadCount(filteredNotifications.filter(n => !n.read).length);
        setError(null);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err instanceof globalThis.Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [practitioner.identifier]);

  // Calendar functions
  const navigateMonth = (direction: number) => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate);
      newDate.setMonth(newDate.getMonth() + direction);
      return newDate;
    });
  };

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const renderCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDayOfMonth = getFirstDayOfMonth(year, month);
    const today = new Date();
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;

    // Get previous month's days to display
    const prevMonthDays = getDaysInMonth(year, month - 1);
    const daysFromPrevMonth = firstDayOfMonth;

    // Calculate total cells needed (always show 6 weeks for consistent height)
    const totalCells = Math.ceil((daysInMonth + firstDayOfMonth) / 7) * 7;
    const daysFromNextMonth = totalCells - (daysInMonth + firstDayOfMonth);

    const calendarDays = [];

    // Previous month's days
    for (let i = daysFromPrevMonth - 1; i >= 0; i--) {
      const day = prevMonthDays - i;
      calendarDays.push({
        day,
        isCurrentMonth: false,
        isToday: false,
        date: new Date(year, month - 1, day)
      });
    }

    // Current month's days
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      calendarDays.push({
        day,
        isCurrentMonth: true,
        isToday: isCurrentMonth && day === today.getDate(),
        date
      });
    }

    // Next month's days
    for (let day = 1; day <= daysFromNextMonth; day++) {
      calendarDays.push({
        day,
        isCurrentMonth: false,
        isToday: false,
        date: new Date(year, month + 1, day)
      });
    }

    // Group days by weeks
    const weeks = [];
    for (let i = 0; i < calendarDays.length; i += 7) {
      weeks.push(calendarDays.slice(i, i + 7));
    }

    return weeks;
  };

  const getOrdersForDate = (date: Date) => {
    return notifications.filter(notif => {
      if (notif.type !== 'order') return false;
      
      const orderDate = new Date(notif.origin.timeStamp);
      return (
        orderDate.getDate() === date.getDate() &&
        orderDate.getMonth() === date.getMonth() &&
        orderDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const getDiariesForDate = (date: Date) => {
    return notifications.filter(notif => {
      if (notif.type !== 'diary' || !notif.calendar) return false;
      
      const diaryDate = new Date(notif.calendar.setArlemDate);
      return (
        diaryDate.getDate() === date.getDate() &&
        diaryDate.getMonth() === date.getMonth() &&
        diaryDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const getUpcomingOrders = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return notifications.filter(notif => {
      if (!notif.order) return false;
      
      const dateStr = notif.order.expectedDate.split(', ').slice(1).join(', ');
      const expectedDate = new Date(dateStr);
      return expectedDate >= today;
    });
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    const orders = getOrdersForDate(date);
    const diaries = getDiariesForDate(date);
    const upcoming = getUpcomingOrdersForDate(date);
    const allEvents = [...orders, ...diaries, ...upcoming];
    setEventsForDate(allEvents);
    
    if (allEvents.length > 0) {
      setSelectedOrder(allEvents[0]);
      setDialogMode('view');
      setOpenDialog(true);
    } else {
      setDialogMode('add');
      setOpenDialog(true);
    }
  };

  const getUpcomingOrdersForDate = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return notifications.filter(notif => {
      if (!notif.order) return false;
      
      const dateStr = notif.order.expectedDate.split(', ').slice(1).join(', ');
      const expectedDate = new Date(dateStr);
      return (
        expectedDate.getDate() === date.getDate() &&
        expectedDate.getMonth() === date.getMonth() &&
        expectedDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const handleAddDiary = async () => {
    if (!selectedDate) {
      setError('No date selected for diary entry');
      return;
    }
    
    try {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      const newDiary = {
        type: "diary",
        sendTo: {
          all: false,
          special: {
            userUID1: practitioner.identifier
          }
        },
        origin: {
          originName: "self notes",
          priority: "normal",
          timeStamp: selectedDate.toISOString()
        },
        calendar: {
          calendarPriority: "normal",
          updatedAt: new Date().toISOString(),
          topic: diaryTopic,
          notes: diaryNotes,
          setArlemDate: selectedDate.toISOString(),
          wasNotified: true
        },
        message: {
          senderUID: practitioner.identifier,
          text: "Diary entry added"
        },
        createdAt: new Date().toISOString()
      };

      const response = await fetch(`${serverUrl}/api/notification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newDiary)
      });

      if (!response.ok) {
        throw new globalThis.Error(`Server returned status ${response.status}`);
      }

      const addedDiary = await response.json();
      setNotifications(prev => [...prev, addedDiary]);
      setEventsForDate(prev => [...prev, addedDiary]);
      setSelectedOrder(addedDiary);
      setDialogMode('view');
      setDiaryNotes('');
      setDiaryTopic('');
    } catch (err) {
      console.error('Error adding diary:', err);
      setError(err instanceof globalThis.Error ? err.message : 'Failed to add diary');
    }
  };

  const handleDeleteEvent = async (notificationId: string) => {
    try {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      
      const response = await fetch(`${serverUrl}/api/notification/${notificationId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sendTo: {
            all: false,
            special: "null"
          }
        })
      });

      if (!response.ok) {
        throw new globalThis.Error(`Server returned status ${response.status}`);
      }

      setNotifications(prev => prev.filter(notif => notif.notificationId !== notificationId));
      setEventsForDate(prev => prev.filter(notif => notif.notificationId !== notificationId));
      
      if (selectedOrder?.notificationId === notificationId) {
        if (eventsForDate.length > 1) {
          setSelectedOrder(eventsForDate[0]);
        } else {
          setOpenDialog(false);
        }
      }
    } catch (err) {
      console.error('Error deleting event:', err);
      setError(err instanceof globalThis.Error ? err.message : 'Failed to delete event');
    }
  };

  const upcomingOrders = getUpcomingOrders();
  const orderCount = notifications.filter(n => n.type === 'order').length;
  const diaryCount = notifications.filter(n => n.type === 'diary').length;

  if (loading) {
    return (
      <div className="w-full h-full p-4 sm:p-6">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-6">
            {/* Glass Card Skeleton */}
            <div 
              className="h-48 sm:h-64 rounded-2xl bg-gray-200/50 dark:bg-gray-700/50 
                        backdrop-blur-md border border-gray-300/30 dark:border-gray-600/30"
            >
              <div className="flex flex-col h-full p-4 sm:p-6 items-center justify-center">
                <div className="h-6 w-1/3 bg-gray-300 dark:bg-gray-600 rounded mb-4"></div>
                <div className="h-16 w-1/4 bg-gray-300 dark:bg-gray-600 rounded my-4"></div>
                <div className="h-10 w-1/5 bg-gray-300 dark:bg-gray-600 rounded-full mt-4"></div>
              </div>
            </div>
            
            {/* Summary Stats Skeleton */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              {[...Array(3)].map((_, i) => (
                <div 
                  key={i} 
                  className="h-24 sm:h-32 rounded-xl bg-gray-200/50 dark:bg-gray-700/50 
                            backdrop-blur-md border border-gray-300/30 dark:border-gray-600/30"
                ></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-6 bg-red-50 dark:bg-red-900/30 rounded-xl border-l-4 border-red-500 text-red-700 dark:text-red-200 shadow-md"
    >
      <div className="flex items-center">
        <ErrorIcon className="mr-2 text-red-500" fontSize="large" />
        <div>
          <p className="font-bold text-lg">Error</p>
          <p>{error}</p>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <Button 
          variant="contained" 
          color="error"
          size="small"
          onClick={() => setError(null)}
          sx={{ borderRadius: '12px' }}
        >
          Dismiss
        </Button>
      </div>
    </motion.div>
  );

  return (
    <main className="flex-1 h-fit  dark:from-gray-900 dark:to-gray-800">
      {/* Dashboard Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-2">
        <div 
   
        >
          <div className="flex rounded-2xl shadow-lg p-4 items-center h-fit justify-between bg-gradient-to-r from-blue-50 to-blue-100/70">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Orders</p>
              <p className="text-lg font-bold text-gray-800 dark:text-white">{orderCount}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">+12% from last month</p>
            </div>
            <div className="p-2 rounded-full bg-blue-100/50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-300">
              <LocalShipping fontSize={isMobile ? "small" : "medium"} />
            </div>
          </div>
        </div>

        <div 

        >
          <div className="flex rounded-2xl shadow-lg p-4 items-center h-fit justify-between bg-gradient-to-r from-blue-50 to-blue-100/70">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Diary Entries</p>
              <p className="text-lg font-bold text-gray-800 dark:text-white">{diaryCount}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">+5% from last month</p>
            </div>
            <div className="p-2 rounded-full bg-yellow-100/50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-300">
              <Note fontSize={isMobile ? "small" : "medium"} />
            </div>
          </div>
        </div>

        <div 
         
        >
          <div className="flex rounded-2xl shadow-lg p-4 items-center h-fit justify-between bg-gradient-to-r from-blue-50 to-blue-100/70">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Upcoming</p>
              <p className="text-lg font-bold text-gray-800 dark:text-white">{upcomingOrders.length}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">3 high priority</p>
            </div>
            <div className="p-2 rounded-full bg-green-100/50 dark:bg-green-900/20 text-green-600 dark:text-green-300">
              <Event fontSize={isMobile ? "small" : "medium"} />
            </div>
          </div>
        </div>
      </div>
      

      {/* Calendar Section */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-gradient-to-r from-green-50/40 shadow-sm to-blue-50/70 dark:bg-gray-800 rounded-xl overflow-hidden"
      >
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <CalendarToday className="text-blue-500 mr-3" fontSize={isMobile ? "medium" : "large"} />
            <h2 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-white">
              {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </h2>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-3">
            <IconButton 
              onClick={() => navigateMonth(-1)} 
              size={isMobile ? "small" : "medium"}
              sx={{ 
                background: 'rgba(33, 150, 243, 0.1)',
                '&:hover': { background: 'rgba(33, 150, 243, 0.2)' }
              }}
            >
              <ChevronLeft className="text-gray-600 dark:text-gray-300" />
            </IconButton>
            <Button 
              variant="outlined" 
              size={isMobile ? "small" : "medium"} 
              onClick={() => setCurrentDate(new Date())}
              startIcon={<Today fontSize={isMobile ? "small" : "medium"} />}
              sx={{ borderRadius: '12px', textTransform: 'none' }}
            >
              {isMobile ? 'Today' : 'Today'}
            </Button>
            <IconButton 
              onClick={() => navigateMonth(1)} 
              size={isMobile ? "small" : "medium"}
              sx={{ 
                background: 'rgba(33, 150, 243, 0.1)',
                '&:hover': { background: 'rgba(33, 150, 243, 0.2)' }
              }}
            >
              <ChevronRight className="text-gray-600 dark:text-gray-300" />
            </IconButton>
          </div>
        </div>

        <div className="p-2 sm:p-4">
          <table className="w-full">
            <thead>
              <tr className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <th key={day} className="py-2 sm:py-3 font-medium">{isMobile ? day[0] : day}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {renderCalendar().map((week, weekIndex) => (
                <tr key={weekIndex}>
                  {week.map((day, dayIndex) => {
                    const ordersOnDay = getOrdersForDate(day.date);
                    const diariesOnDay = getDiariesForDate(day.date);
                    const upcomingOnDay = getUpcomingOrdersForDate(day.date);
                    const hasEvents = ordersOnDay.length > 0 || diariesOnDay.length > 0 || upcomingOnDay.length > 0;
                    
                    return (
                      <CalendarDay 
                        key={dayIndex}
                        onClick={() => handleDateClick(day.date)}
                        className={`${
                          day.isCurrentMonth 
                            ? 'text-gray-800 dark:text-gray-200' 
                            : 'text-gray-400 dark:text-gray-500'
                        } ${
                          day.isToday 
                            ? 'bg-blue-50 dark:bg-blue-900/30 font-bold border-2 border-blue-500' 
                            : ''
                        }`}
                        whileHover={{ scale: hasEvents ? 1.05 : 1 }}
                      >
                        <div className="flex flex-col items-center">
                          <span className={`text-xs sm:text-sm ${
                            day.isToday ? 'text-blue-600 dark:text-blue-300 font-bold' : ''
                          }`}>
                            {day.day}
                          </span>
                          <div className="flex mt-0.5 sm:mt-1 space-x-0.5 sm:space-x-1">
                            {ordersOnDay.length > 0 && (
                              <motion.div 
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-blue-500"
                              />
                            )}
                            {diariesOnDay.length > 0 && (
                              <motion.div 
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-yellow-500"
                              />
                            )}
                            {upcomingOnDay.length > 0 && (
                              <motion.div 
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-green-500"
                              />
                            )}
                          </div>
                        </div>
                      </CalendarDay>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Event Dialog */}
      <Dialog 
        open={openDialog} 
        onClose={() => setOpenDialog(false)} 
        maxWidth="lg" 
        fullWidth
        fullScreen={isMobile}
        PaperProps={{
          sx: {
            borderRadius: isMobile ? 0 : '16px',
            overflow: 'hidden',
            background: 'linear-gradient(to bottom right, #f8fafc, #f1f5f9)',
            minHeight: isMobile ? '100vh' : '600px'
          }
        }}
      >
        {dialogMode === 'add' ? (
          <>
            <DialogTitle className="bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 sm:py-4">
              <div className="flex items-center">
                <Note className="mr-2" />
                <span>Add Diary Entry for {selectedDate?.toLocaleDateString()}</span>
              </div>
            </DialogTitle>
            <DialogContent className="py-4 px-4 sm:py-6 sm:px-8">
              <Box sx={{ mt: 2 }}>
                <TextField
                  fullWidth
                  label="Topic"
                  variant="outlined"
                  value={diaryTopic}
                  onChange={(e) => setDiaryTopic(e.target.value)}
                  margin="normal"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                      background: 'rgba(255, 255, 255, 0.8)'
                    }
                  }}
                />
                <TextField
                  fullWidth
                  multiline
                  rows={isMobile ? 4 : 6}
                  label="Notes"
                  variant="outlined"
                  value={diaryNotes}
                  onChange={(e) => setDiaryNotes(e.target.value)}
                  margin="normal"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                      background: 'rgba(255, 255, 255, 0.8)'
                    }
                  }}
                />
              </Box>
            </DialogContent>
            <DialogActions className="px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-200 bg-gray-50">
              <Button 
                onClick={() => {
                  setDialogMode('view');
                  if (eventsForDate.length > 0) {
                    setSelectedOrder(eventsForDate[0]);
                  } else {
                    setOpenDialog(false);
                  }
                }}
                variant="outlined"
                sx={{ borderRadius: '12px', textTransform: 'none' }}
              >
                Cancel
              </Button>
              <GradientButton 
                onClick={handleAddDiary} 
                startIcon={<AddIcon />}
              >
                Add Entry
              </GradientButton>
            </DialogActions>
          </>
        ) : (
          <div className="flex flex-col sm:flex-row h-full">
            {/* Mobile Sidebar Toggle */}
            {isMobile && (
              <div className="p-2 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-white dark:bg-gray-800">
                <h3 className="font-medium text-gray-900 dark:text-white text-lg">
                  {selectedOrder?.type === 'diary' ? 'Diary Entry' : 'Order Details'}
                </h3>
                <IconButton onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}>
                  <Menu />
                </IconButton>
              </div>
            )}

            {/* Event List - Conditionally rendered based on mobile state */}
            {(isMobile ? mobileSidebarOpen : true) && (
              <div className={`${isMobile ? 'w-full' : 'w-full sm:w-1/3'} border-r border-gray-200 dark:border-gray-700 flex flex-col bg-white dark:bg-gray-800`}>
                <div className="p-4 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                  <h3 className="font-medium text-gray-900 dark:text-white text-lg">
                    Events for {selectedDate?.toLocaleDateString()}
                  </h3>
                </div>
                
                <Tabs 
                  value={tabValue} 
                  onChange={(_, newValue) => setTabValue(newValue)}
                  variant={isMobile ? "scrollable" : "fullWidth"}
                  scrollButtons="auto"
                  className="border-b border-gray-200 dark:border-gray-600"
                  sx={{
                    '& .MuiTab-root': {
                      textTransform: 'none',
                      minHeight: '48px',
                      minWidth: isMobile ? 'auto' : undefined
                    }
                  }}
                >
                  <Tab label={isMobile ? "All" : "All"} icon={<Event />} iconPosition="start" />
                  <Tab label={isMobile ? "Orders" : "Orders"} icon={<LocalShipping />} iconPosition="start" />
                  <Tab label={isMobile ? "Diaries" : "Diaries"} icon={<Note />} iconPosition="start" />
                  <Tab label={isMobile ? "Upcoming" : "Upcoming"} icon={<CheckCircle />} iconPosition="start" />
                </Tabs>
                
                <div className="flex-1 overflow-y-auto">
                  {(() => {
                    let filteredEvents = eventsForDate;
                    if (tabValue === 1) filteredEvents = filteredEvents.filter(e => e.type === 'order');
                    if (tabValue === 2) filteredEvents = filteredEvents.filter(e => e.type === 'diary');
                    if (tabValue === 3) filteredEvents = filteredEvents.filter(e => e.order && new Date(e.order.expectedDate) > new Date());

                    if (filteredEvents.length === 0) {
                      return (
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="p-4 text-center text-gray-500 dark:text-gray-400"
                        >
                          <Pending className="text-gray-400 mb-2" fontSize="large" />
                          <p>No events found</p>
                        </motion.div>
                      );
                    }

                    return (
                      <List disablePadding>
                        <AnimatePresence>
                          {filteredEvents.map((event) => (
                            <motion.div
                              key={event.notificationId}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: -10 }}
                              transition={{ duration: 0.2 }}
                            >
                              <ListItem disablePadding>
                                <ListItemButton 
                                  selected={selectedOrder?.notificationId === event.notificationId}
                                  onClick={() => {
                                    setSelectedOrder(event);
                                    if (isMobile) setMobileSidebarOpen(false);
                                  }}
                                  className="group"
                                  sx={{
                                    '&.Mui-selected': {
                                      backgroundColor: 'rgba(33, 150, 243, 0.1)'
                                    },
                                    '&.Mui-selected:hover': {
                                      backgroundColor: 'rgba(33, 150, 243, 0.15)'
                                    }
                                  }}
                                >
                                  <div className="flex items-center w-full">
                                    {event.type === 'diary' ? (
                                      <div className="flex-shrink-0 h-3 w-3 rounded-full bg-yellow-500 mr-3"></div>
                                    ) : event.type === 'order' ? (
                                      <div className="flex-shrink-0 h-3 w-3 rounded-full bg-blue-500 mr-3"></div>
                                    ) : (
                                      <div className="flex-shrink-0 h-3 w-3 rounded-full bg-green-500 mr-3"></div>
                                    )}
                                    
                                    <ListItemText
                                      primary={
                                        <div className="flex justify-between items-center">
                                          <span className="group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                            {event.type === 'diary' ? event.calendar?.topic : 
                                             event.order ? `Order - ${event.order.supplier}` : 'Event'}
                                          </span>
                                          {event.order?.orderPriority === 'high' && (
                                            <Chip 
                                              label="High" 
                                              size="small" 
                                              color="error" 
                                              sx={{ borderRadius: '6px' }}
                                            />
                                          )}
                                        </div>
                                      }
                                      secondary={
                                        <div className="flex justify-between">
                                          <span className="text-xs">
                                            {new Date(
                                              event.type === 'diary' ? event.calendar?.setArlemDate || '' : 
                                              event.order?.expectedDate || event.origin.timeStamp
                                            ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                          </span>
                                          <span>
                                            {event.type === 'order' && event.order?.status && (
                                              <span className={`text-xs px-2 py-0.5 rounded-full ${
                                                event.order.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200' :
                                                event.order.status === 'pending' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200' :
                                                'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                              }`}>
                                                {event.order.status}
                                              </span>
                                            )}
                                          </span>
                                        </div>
                                      }
                                      sx={{
                                        '& .MuiListItemText-primary': {
                                          fontSize: '0.875rem'
                                        },
                                        '& .MuiListItemText-secondary': {
                                          fontSize: '0.75rem'
                                        }
                                      }}
                                    />
                                  </div>
                                </ListItemButton>
                              </ListItem>
                              <Divider />
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </List>
                    );
                  })()}
                </div>
                
                <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                  <Button 
                    fullWidth 
                    variant="contained" 
                    color="primary"
                    onClick={() => setDialogMode('add')}
                    startIcon={<AddIcon />}
                    sx={{ borderRadius: '12px', textTransform: 'none' }}
                  >
                    Add Diary
                  </Button>
                </div>
              </div>
            )}

            {/* Event Details - Conditionally rendered based on mobile state */}
            {(isMobile ? !mobileSidebarOpen : true) && (
              <div className={`${isMobile ? 'w-full' : 'w-full sm:w-2/3'} flex flex-col bg-gray-50 dark:bg-gray-800/50`}>
                {selectedOrder ? (
                  <>
                    <div className="p-4 sm:p-6 flex-1 overflow-y-auto">
                      <div className="flex items-center justify-between mb-4 sm:mb-6">
                        <div className="flex items-center">
                          {selectedOrder.type === 'diary' ? (
                            <div className="mr-3 sm:mr-4 flex-shrink-0 flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-300">
                              <Note fontSize={isMobile ? "small" : "medium"} />
                            </div>
                          ) : selectedOrder.type === 'order' ? (
                            <div className="mr-3 sm:mr-4 flex-shrink-0 flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300">
                              <LocalShipping fontSize={isMobile ? "small" : "medium"} />
                            </div>
                          ) : (
                            <div className="mr-3 sm:mr-4 flex-shrink-0 flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-300">
                              <Event fontSize={isMobile ? "small" : "medium"} />
                            </div>
                          )}
                          <h3 className="text-lg sm:text-xl leading-6 font-medium text-gray-900 dark:text-white">
                            {selectedOrder.type === 'diary' ? selectedOrder.calendar?.topic : 
                             selectedOrder.order ? `Order from ${selectedOrder.order.supplier}` : 'Event Details'}
                          </h3>
                        </div>
                        
                        <Tooltip title="Delete Event">
                          <IconButton 
                            onClick={() => handleDeleteEvent(selectedOrder.notificationId)} 
                            color="error"
                            size={isMobile ? "small" : "medium"}
                            sx={{
                              background: 'rgba(239, 68, 68, 0.1)',
                              '&:hover': { background: 'rgba(239, 68, 68, 0.2)' }
                            }}
                          >
                            <DeleteIcon fontSize={isMobile ? "small" : "medium"} />
                          </IconButton>
                        </Tooltip>
                      </div>

                      <div className="space-y-4 sm:space-y-6">
                        {selectedOrder.type === 'diary' ? (
                          <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                              <div className="bg-white dark:bg-gray-700 p-3 sm:p-4 rounded-lg shadow-sm">
                                <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Date</h4>
                                <p className="mt-1 text-sm text-gray-900 dark:text-white">
                                  {selectedOrder.calendar?.setArlemDate && 
                                    new Date(selectedOrder.calendar.setArlemDate).toLocaleDateString(undefined, {
                                      weekday: 'long',
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric'
                                    })}
                                </p>
                              </div>
                              <div className="bg-white dark:bg-gray-700 p-3 sm:p-4 rounded-lg shadow-sm">
                                <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Priority</h4>
                                <p className="mt-1 text-sm text-gray-900 dark:text-white">
                                  {selectedOrder.calendar?.calendarPriority === 'high' ? (
                                    <Chip label="High" color="error" size="small" />
                                  ) : selectedOrder.calendar?.calendarPriority === 'medium' ? (
                                    <Chip label="Medium" color="warning" size="small" />
                                  ) : (
                                    <Chip label="Normal" color="default" size="small" />
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="bg-white dark:bg-gray-700 p-3 sm:p-4 rounded-lg shadow-sm">
                              <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2 sm:mb-3">Notes</h4>
                              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-600 rounded text-sm text-gray-900 dark:text-gray-300 whitespace-pre-line">
                                {selectedOrder.calendar?.notes || 'No notes provided'}
                              </div>
                            </div>
                          </>
                        ) : selectedOrder.order ? (
                          <>
                            <div className="bg-white dark:bg-gray-700 p-4 sm:p-6 rounded-lg shadow-sm">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                                <div>
                                  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Priority</h4>
                                  <p className={`mt-1 text-sm font-medium ${
                                    selectedOrder.order.orderPriority === 'high' ? 'text-red-600 dark:text-red-400' : 
                                    selectedOrder.order.orderPriority === 'medium' ? 'text-yellow-600 dark:text-yellow-400' : 
                                    'text-green-600 dark:text-green-400'
                                  }`}>
                                    {selectedOrder.order.orderPriority === 'high' ? (
                                      <Chip label="High" color="error" size="small" />
                                    ) : selectedOrder.order.orderPriority === 'medium' ? (
                                      <Chip label="Medium" color="warning" size="small" />
                                    ) : (
                                      <Chip label="Low" color="success" size="small" />
                                    )}
                                  </p>
                                </div>
                                <div>
                                  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</h4>
                                  <p className="mt-1 text-sm text-gray-900 dark:text-white">
                                    {selectedOrder.order.status === 'completed' ? (
                                      <Chip label="Completed" color="success" size="small" />
                                    ) : selectedOrder.order.status === 'pending' ? (
                                      <Chip label="Pending" color="warning" size="small" />
                                    ) : (
                                      <Chip label={selectedOrder.order.status} color="default" size="small" />
                                    )}
                                  </p>
                                </div>
                                <div>
                                  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Supplier</h4>
                                  <p className="mt-1 text-sm text-gray-900 dark:text-white">
                                    {selectedOrder.order.supplier}
                                  </p>
                                </div>
                                <div>
                                  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Quantity</h4>
                                  <p className="mt-1 text-sm text-gray-900 dark:text-white">
                                    {selectedOrder.order.quantity}
                                  </p>
                                </div>
                                <div>
                                  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Cost</h4>
                                  <p className="mt-1 text-sm text-gray-900 dark:text-white">
                                    ${parseFloat(selectedOrder.order.cost).toFixed(2)}
                                  </p>
                                </div>
                                <div>
                                  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                    {new Date(selectedOrder.origin.timeStamp).getTime() <= new Date().getTime() 
                                      ? 'Order Date' 
                                      : 'Expected Delivery'}
                                  </h4>
                                  <p className="mt-1 text-sm text-gray-900 dark:text-white">
                                    {new Date(selectedOrder.order.expectedDate).toLocaleDateString(undefined, {
                                      weekday: 'long',
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric'
                                    })}
                                  </p>
                                </div>
                              </div>
                            </div>
                            {selectedOrder.order.notes && (
                              <div className="bg-white dark:bg-gray-700 p-3 sm:p-4 rounded-lg shadow-sm">
                                <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2 sm:mb-3">Additional Notes</h4>
                                <div className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-600 rounded text-sm text-gray-900 dark:text-gray-300 whitespace-pre-line">
                                  {selectedOrder.order.notes}
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="bg-white dark:bg-gray-700 p-4 sm:p-6 rounded-lg shadow-sm">
                            <p className="text-sm text-gray-500 dark:text-gray-400">No details available for this event.</p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-3 sm:p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end bg-white dark:bg-gray-800">
                      <Button 
                        onClick={() => setOpenDialog(false)} 
                        variant="contained"
                        color="primary"
                        size={isMobile ? "small" : "medium"}
                        sx={{ borderRadius: '12px', textTransform: 'none' }}
                      >
                        Close
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center"
                    >
                      <Event className="text-gray-400 mb-4" fontSize="large" />
                      <p className="text-gray-500 dark:text-gray-400">Select an event to view details</p>
                    </motion.div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Dialog>
    </main>
  );
};

export default Home;