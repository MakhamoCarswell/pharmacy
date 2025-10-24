import React, { useState, useEffect } from 'react';
import { 
  FaPlus, 
  FaBoxOpen, 
  FaExclamationTriangle, 
  FaHistory,
  FaFileExport,
  FaShoppingCart,
  FaSearch,
  FaSync
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Table from "../components/cards/StockManagementTable";
import type { Medication, Stock, CombinedMedication } from '../types/Pharmacy';

const Stock_Management = () => {
  const [showAddMedModal, setShowAddMedModal] = useState(false);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [newMedication, setNewMedication] = useState<Omit<Medication, 'medicationId' | 'isActive' | 'createdBy' | 'createdDate'>>({
    code: '',
    status: 'active',
    manufacturer: '',
    form: null,
    ingredient: '',
  });

  const navigate = useNavigate();

  // Fetch medications and stock data
  const fetchData = async () => {
    const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
    try {
      setLoading(true);
      setIsRefreshing(true);
      
      // Fetch medications
      const medResponse = await fetch(`${serverUrl}/api/medication`);
      if (!medResponse.ok) throw new Error('Failed to fetch medications');
      const medData: Medication[] = await medResponse.json();
      setMedications(medData);

      // Fetch stock
      const stockResponse = await fetch(`${serverUrl}/api/stock`);
      if (!stockResponse.ok) throw new Error('Failed to fetch stock');
      const stockData: Stock[] = await stockResponse.json();
      setStocks(stockData);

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

  const handleAddMedClick = () => {
    setShowAddMedModal(true);
  };

  const closeModal = () => {
    setShowAddMedModal(false);
  };

  const handleAddMedication = async (e: React.FormEvent) => {
    e.preventDefault();
    const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
    try {
      const response = await fetch(`${serverUrl}/api/medication`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...newMedication,
          isActive: true,
          createdBy: 'admin', // Replace with actual logged-in user
        }),
      });

      if (!response.ok) throw new Error('Failed to add medication');

      const data: Medication = await response.json();
      setMedications([...medications, data]);
      closeModal();
      setNewMedication({
        code: '',
        status: 'active',
        manufacturer: '',
        form: null,
        ingredient: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewMedication(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Combine medication and stock data
  const combinedData: CombinedMedication[] = medications.map(med => {
    const stock = stocks.find(s => s.medicationId === med.medicationId);
    const stockQuantity = stock && typeof stock.quantity === 'number' ? stock.quantity : 0;
    return {
      ...med,
      stock: stockQuantity,
      batchNumber: stock ? stock.batchNumber : 'N/A',
      expiryDate: stock ? new Date(stock.expiryDate).toLocaleDateString() : 'N/A',
      status: stock
        ? (stockQuantity > 20
            ? 'In Stock'
            : stockQuantity > 0
            ? 'Low Stock'
            : 'Out of Stock')
        : 'No Stock'
    };
  });

  // Filter data based on search term
  const filteredData = combinedData.filter(med => 
    med.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (med.ingredient ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (med.manufacturer ?? '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = [
    {
      title: "Total Medications",
      value: medications.length,
      icon: <FaBoxOpen className="text-blue-500 text-2xl" />,
      bg: "bg-blue-50 dark:bg-blue-900/30",
      text: "text-blue-600 dark:text-blue-200"
    },
    {
      title: "Low Stock",
      value: combinedData.filter(med => med.status === 'Low Stock').length,
      icon: <FaExclamationTriangle className="text-amber-500 text-2xl" />,
      bg: "bg-amber-50 dark:bg-amber-900/30",
      text: "text-amber-600 dark:text-amber-200"
    },
    {
      title: "Out of Stock",
      value: combinedData.filter(med => med.status === 'Out of Stock').length,
      icon: <FaBoxOpen className="text-red-500 text-2xl" />,
      bg: "bg-red-50 dark:bg-red-900/30",
      text: "text-red-600 dark:text-red-200"
    },
    {
      title: "Expiring Soon",
      value: combinedData.filter(med => {
        if (med.expiryDate === 'N/A') return false;
        const expiryDate = new Date(med.expiryDate);
        const today = new Date();
        const diffTime = expiryDate.getTime() - today.getTime();
        const diffDays = diffTime / (1000 * 60 * 60 * 24);
        return diffDays <= 30;
      }).length,
      icon: <FaHistory className="text-purple-500 text-2xl" />,
      bg: "bg-purple-50 dark:bg-purple-900/30",
      text: "text-purple-600 dark:text-purple-200"
    }
  ];

  if (loading && !isRefreshing) {
    return (
      <div className="flex-1 bg-gray-50 dark:bg-gray-900 p-6 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex-1 bg-gray-50 dark:bg-gray-900 p-6"
      >
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded relative">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
          <button 
            onClick={fetchData}
            className="absolute top-0 right-0 mt-1 mr-2 text-red-700 dark:text-red-200 hover:text-red-900 dark:hover:text-red-100"
          >
            <FaSync />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <>
      <main className="flex-1 bg-gray-50 dark:bg-gray-900 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                Stock Management
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Last updated: {new Date().toLocaleDateString()}, {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 mt-4 md:mt-0 w-full md:w-auto">
              <div className="relative flex-grow">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaSearch className="text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search medications..."
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <button 
                onClick={fetchData}
                disabled={isRefreshing}
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center justify-center"
              >
                <FaSync className={`mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Refreshing...' : 'Refresh'}
              </button>
              
              <button 
                onClick={handleAddMedClick}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors flex items-center justify-center"
              >
                <FaPlus className="mr-2" />
                Add Medication
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`${stat.bg} p-4 rounded-lg shadow-sm`}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{stat.title}</p>
                    <p className={`text-2xl font-bold mt-1 ${stat.text}`}>{stat.value}</p>
                  </div>
                  <div className={`p-3 rounded-full ${stat.bg.replace('50', '100').replace('30', '50')}`}>
                    {stat.icon}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-3 mb-6">
            <button 
              onClick={() => navigate(`/dashboard/stock-management/place_order`)} 
              className="flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md transition-colors"
            >
              <FaShoppingCart className="mr-2" />
              View Orders
            </button>
            <button 
              onClick={() => navigate(`/dashboard/stock-management/expire`)} 
              className="flex items-center px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-md transition-colors"
            >
              <FaExclamationTriangle className="mr-2" />
              Expiring Medications
            </button>
            <button 
              onClick={() => navigate(`/dashboard/stock-management/restock`)} 
              className="flex items-center px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md transition-colors"
            >
              <FaFileExport className="mr-2" />
              Generate Restock Report
            </button>
            <button 
              onClick={() => navigate(`/dashboard/stock-management/bulk-order`)} 
              className="flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors"
            >
              <FaShoppingCart className="mr-2" />
              Bulk Order
            </button>
          </div>

          {/* Medications Table */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
            <Table data={filteredData} />
          </div>
        </div>
      </main>

      {/* Add Medication Modal */}
      {showAddMedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm transition-opacity" 
            onClick={closeModal}
          ></div>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md mx-auto"
          >
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-white">Add New Medication</h3>
                <button 
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <form onSubmit={handleAddMedication}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Code:</label>
                    <input 
                      type="text" 
                      name="code"
                      className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                      placeholder="Enter medication code"
                      value={newMedication.code}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status:</label>
                    <select
                      name="status"
                      className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                      value={newMedication.status}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Manufacturer:</label>
                    <input 
                      type="text" 
                      name="manufacturer"
                      className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                      placeholder="Enter manufacturer"
                      value={newMedication.manufacturer}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Form:</label>
                    <input 
                      type="text" 
                      name="form"
                      className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                      placeholder="Enter form (e.g., tablet, capsule)"
                      value={newMedication.form ?? ''}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ingredient:</label>
                    <input 
                      type="text" 
                      name="ingredient"
                      className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                      placeholder="Enter active ingredient"
                      value={newMedication.ingredient}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>
                
                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Add Medication
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
};

export default Stock_Management;