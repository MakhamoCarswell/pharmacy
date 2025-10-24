import { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Typography,  
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { subDays } from 'date-fns';
import { motion } from 'framer-motion';
import { styled } from '@mui/system';
import ErrorIcon from '@mui/icons-material/Error';

// Custom styled components with glassmorphism effect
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

const GlassSelect = styled(Select)({
  background: 'rgba(255, 255, 255, 0.1)',
  backdropFilter: 'blur(5px)',
  borderRadius: '8px',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  '& .MuiSelect-select': {
    padding: '10px 14px',
  },
  '& .MuiOutlinedInput-notchedOutline': {
    border: 'none',
  },
});

const GlassDatePicker = styled(DatePicker)({
  '& .MuiInputBase-root': {
    background: 'rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(5px)',
    borderRadius: '8px',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    '& input': {
      padding: '10px 14px',
    },
    '& fieldset': {
      border: 'none',
    },
  },
});

const CriticalChip = styled(motion.div)({
  background: 'linear-gradient(45deg, #be033b 30%, #ff4d6d 90%)',
  color: 'white',
  padding: '4px 12px',
  borderRadius: '16px',
  fontWeight: 'bold',
  fontSize: '0.75rem',
  boxShadow: '0 2px 4px rgba(190, 3, 59, 0.3)',
  display: 'inline-block'
});

const LowChip = styled(motion.div)({
  background: 'linear-gradient(45deg, #FF9800 30%, #FFC107 90%)',
  color: 'white',
  padding: '4px 12px',
  borderRadius: '16px',
  fontWeight: 'bold',
  fontSize: '0.75rem',
  boxShadow: '0 2px 4px rgba(255, 152, 0, 0.3)',
  display: 'inline-block'
});

const ExpiredChip = styled(motion.div)({
  background: 'linear-gradient(45deg, #9E9E9E 30%, #BDBDBD 90%)',
  color: 'white',
  padding: '4px 12px',
  borderRadius: '16px',
  fontWeight: 'bold',
  fontSize: '0.75rem',
  boxShadow: '0 2px 4px rgba(158, 158, 158, 0.3)',
  display: 'inline-block'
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
  const [timeRange, setTimeRange] = useState<TimeRange>('30days');
  const [startDate, setStartDate] = useState<Date | null>(subDays(new Date(), 30));
  const [endDate, setEndDate] = useState<Date | null>(new Date());
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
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

  const categories = useMemo(() => {
    const uniqueCategories = new Set(medications.map(m => m.category || 'Uncategorized'));
    return Array.from(uniqueCategories).sort();
  }, [medications]);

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

  const handleRefresh = () => {
    fetchData();
  };

if (loading) {
  return (
    <div className="w-full h-full p-6">
      <div className="max-w-4xl mx-auto">
        <div className="animate-pulse space-y-6">
          {/* Glass Card Skeleton */}
          <div 
            className="h-64 rounded-2xl bg-gray-200/50 dark:bg-gray-700/50 
                      backdrop-blur-md border border-gray-300/30 dark:border-gray-600/30"
          >
            <div className="flex flex-col h-full p-6 items-center justify-center">
              <div className="h-6 w-1/3 bg-gray-300 dark:bg-gray-600 rounded mb-4"></div>
              <div className="h-16 w-1/4 bg-gray-300 dark:bg-gray-600 rounded my-4"></div>
              <div className="h-10 w-1/5 bg-gray-300 dark:bg-gray-600 rounded-full mt-4"></div>
            </div>
          </div>
          
          {/* Summary Stats Skeleton */}
          <div className="grid grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div 
                key={i} 
                className="h-32 rounded-xl bg-gray-200/50 dark:bg-gray-700/50 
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
      className="p-6 bg-red-50 dark:bg-red-900/30 rounded-xl border-l-4 border-red-500 text-red-700 dark:text-red-200 shadow-md"
    >
      <div className="flex items-center">
        <ErrorIcon className="mr-2 text-red-500" fontSize="large" />
        <div>
          <p className="font-bold text-lg">Error</p>
          <p>{error}</p>
          <button 
            onClick={fetchData}
            className="mt-2 flex items-center text-sm text-red-600 dark:text-red-300 hover:underline"
          >
            <RefreshIcon fontSize="small" className="mr-1" />
            Try again
          </button>
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="w-full h-full space-y-6">
      {/* Filters Section */}
      <GlassCard className="p-4 flex flex-wrap items-center gap-4">
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel className="text-gray-500">Time Range</InputLabel>
          <GlassSelect
            value={timeRange}
            label="Time Range"
            onChange={(e) => setTimeRange(e.target.value as TimeRange)}
          >
            <MenuItem value="7days">Last 7 Days</MenuItem>
            <MenuItem value="30days">Last 30 Days</MenuItem>
            <MenuItem value="90days">Last 90 Days</MenuItem>
            <MenuItem value="custom">Custom Range</MenuItem>
          </GlassSelect>
        </FormControl>

        {timeRange === 'custom' && (
          <>
            <GlassDatePicker
              label="Start Date"
              value={startDate}
              onChange={setStartDate}
              maxDate={endDate || new Date()}
              slotProps={{ textField: { size: 'small' } }}
            />
            <GlassDatePicker
              label="End Date"
              value={endDate}
              onChange={setEndDate}
              minDate={startDate}
              maxDate={new Date()}
              slotProps={{ textField: { size: 'small' } }}
            />
          </>
        )}

        <FormControl size="small" sx={{ minWidth: 120, ml: 'auto' }}>
          <InputLabel className="text-gray-500">Category</InputLabel>
          <GlassSelect
            value={selectedCategory}
            label="Category"
            onChange={(e) => setSelectedCategory(e.target.value as string)}
          >
            <MenuItem value="all">All Categories</MenuItem>
            {categories.map(category => (
              <MenuItem key={category} value={category}>{category}</MenuItem>
            ))}
          </GlassSelect>
        </FormControl>

        <IconButton 
          onClick={handleRefresh} 
          className="text-white bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
          sx={{ 
            backdropFilter: 'blur(5px)',
            boxShadow: '0 2px 10px rgba(33, 150, 243, 0.3)'
          }}
        >
          <RefreshIcon />
        </IconButton>
      </GlassCard>

      {/* Summary Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Stock Card */}
        <GlassCard whileHover={{ scale: 1.03 }} className="p-6">
          <Typography variant="subtitle1" className="text-gray-400 mb-2">
            Total Stock
          </Typography>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            <Typography variant="h3" className="font-bold text-white mb-3">
              {stockSummary.total.toLocaleString()}
            </Typography>
          </motion.div>
          <Typography variant="caption" className="text-gray-400">
            units in inventory
          </Typography>
        </GlassCard>

        {/* Critical Stock Card */}
        <GlassCard whileHover={{ scale: 1.03 }} className="p-6">
          <Typography variant="subtitle1" className="text-gray-400 mb-2">
            Critical Stock
          </Typography>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Typography variant="h3" className="font-bold text-[#ff4d6d] mb-3">
              {stockSummary.critical.toLocaleString()}
            </Typography>
          </motion.div>
          <CriticalChip 
            whileHover={{ scale: 1.05 }}
            className="mt-2"
          >
            Below threshold
          </CriticalChip>
        </GlassCard>

        {/* Low Stock Card */}
        <GlassCard whileHover={{ scale: 1.03 }} className="p-6">
          <Typography variant="subtitle1" className="text-gray-400 mb-2">
            Low Stock
          </Typography>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <Typography variant="h3" className="font-bold text-[#FF9800] mb-3">
              {stockSummary.low.toLocaleString()}
            </Typography>
          </motion.div>
          <LowChip 
            whileHover={{ scale: 1.05 }}
            className="mt-2"
          >
            Needs attention
          </LowChip>
        </GlassCard>

        {/* Expired Stock Card */}
        <GlassCard whileHover={{ scale: 1.03 }} className="p-6">
          <Typography variant="subtitle1" className="text-gray-400 mb-2">
            Expired Stock
          </Typography>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <Typography variant="h3" className="font-bold text-[#BDBDBD] mb-3">
              {stockSummary.expired.toLocaleString()}
            </Typography>
          </motion.div>
          <ExpiredChip 
            whileHover={{ scale: 1.05 }}
            className="mt-2"
          >
            Expired units
          </ExpiredChip>
        </GlassCard>
      </div>

      {/* Last Updated */}
      <motion.div 
        className="text-right text-sm text-gray-400"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        Updated {new Date().toLocaleTimeString()}
      </motion.div>
    </div>
  );
};

export default Home;