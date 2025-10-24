import { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Typography,  
  Divider,
  useMediaQuery,
  useTheme
} from '@mui/material';
import ErrorIcon from '@mui/icons-material/Error';
import { subDays } from 'date-fns';
import { motion } from 'framer-motion';
import { styled } from '@mui/system';

// Create motion-enhanced components

const MotionDiv = motion.div;

// Custom styled components


const GlassDivider = styled(Divider)({
  background: 'rgba(255, 255, 255, 0.3)',
  height: '60px',
  margin: '0 24px'
});

const StatusPill = styled(motion.div)<{ status: 'critical' | 'warning' | 'normal' | 'total' | 'expired' }>(({ status }) => ({
  color: 'white',
  padding: '4px 12px',
  borderRadius: '16px',
  fontWeight: 'bold',
  fontSize: '0.75rem',
  display: 'inline-block',
  background: status === 'critical' ? 'linear-gradient(45deg, #be033b 30%, #ff4d6d 90%)' :
            status === 'warning' ? 'linear-gradient(45deg, #FF9800 30%, #FFC107 90%)' :
            status === 'normal' ? 'linear-gradient(45deg, #4CAF50 30%, #8BC34A 90%)' :
            status === 'total' ? 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)' :
            'linear-gradient(45deg, #6b7280 30%, #9ca3af 90%)',
  boxShadow: status === 'critical' ? '0 2px 4px rgba(190, 3, 59, 0.3)' :
            status === 'warning' ? '0 2px 4px rgba(255, 152, 0, 0.3)' :
            status === 'normal' ? '0 2px 4px rgba(76, 175, 80, 0.3)' :
            status === 'total' ? '0 2px 4px rgba(33, 150, 243, 0.3)' :
            '0 2px 4px rgba(107, 114, 128, 0.3)'
}));

// Types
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
  manufacturer?: string;
};

type TimeRange = '7days' | '30days' | '90days' | 'custom';



const STOCK_THRESHOLDS = {
  critical: 10,
  low: 30
};



const getStockLevelStatus = (quantity: number) => {
  return quantity <= STOCK_THRESHOLDS.critical ? 'critical' : 
         quantity <= STOCK_THRESHOLDS.low ? 'warning' : 'normal';
};

const MedicationDashboard = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  // State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stockData, setStockData] = useState<StockItem[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [timeRange] = useState<TimeRange>('30days');
  const [startDate] = useState<Date | null>(subDays(new Date(), 30));
  const [endDate] = useState<Date | null>(new Date());
  const [selectedCategory] = useState<string>('all');
  const [lastUpdated, setLastUpdated] = useState<string>('');


  // Fetch data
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

  // Process data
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
      if (item.status === 'warning') acc.low += item.quantity;
      return acc;
    }, { total: 0, critical: 0, low: 0, expired: 0 });
  }, [processedData]);


  // Loading state
  if (loading) {
    return (
      <div className="w-full h-full p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-48 rounded-2xl bg-gray-200/50 dark:bg-gray-700/50 backdrop-blur-md border border-gray-300/30 dark:border-gray-600/30 p-6">
                <div className="flex flex-col h-full items-center justify-center text-center space-y-4">
                  <div className="h-5 w-1/3 bg-gray-300 dark:bg-gray-600 rounded"></div>
                  <div className="h-12 w-1/4 bg-gray-300 dark:bg-gray-600 rounded"></div>
                  <div className="h-8 w-1/3 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
                  <div className="h-4 w-1/2 bg-gray-300 dark:bg-gray-600 rounded mt-8"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) return (
    <MotionDiv 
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
            onClick={() => setError(null)}
            className="mt-2 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-all"
          >
            Dismiss
          </button>
        </div>
      </div>
    </MotionDiv>
  );

  return (
    <div className="w-full p-1 space-y-6">

      {/* Combined Stock Overview Card */}
      <div 
       
        className="h-full p-2 bg-gradient-to-r from-green-50/50 to-blue-100/40 rounded-xl shadow-md"
      >
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="flex-1 text-center mb-4 md:mb-0">
            <Typography variant="subtitle1" className="text-gray-800 mb-2 text-sm">
              Total Medication Stock
            </Typography>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <div className="font-bold text-blue-400 mb-3  text-lg text-shadow-2xs">
                {stockSummary.total.toLocaleString()} Items
              </div>
            </motion.div>
            <div className="flex justify-center gap-1">
              <StatusPill status="critical" whileHover={{ scale: 1.05 }}>
                Critical: {stockSummary.critical}
              </StatusPill>
              <StatusPill status="warning" whileHover={{ scale: 1.05 }}>
                Low: {stockSummary.low}
              </StatusPill>
              <StatusPill status="normal" whileHover={{ scale: 1.05 }}>
                Adequate: {stockSummary.total - stockSummary.critical - stockSummary.low}
              </StatusPill>
            </div>
          </div>

          {!isMobile && <GlassDivider orientation="vertical" flexItem />}

          <div className="flex-1 text-center mt-4 md:mt-0">
            <Typography variant="subtitle1" className="text-gray-400 mb-2">
              Expired Medication
            </Typography>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Typography variant="h4" className="font-bold text-orange-400 mb-3">
                {stockSummary.expired.toLocaleString()} Items
              </Typography>
            </motion.div>
            <StatusPill status="expired" whileHover={{ scale: 1.05 }}>
              Expired Stock
            </StatusPill>
          </div>
        </div>

        <motion.div 
          className="text-right text-sm text-gray-400 mt-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          Updated {lastUpdated || new Date().toLocaleTimeString()}
        </motion.div>
      </div>

    </div>
  );
};

export default MedicationDashboard;