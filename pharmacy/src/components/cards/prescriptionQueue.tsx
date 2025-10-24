import { useState, useEffect } from 'react';
import {useNavigate } from "react-router-dom";
import { 
  FaPills, 
  FaClock, 
  FaSpinner, 
  FaCheckCircle,
  FaTimesCircle,
  FaArrowRight,
  FaSync
} from 'react-icons/fa';
import { motion } from 'framer-motion';
import type { MedicationDispense } from '../../types/Pharmacy';

const PrescriptionCard = () => {
  const [dispenses, setDispenses] = useState<MedicationDispense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
const navigate = useNavigate();
  const fetchData = async () => {
    try {
      setIsRefreshing(true);
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      const response = await fetch(`${serverUrl}/api/med-dis`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch prescription data');
      }

      const data = await response.json();
      setDispenses(data);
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

  // Calculate prescription metrics
  const totalPrescriptions = dispenses.length;
  const newPrescriptions = dispenses.filter(p => p.status === 'preparation').length;
  const inProgressPrescriptions = dispenses.filter(p => p.status === 'in-progress').length;
  const completedPrescriptions = dispenses.filter(p => p.status === 'completed').length;
  const cancelledPrescriptions = dispenses.filter(p => p.status === 'cancelled').length;

  // Calculate percentages
  const newPrescriptionsPercentage = totalPrescriptions > 0 ? 
    Math.round((newPrescriptions / totalPrescriptions) * 100) : 0;
  const inProgressPercentage = totalPrescriptions > 0 ? 
    Math.round((inProgressPrescriptions / totalPrescriptions) * 100) : 0;
  const completedPercentage = totalPrescriptions > 0 ? 
    Math.round((completedPrescriptions / totalPrescriptions) * 100) : 0;
  const cancelledPercentage = totalPrescriptions > 0 ? 
    Math.round((cancelledPrescriptions / totalPrescriptions) * 100) : 0;

  if (loading && !isRefreshing) return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700 h-full flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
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
      <div className='bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3 flex justify-between items-center'>
        <h3 className='text-white font-semibold flex items-center text-sm'>
          <FaPills className="w-4 h-4 mr-2" />
          Prescription Queue
        </h3>
        <button 
          onClick={fetchData}
          disabled={isRefreshing}
          className="text-white hover:text-gray-200 text-xs"
        >
          <FaSync className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>
      
      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        {/* New Prescriptions */}
        <div className='p-4'>
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-sm font-medium text-gray-600 dark:text-gray-300 flex items-center">
              <FaClock className="w-3 h-3 mr-1 text-blue-500" />
              New
            </h2>
            <span className="text-base font-bold text-blue-600 dark:text-blue-400">
              {newPrescriptions}
            </span>
          </div>
          <div className='flex items-center space-x-2'>
            <div className='flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2'>
              <div 
                className='bg-blue-500 h-2 rounded-full' 
                style={{ width: `${newPrescriptionsPercentage}%` }}
              ></div>
            </div>
            <span className="text-xs px-2 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200">
              {newPrescriptionsPercentage}%
            </span>
          </div>
        </div>
        
        {/* In Progress */}
        <div className='p-4'>
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-sm font-medium text-gray-600 dark:text-gray-300 flex items-center">
              <FaSpinner className="w-3 h-3 mr-1 text-yellow-500" />
              In Progress
            </h2>
            <span className="text-base font-bold text-yellow-600 dark:text-yellow-400">
              {inProgressPrescriptions}
            </span>
          </div>
          <div className='flex items-center space-x-2'>
            <div className='flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2'>
              <div 
                className='bg-yellow-500 h-2 rounded-full' 
                style={{ width: `${inProgressPercentage}%` }}
              ></div>
            </div>
            <span className="text-xs px-2 py-1 rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200">
              {inProgressPercentage}%
            </span>
          </div>
        </div>
        
        {/* Completed & Cancelled */}
        <div className='p-4'>
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300 flex items-center">
                  <FaCheckCircle className="w-3 h-3 mr-1 text-green-500" />
                  Completed:
                </span>
                <span className="text-sm font-bold text-green-600 dark:text-green-400">
                  {completedPrescriptions}
                </span>
              </div>
              <div className='flex items-center space-x-2 mt-1'>
                <div className='flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2'>
                  <div 
                    className='bg-green-500 h-2 rounded-full' 
                    style={{ width: `${completedPercentage}%` }}
                  ></div>
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200">
                  {completedPercentage}%
                </span>
              </div>
            </div>
            
            <div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300 flex items-center">
                  <FaTimesCircle className="w-3 h-3 mr-1 text-red-500" />
                  Cancelled:
                </span>
                <span className="text-sm font-bold text-red-600 dark:text-red-400">
                  {cancelledPrescriptions}
                </span>
              </div>
              <div className='flex items-center space-x-2 mt-1'>
                <div className='flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2'>
                  <div 
                    className='bg-red-500 h-2 rounded-full' 
                    style={{ width: `${cancelledPercentage}%` }}
                  ></div>
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200">
                  {cancelledPercentage}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex px-4 py-3 bg-gray-50 dark:bg-gray-700/50 items-center justify-between border-t border-gray-200 dark:border-gray-700">
        <span className="text-sm font-bold text-gray-800 dark:text-white">
          Total: {totalPrescriptions}
        </span>
        <button onClick={() => navigate('/dashboard/prescriptions')} className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 flex items-center">
          View Report <FaArrowRight className="ml-1" />
        </button>
      </div>
    </motion.div>
  );
};

export default PrescriptionCard;