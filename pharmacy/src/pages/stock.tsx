import { useState, useEffect } from 'react';
import { 
  FaTablets, 
  FaCapsules, 
  FaSyringe, 
  FaFlask, 
  FaPrescriptionBottleAlt, 
  FaPills, 
  FaBandAid, 
  FaProcedures,
  FaSearch,
  FaFilter
} from 'react-icons/fa';
import { MdDelete, MdEdit, MdInfo } from 'react-icons/md';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';
import type { StockItem, Medication, StockFilterOptions } from '../types/Pharmacy';

interface Notification {
  type: string;
  sendTo: {
    all: boolean;
    special: Record<string, never>;
  };
  viewedBy: Record<string, never>;
  origin: {
    originName: string;
    priority: string;
    timeStamp: string;
  };
  message: {
    senderUID: string;
    text: string;
    comment: boolean;
  };
  createdAt: string;
}

const Stock = () => {
  const [stockData, setStockData] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const itemsPerPage = 10;

  const [filters, setFilters] = useState<StockFilterOptions>({
    searchTerm: '',
    status: 'all',
    form: 'all',
    expiringWithin: 'all',
    quantityThreshold: 'all'
  });

  // Fetch stock data and medication details
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch stock data
        const stockResponse = await fetch('http://localhost:5000/api/stock');
        if (!stockResponse.ok) {
          throw new Error(`Failed to fetch stock data: ${stockResponse.status}`);
        }
        const stockItems: StockItem[] = await stockResponse.json();

        // Fetch medication details for each stock item
        const stockWithMedication = await Promise.all(
          stockItems.map(async (item) => {
            try {
              const medResponse = await fetch(`http://localhost:5000/api/medication/${item.medicationId}`);
              if (!medResponse.ok) {
                console.error(`Failed to fetch medication ${item.medicationId}: ${medResponse.status}`);
                return item; // Return item without medication details
              }
              const medication: Medication = await medResponse.json();
              return { ...item, medication };
            } catch (medErr) {
              console.error(`Error fetching medication ${item.medicationId}:`, medErr);
              return item; // Return item without medication details
            }
          })
        );

        setStockData(stockWithMedication);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        setError(errorMessage);
        toast.error(`Error loading stock data: ${errorMessage}`);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Handle discard/delete medication and post notification
  const handleDiscard = async (stockId: string) => {
    if (!window.confirm('Are you sure you want to discard this medication?')) {
      return;
    }

    try {
      // First delete the stock item
      const deleteResponse = await fetch(`http://localhost:5000/api/stock/${stockId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ deletedBy: "system" })
      });

      if (!deleteResponse.ok) {
        throw new Error(`Failed to delete stock item: ${deleteResponse.status}`);
      }
      
      // If delete was successful, send notification
      const notificationData: Notification = {
        type: "systemAlert",
        sendTo: {
          all: true,
          special: {}
        },
        viewedBy: {},
        origin: {
          originName: `Items removed from stock|${stockId}`,
          priority: "normal",
          timeStamp: new Date().toISOString()
        },
        message: {
          senderUID: "System",
          text: `Medication with stock ID ${stockId} has been removed from inventory`,
          comment: true
        },
        createdAt: new Date().toISOString()
      };

      await fetch('http://localhost:5000/api/notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(notificationData)
      });

      // Remove the item from local state
      setStockData(prev => prev.filter(item => item.stockId !== stockId));
      toast.success('Medication discarded successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to discard medication';
      setError(errorMessage);
      toast.error(errorMessage);
    }
  };

  // Calculate days until expiry
  const getDaysLeft = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Get icon for medication form
  const getFormIcon = (form: Medication['form']) => {
    const iconProps = { className: "text-xl mr-2" };
    switch (form?.toLowerCase()) {
      case 'tablet': return <FaTablets {...iconProps} style={{ color: '#3b82f6' }} />;
      case 'capsule': return <FaCapsules {...iconProps} style={{ color: '#ef4444' }} />;
      case 'injection': return <FaSyringe {...iconProps} style={{ color: '#10b981' }} />;
      case 'cream': return <FaPrescriptionBottleAlt {...iconProps} style={{ color: '#f59e0b' }} />;
      case 'syrup': return <FaFlask {...iconProps} style={{ color: '#8b5cf6' }} />;
      case 'ointment': return <FaPrescriptionBottleAlt {...iconProps} style={{ color: '#ec4899' }} />;
      case 'patch': return <FaBandAid {...iconProps} style={{ color: '#6366f1' }} />;
      case 'suppository': return <FaProcedures {...iconProps} style={{ color: '#14b8a6' }} />;
      case 'solution': return <FaFlask {...iconProps} style={{ color: '#f97316' }} />;
      default: return <FaPills {...iconProps} style={{ color: '#6b7280' }} />;
    }
  };

  // Filter stock data based on filters
  const filteredData = stockData.filter(item => {
    // Search term filter
    const matchesSearch = filters.searchTerm === '' || 
      (item.medication?.ingredient && item.medication.ingredient.toLowerCase().includes(filters.searchTerm.toLowerCase())) ||
      item.batchNumber.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
      (item.medication?.manufacturer && item.medication.manufacturer.toLowerCase().includes(filters.searchTerm.toLowerCase()));

    // Status filter
    const matchesStatus = filters.status === 'all' || 
      (filters.status === 'expired' ? getDaysLeft(item.expiryDate) <= 0 : item.status === filters.status);

    // Form filter
    const matchesForm = filters.form === 'all' || 
      (filters.form && item.medication?.form && item.medication.form.toLowerCase() === filters.form.toLowerCase());

    // Expiring within filter
    const matchesExpiry = filters.expiringWithin === 'all' || 
      (getDaysLeft(item.expiryDate) > 0 && getDaysLeft(item.expiryDate) <= filters.expiringWithin);

    // Quantity threshold filter
    const matchesQuantity = filters.quantityThreshold === 'all' || 
      item.quantity <= filters.quantityThreshold;

    return matchesSearch && matchesStatus && matchesForm && matchesExpiry && matchesQuantity;
  });

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"
        />
      </div>
    );
  }

  return (
    <div className="flex-1 bg-gray-50 p-6">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Stock Management</h2>
            <p className="text-sm text-gray-500">
              {filteredData.length} items found ({stockData.length} total)
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center px-4 py-2 bg-white border border-gray-200 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <FaFilter className="mr-2" />
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </motion.button>
        </div>
        
        {/* Search and Filters */}
        <div className="bg-white p-6 rounded-xl shadow-md mb-6">
          <div className="mb-4">
            <div className="relative max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FaSearch className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="Search by medication, batch, manufacturer..."
                value={filters.searchTerm}
                onChange={(e) => setFilters({...filters, searchTerm: e.target.value})}
              />
            </div>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-gray-200"
              >
                {/* Status Filter */}
                <div>
                  <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    id="status"
                    className="block w-full pl-3 pr-10 py-2 text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    value={filters.status}
                    onChange={(e) => setFilters({...filters, status: e.target.value as StockFilterOptions['status']})}
                  >
                    <option value="all">All Statuses</option>
                    <option value="available">Available</option>
                    <option value="unavailable">Unavailable</option>
                    <option value="expired">Expired</option>
                    <option value="discarded">Discarded</option>
                  </select>
                </div>

                {/* Form Filter */}
                <div>
                  <label htmlFor="form" className="block text-sm font-medium text-gray-700 mb-1">
                    Form
                  </label>
                  <select
                    id="form"
                    className="block w-full pl-3 pr-10 py-2 text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    value={filters.form ?? ''}
                    onChange={(e) => setFilters({...filters, form: e.target.value as StockFilterOptions['form']})}
                  >
                    <option value="all">All Forms</option>
                    <option value="tablet">Tablet</option>
                    <option value="capsule">Capsule</option>
                    <option value="injection">Injection</option>
                    <option value="cream">Cream</option>
                    <option value="syrup">Syrup</option>
                    <option value="ointment">Ointment</option>
                    <option value="patch">Patch</option>
                    <option value="suppository">Suppository</option>
                    <option value="solution">Solution</option>
                  </select>
                </div>

                {/* Expiring Within Filter */}
                <div>
                  <label htmlFor="expiringWithin" className="block text-sm font-medium text-gray-700 mb-1">
                    Expiring Within
                  </label>
                  <select
                    id="expiringWithin"
                    className="block w-full pl-3 pr-10 py-2 text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    value={filters.expiringWithin}
                    onChange={(e) => setFilters({
                      ...filters, 
                      expiringWithin: e.target.value === 'all' ? 'all' : Number(e.target.value)
                    })}
                  >
                    <option value="all">Any Time</option>
                    <option value="30">30 Days</option>
                    <option value="60">60 Days</option>
                    <option value="90">90 Days</option>
                    <option value="0">Already Expired</option>
                  </select>
                </div>

                {/* Quantity Threshold Filter */}
                <div>
                  <label htmlFor="quantityThreshold" className="block text-sm font-medium text-gray-700 mb-1">
                    Low Quantity (≤)
                  </label>
                  <select
                    id="quantityThreshold"
                    className="block w-full pl-3 pr-10 py-2 text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    value={filters.quantityThreshold}
                    onChange={(e) => setFilters({
                      ...filters, 
                      quantityThreshold: e.target.value === 'all' ? 'all' : Number(e.target.value)
                    })}
                  >
                    <option value="all">Any Quantity</option>
                    <option value="10">10</option>
                    <option value="20">20</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                  </select>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Error Display */}
      {error && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-lg shadow-sm"
          role="alert"
        >
          <div className="flex items-center">
            <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <strong className="font-bold">Error: </strong>
            <span className="block sm:inline ml-1">{error}</span>
          </div>
        </motion.div>
      )}

      {/* Stock Table */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-white rounded-xl shadow-md overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Medication
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Form
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Batch No
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Expiry Date
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Quantity
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentItems.length > 0 ? (
                currentItems.map((item) => {
                  const daysLeft = getDaysLeft(item.expiryDate);
                  const isExpired = daysLeft <= 0;
                  const isExpiringSoon = daysLeft > 0 && daysLeft <= 30;
                  const isLowQuantity = item.quantity <= 20;
                  
                  return (
                    <motion.tr 
                      key={item.stockId}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      whileHover={{ backgroundColor: 'rgba(243, 244, 246, 0.5)' }}
                      className="transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {item.medication?.ingredient || 'Unknown Medication'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {item.medication?.manufacturer || 'Unknown Manufacturer'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {item.medication ? getFormIcon(item.medication.form) : <FaPills className="text-xl mr-2 text-gray-500" />}
                          <div className="text-sm text-gray-500 capitalize">
                            {(item.medication?.form ? item.medication.form.toLowerCase() : 'Unknown')}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">
                        {item.batchNumber}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="text-sm text-gray-900">
                            {new Date(item.expiryDate).toLocaleDateString()}
                          </div>
                          {!isExpired && (
                            <div className="ml-2 text-xs text-gray-500">
                              ({daysLeft} days)
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap space-x-1">
                        <span className={`text-sm ${isLowQuantity ? 'text-yellow-600 font-semibold' : 'text-gray-500'}`}>
                          {item.quantity}
                        </span>
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                          ${isExpired ? 'bg-red-100 text-red-800' : 
                            isExpiringSoon ? 'bg-yellow-100 text-yellow-800' : 
                            item.status === 'available' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {isExpired ? 'Expired' : 
                           isExpiringSoon ? 'Expiring Soon' : 
                           item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                        <button
                          className="text-blue-600 hover:text-blue-800 p-1 rounded-full hover:bg-blue-50"
                          title="View details"
                        >
                          <MdInfo size={18} />
                        </button>
                        <button
                          className="text-gray-600 hover:text-gray-800 p-1 rounded-full hover:bg-gray-50"
                          title="Edit"
                        >
                          <MdEdit size={18} />
                        </button>
                        <button 
                          onClick={() => handleDiscard(item.stockId)}
                          className="text-red-600 hover:text-red-800 p-1 rounded-full hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Discard medication"
                          disabled={item.status === 'discarded'}
                        >
                          <MdDelete size={18} />
                        </button>
                      </td>
                    </motion.tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-sm text-gray-500">
                    {stockData.length === 0 ? 'No stock items available' : 'No items found matching your filters'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredData.length > itemsPerPage && (
          <div className="bg-white px-6 py-4 flex flex-col sm:flex-row items-center justify-between border-t border-gray-200">
            <div className="mb-4 sm:mb-0">
              <p className="text-sm text-gray-700">
                Showing <span className="font-medium">{indexOfFirstItem + 1}</span> to{' '}
                <span className="font-medium">
                  {Math.min(indexOfLastItem, filteredData.length)}
                </span>{' '}
                of <span className="font-medium">{filteredData.length}</span> items
              </p>
            </div>
            
            <nav className="flex items-center space-x-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className={`px-4 py-2 rounded-lg border ${currentPage === 1 ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}
              >
                Previous
              </motion.button>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <motion.button
                  key={page}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setCurrentPage(page)}
                  className={`px-4 py-2 rounded-lg border ${currentPage === page ? 'bg-blue-50 border-blue-500 text-blue-600' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                >
                  {page}
                </motion.button>
              ))}
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className={`px-4 py-2 rounded-lg border ${currentPage === totalPages ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}
              >
                Next
              </motion.button>
            </nav>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Stock;