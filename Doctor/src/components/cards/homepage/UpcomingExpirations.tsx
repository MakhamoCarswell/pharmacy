import { useState, useEffect } from 'react';
import { Chip, Avatar, Tabs, Tab } from '@mui/material';

type StockItem = {
  stockId: string;
  medicationId: string;
  quantity: number;
  expiryDate: string;
  batchNumber: string;
  status: string;
};

type Medication = {
  medicationId: string;
  ingredient: string;
  form?: string;
  manufacturer?: string;
};

type ExpirationItem = {
  stockId: string;
  medicationId: string;
  ingredient: string;
  form?: string;
  manufacturer?: string;
  quantity: number;
  expiryDate: string;
  batchNumber: string;
  daysUntilExpiry: number;
  status: 'critical' | 'warning' | 'normal';
};

const timeRanges = [
  { label: 'This Week', days: 7 },
  { label: 'This Month', days: 30 },
  { label: 'Next 6 Months', days: 180 },
];

const UpcomingExpirations = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [expirationData, setExpirationData] = useState<ExpirationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
        const stockResponse = await fetch(`${serverUrl}/api/stock`);
        if (!stockResponse.ok) {
          throw new Error('Failed to fetch stock data');
        }
        const stockData: StockItem[] = await stockResponse.json();

        // Process stock data and fetch medication details
        const now = new Date();
        const processedData: (ExpirationItem | null)[] = await Promise.all(
          stockData.map(async (stock) => {
            try {
              // Fetch medication details for each stock item
              const medResponse = await fetch(`${serverUrl}/medication/${stock.medicationId}`);
              if (!medResponse.ok) {
                throw new Error(`Failed to fetch medication ${stock.medicationId}`);
              }
              const medication: Medication = await medResponse.json();

              const expiryDate = new Date(stock.expiryDate);
              const daysUntilExpiry = Math.floor((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
              
              let status: 'critical' | 'warning' | 'normal' = 'normal';
              if (daysUntilExpiry <= 7) status = 'critical';
              else if (daysUntilExpiry <= 30) status = 'warning';

              return {
                stockId: stock.stockId,
                medicationId: stock.medicationId,
                ingredient: medication?.ingredient || `Med-${stock.medicationId.slice(0, 5)}`,
                form: medication?.form,
                manufacturer: medication?.manufacturer,
                quantity: stock.quantity,
                expiryDate: stock.expiryDate,
                batchNumber: stock.batchNumber,
                daysUntilExpiry,
                status
              };
            } catch (err) {
              console.error(`Error processing medication ${stock.medicationId}:`, err);
              return null;
            }
          })
        );

        // Filter out any null values from failed fetches
        setExpirationData(processedData.filter(Boolean) as ExpirationItem[]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredData = expirationData.filter(item => 
    item.daysUntilExpiry <= timeRanges[activeTab].days && item.daysUntilExpiry >= 0
  ).sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

  const getStatusColor = (status: 'critical' | 'warning' | 'normal') => {
    switch (status) {
      case 'critical': return 'bg-red-500';
      case 'warning': return 'bg-yellow-500';
      default: return 'bg-green-500';
    }
  };

  const getBorderColor = (status: 'critical' | 'warning' | 'normal') => {
    switch (status) {
      case 'critical': return 'border-red-500';
      case 'warning': return 'border-yellow-500';
      default: return 'border-green-500';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

if (loading) {
  return (
    <div className="w-full h-full">
      <div className="w-full gap-3">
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

  if (error) {
    return (
      <div className="p-2 bg-red-100 text-red-800 rounded">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="rounded-md overflow-hidden bg-white/50 h-fit shadow-xs border border-gray-200">
      <div className="p-0">
        <div className="p-2 pb-4">
          <h6 className="text-sm font-semibold mb-4">Upcoming Expirations</h6>
          
          <div className="flex gap-2 mb-4">
            <Chip 
              label="Critical (≤7 days)" 
              size="small" 
              className="bg-red-500 text-white font-medium shadow-sm" 
            />
            <Chip 
              label="Warning (≤30 days)" 
              size="small" 
              className="bg-yellow-500 text-white font-medium shadow-sm" 
            />
            <Chip 
              label="Normal (>30 days)" 
              size="small" 
              className="bg-green-500 text-white font-medium shadow-sm" 
            />
          </div>

          <Tabs
            value={activeTab}
            onChange={(_e, newValue) => setActiveTab(newValue)}
            variant="scrollable"
            scrollButtons="auto"
            className="min-h-0"
          >
            {timeRanges.map((range, index) => (
              <Tab
                key={index}
                label={`${range.label.toUpperCase()} (${expirationData.filter(item => 
                  item.daysUntilExpiry <= range.days && item.daysUntilExpiry >= 0
                ).length})`}
                className={`min-w-0 min-h-0 px-3 text-xs font-medium ${activeTab === index ? 'text-blue-500' : ''}`}
              />
            ))}
          </Tabs>
        </div>

        <div className="p-0">
          {filteredData.length > 0 ? (
            filteredData.map((item) => (
              <div
                key={item.stockId}
                className={`flex items-center px-6 py-4 border-b border-gray-200 transition-all hover:bg-gray-50 hover:-translate-y-px hover:shadow-sm ${getBorderColor(item.status)}`}
                style={{ borderLeftWidth: '4px' }}
              >
                <Avatar className="bg-white text-gray-600 mr-4 w-9 h-9 text-sm font-semibold shadow-sm">
                  {item.daysUntilExpiry}d
                </Avatar>
                
                <div className="flex-1">
                  <p className="font-medium text-sm">{item.ingredient}</p>
                  <div className="flex gap-2 text-xs text-gray-500">
                    <span>Batch: {item.batchNumber}</span>
                    {item.form && <span>• Form: {item.form}</span>}
                    {item.manufacturer && <span>• Manufacturer: {item.manufacturer}</span>}
                  </div>
                </div>
                
                <div className="text-right mr-4">
                  <p className="font-medium">{formatDate(item.expiryDate)}</p>
                  <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                </div>
                
                <div>
                  <Chip
                    label={item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                    size="small"
                    className={`${getStatusColor(item.status)} text-white font-medium shadow-sm min-w-[80px]`}
                  />
                </div>
              </div>
            ))
          ) : (
            <div className="py-3 text-center text-gray-500 italic">
              No expiring medications in this time range
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UpcomingExpirations;