import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Typography, Box, MenuItem, FormControl, InputLabel,
  useMediaQuery, useTheme
} from '@mui/material';
import {
  Line, XAxis, YAxis, CartesianGrid, Tooltip, 
  Legend, ResponsiveContainer, AreaChart, Area, ReferenceLine
} from 'recharts';
import { format, subDays, startOfMonth, addMonths } from 'date-fns';
import { motion } from 'framer-motion';
import { styled } from '@mui/system';
import ErrorIcon from '@mui/icons-material/Error';
import Select, { type SelectChangeEvent } from '@mui/material/Select';

// Custom styled components
const GlassCard = styled(motion.div)(({ theme }) => ({
  background: 'rgba(255, 255, 255, 0.1)',
  backdropFilter: 'blur(10px)',
  borderRadius: '16px',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  boxShadow: '0 4px 30px rgba(0, 0, 0, 0.1)',
  padding: theme.spacing(2),
  [theme.breakpoints.up('sm')]: {
    padding: theme.spacing(3),
  },
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-5px)',
    boxShadow: '0 8px 40px rgba(0, 0, 0, 0.15)'
  }
}));

const GradientSelect = styled(Select)(({ theme }) => ({
  '& .MuiOutlinedInput-notchedOutline': {
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  '&:hover .MuiOutlinedInput-notchedOutline': {
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: 'rgba(33, 150, 243, 0.8)',
    borderWidth: '1px',
  },
  borderRadius: '12px',
  background: 'rgba(255, 255, 255, 0.8)',
  [theme.breakpoints.down('sm')]: {
    minWidth: '120px !important',
  }
}));

// Define types for your chart data
type ChartDataPoint = {
  date: string;
  fullDate: Date;
  count: number;
  movingAvg?: number;
};

type DashboardContext = {
  practitioner: {
    identifier: string;
    practitionerId: string;
    [key: string]: unknown;
  };
};

type MedicationRequest = {
  requestId: string;
  identifier: string;
  status: string;
  intent: string;
  patientId: string;
  authoredOn: string;
  requesterId: string;
  dosageInstruction: string;
  dispenseRequestQuantity: number;
  isActive: number;
  createdBy: string;
  createdDate: string;
  updatedBy: string | null;
  updatedDate: string | null;
  deletedBy: string | null;
  deletedDate: string | null;
};

// Custom implementation of date range functions
const eachDayOfInterval = ({ start, end }: { start: Date; end: Date }) => {
  const days = [];
  const current = new Date(start);
  
  while (current <= end) {
    days.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  
  return days;
};

const eachMonthOfInterval = ({ start, end }: { start: Date; end: Date }) => {
  const months = [];
  let current = startOfMonth(start);
  
  while (current <= end) {
    months.push(current);
    current = addMonths(current, 1);
  }
  
  return months;
};

const Home = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { practitioner } = useOutletContext<DashboardContext>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requests, setRequests] = useState<MedicationRequest[]>([]);

  const [timeFrame, setTimeFrame] = useState<'7days' | '30days' | '12months'>('7days');
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [average, setAverage] = useState<number>(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
        const response = await fetch(`${serverUrl}/api/med-req/r/${practitioner.practitionerId}`);
        
        if (!response.ok) throw new Error('Failed to fetch medication requests');
        
        const data = await response.json();
        setRequests(data);
        processChartData(data);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [practitioner.practitionerId]);

  const processChartData = (requests: MedicationRequest[]) => {
    const now = new Date();
    let dateRange: Date[];
    let formatString: string;
    let groupByFn: (date: Date) => string;

    switch (timeFrame) {
      case '7days':
        dateRange = eachDayOfInterval({
          start: subDays(now, 6),
          end: now
        });
        formatString = isMobile ? 'dd' : 'EEE'; // Short day format for mobile
        groupByFn = (date) => format(date, 'yyyy-MM-dd');
        break;
      case '30days':
        dateRange = eachDayOfInterval({
          start: subDays(now, 29),
          end: now
        });
        formatString = isMobile ? 'd MMM' : 'MMM dd'; // Compact format for mobile
        groupByFn = (date) => format(date, 'yyyy-MM-dd');
        break;
      case '12months':
        dateRange = eachMonthOfInterval({
          start: subDays(now, 365),
          end: now
        });
        formatString = isMobile ? 'MMM' : 'MMM yyyy'; // Just month for mobile
        groupByFn = (date) => format(date, 'yyyy-MM');
        break;
      default:
        dateRange = [];
        formatString = '';
        groupByFn = () => '';
    }

    // Group requests by time period
    const groupedData = requests.reduce((acc: Record<string, number>, request) => {
      const requestDate = new Date(request.authoredOn);
      const key = groupByFn(requestDate);
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    // Create chart data with all time periods filled
    const data = dateRange.map(date => {
      const key = groupByFn(date);
      return {
        date: format(date, formatString),
        fullDate: date,
        count: groupedData[key] || 0
      };
    });

    // Calculate 7-day moving average for 30-day view
    if (timeFrame === '30days') {
      const withMovingAvg = data.map((point, i, arr) => {
        const start = Math.max(0, i - 6);
        const subset = arr.slice(start, i + 1);
        const avg = subset.reduce((sum, p) => sum + p.count, 0) / subset.length;
        return { ...point, movingAvg: avg };
      });
      setChartData(withMovingAvg);
    } else {
      setChartData(data);
    }

    // Calculate overall average
    const total = data.reduce((sum, point) => sum + point.count, 0);
    setAverage(total / data.length);
  };

  useEffect(() => {
    if (requests.length > 0) {
      processChartData(requests);
    }
  }, [timeFrame, requests, isMobile]);

  const handleTimeFrameChange = (event: SelectChangeEvent<'7days' | '30days' | '12months'>) => {
    setTimeFrame(event.target.value as '7days' | '30days' | '12months');
  };

  if (loading) {
    return (
      <div className="w-full h-full p-4 sm:p-6">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-4 sm:space-y-6">
            {/* Glass Card Skeleton */}
            <div 
              className="h-48 sm:h-64 rounded-2xl bg-gray-200/50 dark:bg-gray-700/50 
                        backdrop-blur-md border border-gray-300/30 dark:border-gray-600/30"
            >
              <div className="flex flex-col h-full p-4 sm:p-6 items-center justify-center">
                <div className="h-5 sm:h-6 w-1/2 sm:w-1/3 bg-gray-300 dark:bg-gray-600 rounded mb-3 sm:mb-4"></div>
                <div className="h-12 sm:h-16 w-1/2 sm:w-1/4 bg-gray-300 dark:bg-gray-600 rounded my-3 sm:my-4"></div>
                <div className="h-8 sm:h-10 w-1/3 sm:w-1/5 bg-gray-300 dark:bg-gray-600 rounded-full mt-3 sm:mt-4"></div>
              </div>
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
      className={`p-4 sm:p-6 bg-red-50 dark:bg-red-900/30 rounded-xl border-l-4 border-red-500 text-red-700 dark:text-red-200 shadow-md ${isMobile ? 'mx-2' : ''}`}
    >
      <div className="flex items-center">
        <ErrorIcon className="mr-2 text-red-500" fontSize={isMobile ? 'medium' : 'large'} />
        <div>
          <p className="font-bold text-sm sm:text-lg">Error</p>
          <p className="text-xs sm:text-base">{error}</p>
        </div>
      </div>
    </motion.div>
  );

  return (
    <main className={`w-full shadow-sm h-fit bg-gradient-to-r from-green-50/40 to-blue-50/70 dark:bg-gray-800 rounded-xl overflow-hidden ${isMobile ? '' : ''}`}>
      <GlassCard 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="h-full"
      >
        <Box display="flex" flexDirection={isMobile ? 'column' : 'row'} justifyContent="space-between" alignItems={isMobile ? 'flex-start' : 'center'} mb={3} gap={isMobile ? 2 : 0}>
          <Typography 
            variant={isMobile ? "h6" : "h5"} 
            className="font-bold text-gray-800 dark:text-white"
            
          >
            Prescription Activity
          </Typography>
          
          <motion.div whileHover={{ scale: isMobile ? 1 : 1.02 }}>
            <FormControl variant="outlined" size="small" sx={{ minWidth: isMobile ? 120 : 180 }}>
              <InputLabel>Time Frame</InputLabel>
              <GradientSelect
                value={timeFrame}
                //@ts-ignore
                onChange={handleTimeFrameChange}
                label="Time Frame"
              >
                <MenuItem value="7days">Last 7 Days</MenuItem>
                <MenuItem value="30days">Last 30 Days</MenuItem>
                <MenuItem value="12months">Last 12 Months</MenuItem>
              </GradientSelect>
            </FormControl>
          </motion.div>
        </Box>
        
        <div className="h-[250px] sm:h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart 
              data={chartData} 
              margin={{ 
                top: 10, 
                right: isMobile ? 5 : 30, 
                left: isMobile ? -10 : 0, 
                bottom: isMobile ? 0 : 0 
              }}
            >
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#8884d8" stopOpacity={0.2}/>
                </linearGradient>
              </defs>
              <CartesianGrid 
                strokeDasharray="3 3" 
                vertical={false} 
                stroke="rgba(0, 0, 0, 0.1)"
              />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: isMobile ? 10 : 12 }}
                tickMargin={isMobile ? 5 : 10}
                stroke="rgba(0, 0, 0, 0.6)"
                interval={isMobile ? 'preserveStartEnd' : 0}
              />
              <YAxis 
                tick={{ fontSize: isMobile ? 10 : 12 }}
                tickMargin={isMobile ? 5 : 10}
                stroke="rgba(0, 0, 0, 0.6)"
                label={!isMobile ? {
                  value: 'Prescriptions', 
                  angle: -90, 
                  position: 'insideLeft',
                  fontSize: 14,
                  fill: 'rgba(0, 0, 0, 0.7)'
                } : undefined}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  backdropFilter: 'blur(4px)',
                  borderRadius: '12px',
                  border: '1px solid rgba(0, 0, 0, 0.1)',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
                  padding: '8px 12px',
                  fontSize: isMobile ? '12px' : '14px'
                }}
                formatter={(value: number) => [value, 'Prescriptions']}
                labelFormatter={(label) => {
                  const dataPoint = chartData.find(d => d.date === label);
                  return dataPoint ? format(dataPoint.fullDate, 'PPPP') : label;
                }}
              />
              <Legend 
                wrapperStyle={{
                  paddingTop: '10px'
                }}
              />
              <ReferenceLine 
                y={average} 
                label={{
                  value: `Avg ${average.toFixed(1)}`, 
                  position: 'right',
                  fill: '#ff7300',
                  fontSize: isMobile ? 10 : 12
                }} 
                stroke="#ff7300" 
                strokeDasharray="3 3" 
                strokeOpacity={0.7}
                //@ts-ignore
                isFront={true}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#8884d8"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorCount)"
                name="Daily Prescriptions"
                activeDot={{ 
                  r: isMobile ? 4 : 6,
                  stroke: '#8884d8',
                  strokeWidth: 2,
                  fill: '#fff'
                }}
              />
              {timeFrame === '30days' && (
                <Line
                  type="monotone"
                  dataKey="movingAvg"
                  stroke="#ff7300"
                  strokeWidth={2}
                  dot={false}
                  name="7-Day Average"
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>
    </main>
  );
};

export default Home;