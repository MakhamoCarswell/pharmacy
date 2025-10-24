import { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Typography,  
  Chip,
} from '@mui/material';
import { subDays } from 'date-fns';
import { motion } from 'framer-motion';
import { styled } from '@mui/system';
import ErrorIcon from '@mui/icons-material/Error';

// Create a motion-enhanced Chip component
const MotionChip = motion(Chip);

// Custom styled components to match your UI
const GlassCard = styled(motion.div)(({ theme }) => ({
  background: 'rgba(255, 255, 255, 0.1)',
  backdropFilter: 'blur(10px)',
  borderRadius: '16px',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  boxShadow: '0 4px 30px rgba(0, 0, 0, 0.1)',
  padding: theme.spacing(3),
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-5px)',
    boxShadow: '0 8px 40px rgba(0, 0, 0, 0.15)'
  }
}));

const OutOfStockChip = styled(MotionChip)({
  background: 'linear-gradient(45deg, #6b7280 30%, #9ca3af 90%)',
  color: 'white',
  fontWeight: 'bold',
  boxShadow: '0 2px 4px rgba(107, 114, 128, 0.3)'
});

type StockItem = {
  stockId: string;
  medicationId: string;
  quantity: number;
  status: 'available' | 'unavailable' | 'pending';
  expiryDate: string;
  batchNumber?: string;
  lastUpdated: string;
};

type Medication = {
  medicationId: string;
  ingredient: string;
  form: string;
  status: string;
  category?: string;
  unit?: string;
};

type TimeRange = '7days' | '30days' | '90days' | 'custom';

const STOCK_THRESHOLDS = {
  critical: 10,
  low: 30
};

const getStockLevelStatus = (quantity: number) => {
  return quantity <= STOCK_THRESHOLDS.critical ? 'critical' : 
         quantity <= STOCK_THRESHOLDS.low ? 'low' : 'adequate';
};

const Home = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stockData, setStockData] = useState<StockItem[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [timeRange] = useState<TimeRange>('30days');
  const [startDate] = useState<Date | null>(subDays(new Date(), 30));
  const [endDate] = useState<Date | null>(new Date());
  const [selectedCategory] = useState<string>('all');
  const [, setLastUpdated] = useState<string>('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      
      // Fetch stock data with time range filter
      let stockUrl = `${serverUrl}/api/stock`;
      if (timeRange !== 'custom') {
        const days = timeRange === '7days' ? 7 : timeRange === '30days' ? 30 : 90;
        stockUrl += `?days=${days}`;
      } else if (startDate && endDate) {
        stockUrl += `?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`;
      }

      const [stockResponse, medResponse] = await Promise.all([
        fetch(stockUrl),
        fetch(`${serverUrl}/api/medication`)
      ]);

      if (!stockResponse.ok) throw new Error('Failed to fetch stock data');
      if (!medResponse.ok) throw new Error('Failed to fetch medication data');

      const stocks: StockItem[] = await stockResponse.json();
      const meds: Medication[] = await medResponse.json();

      setStockData(stocks);
      setMedications(meds);
      setLastUpdated(new Date().toLocaleString());
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  }, [timeRange, startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const processedData = useMemo(() => {
    if (!stockData.length || !medications.length) return [];

    // Filter by category if selected
    const filteredMeds = selectedCategory === 'all' 
      ? medications 
      : medications.filter(m => m.category === selectedCategory);

    // Group by medication and sum quantities
    const medicationMap = new Map<string, {
      name: string;
      quantity: number;
      status: string;
      category?: string;
      unit?: string;
      expired: number;
    }>();

    stockData.forEach(stock => {
      const med = filteredMeds.find(m => m.medicationId === stock.medicationId);
      if (!med) return;

      const name = med.ingredient || `Med-${stock.medicationId.slice(0, 5)}`;
      const isExpired = new Date(stock.expiryDate) < new Date();
      
      if (medicationMap.has(stock.medicationId)) {
        const existing = medicationMap.get(stock.medicationId)!;
        medicationMap.set(stock.medicationId, {
          ...existing,
          quantity: existing.quantity + stock.quantity,
          expired: existing.expired + (isExpired ? stock.quantity : 0)
        });
      } else {
        medicationMap.set(stock.medicationId, {
          name,
          quantity: stock.quantity,
          status: getStockLevelStatus(stock.quantity),
          category: med.category,
          unit: med.unit,
          expired: isExpired ? stock.quantity : 0
        });
      }
    });
    
    return Array.from(medicationMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 15); // Top 15 only
  }, [stockData, medications, selectedCategory]);

  const stockSummary = useMemo(() => {
    return processedData.reduce((acc, item) => {
      acc.total += item.quantity;
      acc.expired += item.expired;
      if (item.status === 'critical') acc.critical += item.quantity;
      if (item.status === 'low') acc.low += item.quantity;
      return acc;
    }, { total: 0, critical: 0, low: 0, expired: 0 });
  }, [processedData]);

  if (loading) {
    return (
      <div className="w-full h-full ">
        <div className="w-full gap-6">
          {/* Critical Stock Card Skeleton */}
          <div className="animate-pulse">
            <div className="h-48 rounded-2xl bg-gray-200/50 dark:bg-gray-700/50 backdrop-blur-md border border-gray-300/30 dark:border-gray-600/30 p-6">
              <div className="flex flex-col h-full items-center justify-center text-center space-y-4">
                <div className="h-5 w-1/3 bg-gray-300 dark:bg-gray-600 rounded"></div>
                <div className="h-12 w-1/4 bg-gray-300 dark:bg-gray-600 rounded"></div>
                <div className="h-8 w-1/3 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
                <div className="h-4 w-1/2 bg-gray-300 dark:bg-gray-600 rounded mt-8"></div>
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
      className="p-6 bg-red-50 dark:bg-red-900/30 rounded-xl border-l-4 border-red-500 text-red-700 dark:text-red-200 shadow-md"
    >
      <div className="flex items-center">
        <ErrorIcon className="mr-2 text-red-500" fontSize="large" />
        <div>
          <p className="font-bold text-lg">Error</p>
          <p>{error}</p>
        </div>
      </div>
    </motion.div>
  );

  return (
    <main className="w-full h-full">
      <GlassCard 
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.98 }}
        className="h-full"
      >
        <div className="flex flex-col h-full">
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
            <Typography 
              variant="subtitle1" 
              className="text-gray-500 dark:text-gray-400 mb-2"
              sx={{ fontSize: '0.875rem', fontWeight: 500 }}
            >
              Out of Stock
            </Typography>
            
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Typography 
                variant="h2" 
                className="font-bold text-gray-800 dark:text-white mb-3"
                sx={{ fontSize: '2.5rem', fontWeight: 700 }}
              >
                {stockSummary.low.toLocaleString()}
              </Typography>
            </motion.div>
            
            <OutOfStockChip 
              label="Total Items Out of Stock" 
              className="mt-2"
              whileHover={{ scale: 1.05 }}
            />
          </div>
          
          <motion.div 
            className="mt-auto pt-4 border-t border-gray-200 dark:border-gray-700 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <Typography 
              variant="caption" 
              className="text-gray-500 dark:text-gray-400"
            >
              Updated {new Date().toLocaleTimeString()}
            </Typography>
          </motion.div>
        </div>
      </GlassCard>
    </main>
  );
};

export default Home;