/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Typography, Chip, useMediaQuery, useTheme } from '@mui/material';
import { motion } from 'framer-motion';
import { styled } from '@mui/system';
import ErrorIcon from '@mui/icons-material/Error';

// Create motion-enhanced Chip component
const MotionChip = motion(Chip);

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

const StatusChip = styled(MotionChip)(({ theme }) => ({
  fontWeight: 500,
  color: 'white',
  borderRadius: '8px',
  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  margin: theme.spacing(0.5),
  fontSize: '0.75rem',
  [theme.breakpoints.up('sm')]: {
    fontSize: '0.875rem',
    margin: theme.spacing(0, 1),
  }
}));

const COLORS = {
  critical: '#FF5722',    // Red for critical stock
  low: '#FF9800',        // Orange for low stock
  adequate: '#4CAF50'    // Green for adequate stock
};

type StockItem = {
  stockId: string;
  medicationId: string;
  quantity: number;
  status: 'available' | 'unavailable' | 'pending';
  expiryDate: string;
  batchNumber?: string;
};

type Medication = {
  medicationId: string;
  ingredient: string;
  form: string;
  status: string;
};

const Home = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stockData, setStockData] = useState<{name: string; quantity: number; status: string}[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
        
        // Fetch stock data
        const stockResponse = await fetch(`${serverUrl}/api/stock`);
        if (!stockResponse.ok) throw new Error('Failed to fetch stock data');
        const stocks: StockItem[] = await stockResponse.json();

        // Fetch medication details for each unique medication
        const medicationIds = [...new Set(stocks.map(stock => stock.medicationId))];
        const medications: Medication[] = await Promise.all(
          medicationIds.map(async id => {
            const medResponse = await fetch(`${serverUrl}/api/medication/${id}`);
            if (!medResponse.ok) throw new Error(`Failed to fetch medication ${id}`);
            return await medResponse.json();
          })
        );

        // Process data for chart
        const processedData = processStockData(stocks, medications);
        setStockData(processedData);
        
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const processStockData = (stocks: StockItem[], medications: Medication[]) => {
    const medicationMap = new Map<string, {quantity: number, name: string}>();
    
    stocks.forEach(stock => {
      const med = medications.find(m => m.medicationId === stock.medicationId);
      const name = med?.ingredient || `Med-${stock.medicationId.slice(0, 5)}`;
      
      if (medicationMap.has(stock.medicationId)) {
        const existing = medicationMap.get(stock.medicationId)!;
        medicationMap.set(stock.medicationId, {
          ...existing,
          quantity: existing.quantity + stock.quantity
        });
      } else {
        medicationMap.set(stock.medicationId, {
          name,
          quantity: stock.quantity
        });
      }
    });
    
    return Array.from(medicationMap.values())
      .map(item => ({
        ...item,
        status: getStockLevelStatus(item.quantity)
      }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, isMobile ? 5 : 10); // Show fewer items on mobile
  };

  const getStockLevelStatus = (quantity: number) => {
    const criticalThreshold = 10;
    const lowThreshold = 30;
    
    return quantity <= criticalThreshold ? 'critical' : 
           quantity <= lowThreshold ? 'low' : 'adequate';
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
      className="p-4 sm:p-6 bg-red-50 dark:bg-red-900/30 rounded-xl border-l-4 border-red-500 text-red-700 dark:text-red-200 shadow-md mx-4 sm:mx-0"
    >
      <div className="flex items-center">
        <ErrorIcon className="mr-2 text-red-500" fontSize={isMobile ? 'medium' : 'large'} />
        <div>
          <p className="font-bold text-base sm:text-lg">Error</p>
          <p className="text-sm sm:text-base">{error}</p>
        </div>
      </div>
    </motion.div>
  );

  return (
    <main className="h-fit px-2 sm:px-4">
      <GlassCard 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="h-fit"
      >
        <Typography 
          variant={isMobile ? "h6" : "h5"} 
          className="font-bold text-gray-800 dark:text-white mb-4 sm:mb-6"
          sx={{ fontWeight: 600 }}
        >
          Medication Stock Levels
        </Typography>
        
        <motion.div 
          className="flex flex-wrap justify-center gap-1 sm:gap-2 mb-4 sm:mb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <StatusChip 
            label="Adequate" 
            style={{ background: COLORS.adequate }}
            whileHover={{ scale: 1.05 }}
          />
          <StatusChip 
            label="Low" 
            style={{ background: COLORS.low }}
            whileHover={{ scale: 1.05 }}
          />
          <StatusChip 
            label="Critical" 
            style={{ background: COLORS.critical }}
            whileHover={{ scale: 1.05 }}
          />
        </motion.div>
        
        <motion.div 
          className="h-[300px] sm:h-[400px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={stockData}
              margin={{ 
                top: 20, 
                right: isMobile ? 10 : 30, 
                left: isMobile ? 20 : 40, 
                bottom: isMobile ? 40 : 20 
              }}
              layout={isMobile ? 'vertical' : 'horizontal'}
            >
              <CartesianGrid 
                strokeDasharray="3 3" 
                stroke="rgba(0, 0, 0, 0.1)" 
              />
              {isMobile ? (
                <YAxis 
                  dataKey="name" 
                  type="category"
                  width={80}
                  tick={{ 
                    fontSize: 10,
                    fill: 'rgba(0, 0, 0, 0.7)'
                  }}
                />
              ) : (
                <XAxis 
                  dataKey="name" 
                  angle={-45} 
                  textAnchor="end"
                  height={60}
                  tick={{ 
                    fontSize: 12,
                    fill: 'rgba(0, 0, 0, 0.7)'
                  }}
                />
              )}
              {isMobile ? (
                <XAxis 
                  type="number"
                  label={{ 
                    value: 'Quantity', 
                    position: 'insideBottom',
                    offset: -10,
                    fill: 'rgba(0, 0, 0, 0.7)'
                  }}
                  tick={{ fill: 'rgba(0, 0, 0, 0.7)' }}
                />
              ) : (
                <YAxis 
                  label={{ 
                    value: 'Quantity', 
                    angle: -90, 
                    position: 'insideLeft',
                    fill: 'rgba(0, 0, 0, 0.7)'
                  }}
                  tick={{ fill: 'rgba(0, 0, 0, 0.7)' }}
                />
              )}
              <Tooltip 
                contentStyle={{
                  background: 'rgba(255, 255, 255, 0.9)',
                  borderRadius: '12px',
                  border: 'none',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
                  fontSize: isMobile ? '12px' : '14px'
                }}
                formatter={(value) => [`${value} units`, 'Quantity']}
                labelFormatter={(label) => `Medication: ${label}`}
              />
              <Legend 
                wrapperStyle={{
                  paddingTop: '10px'
                }}
              />
              <Bar 
  dataKey="quantity" 
  name="Quantity in Stock"
  radius={[4, 4, 0, 0]}
>
  {stockData.map((entry, index) => (
    <Cell 
      key={`cell-${index}`} 
      fill={COLORS[entry.status as keyof typeof COLORS]} 
    />
  ))}
</Bar>

            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </GlassCard>
    </main>
  );
};

export default Home;