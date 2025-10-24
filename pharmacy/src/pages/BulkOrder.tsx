import { useState, useEffect, useMemo } from 'react';
import { 
  FaSearch, 
  FaFilter, 
  FaChevronUp, 
  FaChevronDown,
  FaBox,
  FaIndustry,
  FaSortAmountDown,
  FaSortAmountUp,
  FaShoppingCart,
  FaInfoCircle
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import type { Medication, Stock } from '../types/Pharmacy';
import React from 'react';

type CombinedMedication = Omit<Medication, 'status'> & {
  stock: number;
  batchNumber: string;
  expiryDate: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'No Stock';
};

const statusOptions = [
  { value: 'all', label: 'All Statuses', color: 'bg-gray-100 text-gray-800' },
  { value: 'In Stock', label: 'In Stock', color: 'bg-green-100 text-green-800' },
  { value: 'Low Stock', label: 'Low Stock', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'Out of Stock', label: 'Out of Stock', color: 'bg-red-100 text-red-800' },
  { value: 'No Stock', label: 'No Stock', color: 'bg-gray-100 text-gray-800' },
];

const StockManagementTable = () => {
  const navigate = useNavigate();
  const [medications, setMedications] = useState<Medication[]>([]);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{
    key: keyof CombinedMedication;
    direction: 'ascending' | 'descending';
  } | null>(null);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [selectedMeds, setSelectedMeds] = useState<string[]>([]);
  const itemsPerPage = 10;

  // Fetch medications and stock data
  useEffect(() => {
    const fetchData = async () => {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      try {
        setLoading(true);
        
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

        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Combine medication and stock data
  const combinedData: CombinedMedication[] = useMemo(() => medications.map(med => {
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
  }), [medications, stocks]);

  const requestSort = (key: keyof CombinedMedication) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig?.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
    setCurrentPage(1);
  };

  const getSortIcon = (key: keyof CombinedMedication) => {
    if (!sortConfig || sortConfig.key !== key) return <FaSortAmountDown className="text-gray-400 ml-1" />;
    return sortConfig.direction === 'ascending' 
      ? <FaSortAmountUp className="text-blue-500 ml-1" /> 
      : <FaSortAmountDown className="text-blue-500 ml-1" />;
  };

  const sortedData = useMemo(() => {
    const sortableItems = [...combinedData];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];

        if (aValue == null && bValue == null) return 0;
        if (aValue == null) return sortConfig.direction === 'ascending' ? 1 : -1;
        if (bValue == null) return sortConfig.direction === 'ascending' ? -1 : 1;

        if (aValue instanceof Date && bValue instanceof Date) {
          return sortConfig.direction === 'ascending'
            ? aValue.getTime() - bValue.getTime()
            : bValue.getTime() - aValue.getTime();
        }

        if (typeof aValue === 'string' && typeof bValue === 'string') {
          return sortConfig.direction === 'ascending'
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        }

        if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [combinedData, sortConfig]);

  const filteredMedications = sortedData.filter(med => {
    const matchesSearch = 
      med.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (med.ingredient ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (med.manufacturer ?? '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = selectedStatus === 'all' || med.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredMedications.length / itemsPerPage);
  const paginatedMedications = filteredMedications.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getStatusBadge = (status: string) => {
    const statusOption = statusOptions.find(opt => opt.value === status);
    return statusOption ? statusOption.color : 'bg-gray-100 text-gray-800';
  };

  const toggleRowExpand = (id: string) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const toggleMedSelection = (medicationId: string) => {
    setSelectedMeds(prev => {
      if (prev.includes(medicationId)) {
        return prev.filter(id => id !== medicationId);
      } else {
        return [...prev, medicationId];
      }
    });
  };

  const handleBulkOrder = () => {
    navigate('/dashboard/stock-management/bulk-order2', { 
      state: { 
        medicationIds: selectedMeds,
        medications: combinedData.filter(med => selectedMeds.includes(med.medicationId))
      } 
    });
  };

  if (loading) {
    return (
      <div className="flex-1 bg-gray-50 dark:bg-gray-800 p-6 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 bg-gray-50 dark:bg-gray-800 p-6">
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded relative">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-gray-50 dark:bg-gray-800 mt-1">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {/* Search and filter UI */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex-1">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FaSearch className="h-5 w-5 text-gray-400 dark:text-gray-500" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                placeholder="Search medications..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>
          
          <div className="flex gap-3 items-center">
            <div className="relative w-48">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FaFilter className="h-5 w-5 text-gray-400 dark:text-gray-500" />
              </div>
              <select
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setCurrentPage(1);
                }}
              >
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            {selectedMeds.length > 0 && (
              <button
                onClick={handleBulkOrder}
                className="flex items-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md shadow-sm transition-colors duration-200"
              >
                <FaShoppingCart className="mr-2" />
                Order Selected ({selectedMeds.length})
              </button>
            )}
          </div>
        </div>
        
        {/* Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Select
                </th>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                  onClick={() => requestSort('ingredient')}
                >
                  <div className="flex items-center">
                    <FaBox className="mr-2" />
                    Medication
                    {getSortIcon('ingredient')}
                  </div>
                </th>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                  onClick={() => requestSort('manufacturer')}
                >
                  <div className="flex items-center">
                    <FaIndustry className="mr-2" />
                    Manufacturer
                    {getSortIcon('manufacturer')}
                  </div>
                </th>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                  onClick={() => requestSort('stock')}
                >
                  <div className="flex items-center">
                    Stock
                    {getSortIcon('stock')}
                  </div>
                </th>
                <th 
                  scope="col" 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                  onClick={() => requestSort('status')}
                >
                  Status
                  {getSortIcon('status')}
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {paginatedMedications.length > 0 ? (
                paginatedMedications.map((med) => (
                  <React.Fragment key={med.medicationId}>
                    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={selectedMeds.includes(med.medicationId)}
                          onChange={() => toggleMedSelection(med.medicationId)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600"
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{med.ingredient}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{med.code}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{med.manufacturer}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">Form: {med.form}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{med.stock}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadge(med.status)}`}>
                          {med.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button 
                          onClick={() => navigate(`/dashboard/stock-management/order/${med.medicationId}`)}
                          className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                          <FaShoppingCart className="mr-1" />
                          Order
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button 
                          onClick={() => toggleRowExpand(med.medicationId)}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300"
                        >
                          {expandedRow === med.medicationId ? <FaChevronUp /> : <FaChevronDown />}
                        </button>
                      </td>
                    </tr>
                    {expandedRow === med.medicationId && (
                      <tr className="bg-gray-50 dark:bg-gray-700">
                        <td colSpan={7} className="px-6 py-4">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <p className="font-medium text-gray-500 dark:text-gray-400">Batch Number</p>
                              <p className="text-gray-900 dark:text-white">{med.batchNumber}</p>
                            </div>
                            <div>
                              <p className="font-medium text-gray-500 dark:text-gray-400">Expiry Date</p>
                              <p className="text-gray-900 dark:text-white">{med.expiryDate}</p>
                            </div>
                            <div>
                              <p className="font-medium text-gray-500 dark:text-gray-400">Last Ordered</p>
                              <p className="text-gray-900 dark:text-white">N/A</p>
                            </div>
                            <div>
                              <p className="font-medium text-gray-500 dark:text-gray-400">Reorder Level</p>
                              <p className="text-gray-900 dark:text-white">20</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center">
                    <div className="flex flex-col items-center justify-center py-8">
                      <FaInfoCircle className="h-12 w-12 text-gray-400 mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white">No medications found</h3>
                      <p className="text-gray-500 dark:text-gray-400 mt-1">
                        Try adjusting your search or filter criteria
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {filteredMedications.length > 0 && (
          <div className="bg-white dark:bg-gray-800 px-6 py-3 flex flex-col md:flex-row items-center justify-between border-t border-gray-200 dark:border-gray-700">
            <div className="mb-4 md:mb-0">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
                <span className="font-medium">
                  {Math.min(currentPage * itemsPerPage, filteredMedications.length)}
                </span> of <span className="font-medium">{filteredMedications.length}</span> results
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button 
                className={`px-4 py-2 border rounded-md text-sm font-medium ${
                  currentPage === 1 
                    ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed' 
                    : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600'
                }`}
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              >
                Previous
              </button>
              <div className="flex space-x-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      className={`px-4 py-2 border rounded-md text-sm font-medium ${
                        currentPage === pageNum 
                          ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-500 text-blue-600 dark:text-blue-300' 
                          : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600'
                      }`}
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              <button 
                className={`px-4 py-2 border rounded-md text-sm font-medium ${
                  currentPage >= totalPages 
                    ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed' 
                    : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600'
                }`}
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StockManagementTable;