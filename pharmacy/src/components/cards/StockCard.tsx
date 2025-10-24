import { useState, useEffect } from 'react';
import {useNavigate } from "react-router-dom";
import { 
  FaBoxes, 
 
  FaClock,
  FaBan,
  FaArrowRight,
  FaSpinner
} from 'react-icons/fa';
import { motion } from 'framer-motion';
import type { Stock } from '../../types/Pharmacy';

const StockCard = () => {
  const [stock, setStock] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const navigate = useNavigate();

  const fetchData = async () => {
    try {
      setIsRefreshing(true);
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      const response = await fetch(`${serverUrl}/api/stock`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch stock data');
      }

      const data = await response.json();
      setStock(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter out expired items from available stock calculations
  const currentDate = new Date();
  const activeStock = stock.filter(item => 
    !(item.expiryDate && new Date(item.expiryDate) < currentDate)
  );
  
  // Calculate metrics
  const totalItems = stock.length;
  const expiredItems = stock.length - activeStock.length;
  const inStockItems = activeStock.filter(item => item.status === 'available').length;
  const outOfStockItems = activeStock.filter(item => item.status === 'unavailable').length;
  const lowStockItems = activeStock.filter(item => 
    item.status === 'available' && item.quantity <= 10
  ).length;

  // Calculate percentages
  const inStockPercentage = activeStock.length > 0 ? 
    Math.round((inStockItems / activeStock.length) * 100) : 0;
  const outOfStockPercentage = activeStock.length > 0 ? 
    Math.round((outOfStockItems / activeStock.length) * 100) : 0;
  const lowStockPercentage = activeStock.length > 0 ? 
    Math.round((lowStockItems / activeStock.length) * 100) : 0;
  const expiredPercentage = stock.length > 0 ? 
    Math.round((expiredItems / stock.length) * 100) : 0;

  if (loading && !isRefreshing) return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700 h-full flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
    </div>
  );

  if (error) return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700 p-4 text-red-500 dark:text-red-400"
    >
      <div className="flex justify-between items-center">
        <span>Error: {error}</span>
        <button 
          onClick={fetchData}
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
        >
          Retry
        </button>
      </div>
    </motion.div>
  );

  return (
    <motion.div 
      whileHover={{ y: -2 }}
      className="bg-white dark:bg-gray-800 h-fit rounded-xl shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700 hover:shadow-md transition-all duration-200"
    >
      <div className='bg-gradient-to-r from-purple-600 to-purple-500 px-4 py-3 flex justify-between items-center'>
        <h3 className='text-white font-semibold flex items-center text-sm'>
          <FaBoxes className="w-4 h-4 mr-2" />
          Medication Stock
        </h3>
        <button 
          onClick={fetchData}
          disabled={isRefreshing}
          className="text-white hover:text-gray-200 text-xs"
        >
          <FaSpinner className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>
      
      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        {/* In Stock */}
        <div className='p-4'>
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-sm font-medium text-gray-600 dark:text-gray-300">In Stock</h2>
            <span className="text-base font-bold text-green-600 dark:text-green-400">
              {inStockItems}
            </span>
          </div>
          <div className='flex items-center space-x-2'>
            <div className='flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2'>
              <div 
                className='bg-green-500 h-2 rounded-full' 
                style={{ width: `${inStockPercentage}%` }}
              ></div>
            </div>
            <span className="text-xs px-2 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200">
              {inStockPercentage}%
            </span>
          </div>
        </div>
        
        {/* Low Stock */}
        <div className='p-4'>
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-sm font-medium text-gray-600 dark:text-gray-300">Low Stock (≤10)</h2>
            <span className="text-base font-bold text-orange-600 dark:text-orange-400">
              {lowStockItems}
            </span>
          </div>
          <div className='flex items-center space-x-2'>
            <div className='flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2'>
              <div 
                className='bg-orange-500 h-2 rounded-full' 
                style={{ width: `${lowStockPercentage}%` }}
              ></div>
            </div>
            <span className="text-xs px-2 py-1 rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200">
              {lowStockPercentage}%
            </span>
          </div>
        </div>
        
        {/* Expired & Out of Stock */}
        <div className='p-4'>
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300 flex items-center">
                  <FaClock className="w-3 h-3 mr-1 text-yellow-500" />
                  Expired:
                </span>
                <span className="text-sm font-bold text-yellow-600 dark:text-yellow-400">
                  {expiredItems}
                </span>
              </div>
              <div className='flex items-center space-x-2 mt-1'>
                <div className='flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2'>
                  <div 
                    className='bg-yellow-500 h-2 rounded-full' 
                    style={{ width: `${expiredPercentage}%` }}
                  ></div>
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200">
                  {expiredPercentage}%
                </span>
              </div>
            </div>
            
            <div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300 flex items-center">
                  <FaBan className="w-3 h-3 mr-1 text-red-500" />
                  Out of Stock:
                </span>
                <span className="text-sm font-bold text-red-600 dark:text-red-400">
                  {outOfStockItems}
                </span>
              </div>
              <div className='flex items-center space-x-2 mt-1'>
                <div className='flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2'>
                  <div 
                    className='bg-red-500 h-2 rounded-full' 
                    style={{ width: `${outOfStockPercentage}%` }}
                  ></div>
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200">
                  {outOfStockPercentage}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex px-4 py-3 bg-gray-50 dark:bg-gray-700/50 items-center justify-between border-t border-gray-200 dark:border-gray-700">
        <span className="text-sm font-bold text-gray-800 dark:text-white">
          Total Items: {totalItems}
        </span>
        <button  onClick={() => navigate('/dashboard/stock-management')} className="text-xs font-medium text-purple-600 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300 flex items-center">
          Manage Stock <FaArrowRight className="ml-1" />
        </button>
      </div>
    </motion.div>
  );
};

export default StockCard;