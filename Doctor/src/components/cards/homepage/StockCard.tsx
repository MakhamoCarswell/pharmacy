// components/cards/StockCard.tsx
import { useState, useEffect } from 'react';
import type { Stock } from '../../../types/Pharmacy';

const StockCard = () => {
  const [stock, setStock] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
        const response = await fetch(`${serverUrl}/api/stock`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch stock data');
        }

        const data = await response.json();
        setStock(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Calculate stock metrics
  const totalStockItems = stock.length;
  const inStockItems = stock.filter(item => item.status === 'available').length;
  const expiredItems = stock.filter(item => 
    item.expiryDate && new Date(item.expiryDate) < new Date()
  ).length;
  const outOfStockItems = stock.filter(item => item.status === 'unavailable').length;

  // Calculate percentages
  const inStockPercentage = totalStockItems > 0 ? 
    Math.round((inStockItems / totalStockItems) * 100) : 0;
  const expiredPercentage = totalStockItems > 0 ? 
    Math.round((expiredItems / totalStockItems) * 100) : 0;
  const outOfStockPercentage = totalStockItems > 0 ? 
    Math.round((outOfStockItems / totalStockItems) * 100) : 0;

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
    <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100 p-4 text-red-500">
      Error: {error}
    </div>
  );

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100 hover:shadow-md transition-all duration-200">
      <div className='bg-gradient-to-r from-purple-600 to-purple-500 px-4 py-2'>
        <h3 className='text-white font-semibold flex items-center text-sm'>
          <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 2a4 4 0 00-4 4v1H5a1 1 0 00-.994.89l-1 9A1 1 0 004 18h12a1 1 0 00.994-1.11l-1-9A1 1 0 0015 7h-1V6a4 4 0 00-4-4zm2 5V6a2 2 0 10-4 0v1h4zm-6 3a1 1 0 112 0 1 1 0 01-2 0zm7-1a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
          </svg>
          Medication Stock
        </h3>
      </div>
      
      <div className='p-3 space-y-1'>
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-medium text-gray-600">In Stock</h2>
          <span className="text-base font-bold text-green-600">
            {inStockItems}
          </span>
        </div>
        <div className='grid grid-cols-2 gap-1 items-center'>
          <div className='w-full bg-gray-200 rounded-full h-2'>
            <div 
              className='bg-green-500 h-2 rounded-full' 
              style={{ width: `${inStockPercentage}%` }}
            ></div>
          </div>
          <div className="flex justify-end">
            <span className="text-xs px-1.5 py-0.5 rounded-full bg-green-100 text-green-800">
              {inStockPercentage}%
            </span>
          </div>
        </div>
        <hr className="border-t border-gray-200" />
      </div>
      
      <div className='p-3 space-y-1'>
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-medium text-gray-600">Expired</h2>
          <span className="text-base font-bold text-yellow-600">
            {expiredItems}
          </span>
        </div>
        <div className='grid grid-cols-2 gap-1 items-center'>
          <div className='w-full bg-gray-200 rounded-full h-2'>
            <div 
              className='bg-yellow-500 h-2 rounded-full' 
              style={{ width: `${expiredPercentage}%` }}
            ></div>
          </div>
          <div className="flex justify-end">
            <span className="text-xs px-1.5 py-0.5 rounded-full bg-yellow-100 text-yellow-800">
              {expiredPercentage}%
            </span>
          </div>
        </div>
        <hr className="border-t border-gray-200" />
      </div>
      
      <div className='p-3 space-y-1'>
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-medium text-gray-600">Out of Stock</h2>
          <span className="text-base font-bold text-red-600">
            {outOfStockItems}
          </span>
        </div>
        <div className='grid grid-cols-2 gap-1 items-center'>
          <div className='w-full bg-gray-200 rounded-full h-2'>
            <div 
              className='bg-red-500 h-2 rounded-full' 
              style={{ width: `${outOfStockPercentage}%` }}
            ></div>
          </div>
          <div className="flex justify-end">
            <span className="text-xs px-1.5 py-0.5 rounded-full bg-red-100 text-red-800">
              {outOfStockPercentage}%
            </span>
          </div>
        </div>
      </div>
      
      <div className="flex px-3 py-2 bg-gray-50 items-center justify-between">
        <span className="text-sm font-bold text-gray-800">
          Total Items: {totalStockItems}
        </span>
        <button className="text-xs font-medium text-purple-600 hover:text-purple-800">
          Manage Stock →
        </button>
      </div>
    </div>
  );
};

export default StockCard;