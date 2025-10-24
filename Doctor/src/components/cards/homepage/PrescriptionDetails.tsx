import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Dropdown } from '../../../components/ui/dropdown/Dropdown';
import { DropdownItem } from '../../../components/ui/dropdown/DropdownItem';

type DashboardContext = {
  practitioner: {
    identifier: string;
    practitionerId: string;
    [key: string]: unknown;
  };
};

type MedicationRequest = {
  requestId: string;
  identifier: string;
  status: string;
  intent: string;
  patientId: string;
  authoredOn: string;
  requesterId: string;
  dosageInstruction: string;
  dispenseRequestQuantity: number;
  isActive: number;
  createdBy: string;
  createdDate: string;
  updatedBy: string | null;
  updatedDate: string | null;
  deletedBy: string | null;
  deletedDate: string | null;
};

type Patient = {
  patientId: string;
  name: string;
  [key: string]: unknown;
};

const StatusBadge = ({ status }: { status: string }) => {
  const statusConfig = {
    active: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-100' },
    completed: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-100' },
    cancelled: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-100' },
    draft: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-100' },
    processing: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-100' }
  };

  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;

  return (
    <span 
      className={`px-2 py-1 inline-flex items-center text-xs leading-4 font-medium rounded-full border ${config.bg} ${config.text} ${config.border}`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

const formatDosageInstructions = (instruction: string) => {
  if (!instruction) return 'Take as directed';
  
  if (instruction.startsWith('[') && instruction.endsWith(']') && instruction.includes('&&')) {
    const cleanInstruction = instruction.slice(1, -1);
    return cleanInstruction.split('&&').map((item, index) => 
      index === 0 ? item : item.charAt(0).toLowerCase() + item.slice(1)
    ).join('. ');
  }
  
  return instruction.split('|')[0] || 'Take as directed';
};

const Home = () => {
  const { practitioner } = useOutletContext<DashboardContext>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requests, setRequests] = useState<MedicationRequest[]>([]);
  const [patients, setPatients] = useState<Record<string, Patient>>({});
  const [tabValue, setTabValue] = useState('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);

  const statusOptions = [
    { value: 'all', label: 'All Requests' },
    { value: 'active', label: 'Active' },
    { value: 'draft', label: 'Drafts' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
        
        const response = await fetch(`${serverUrl}/api/med-req/r/${practitioner.practitionerId}`);
        if (!response.ok) throw new Error('Failed to fetch medication requests');
        const data = await response.json();
        setRequests(data);

        const uniquePatientIds = Array.from(new Set(data.map((req: MedicationRequest) => req.patientId))) as string[];
        const patientsData: Record<string, Patient> = {};
        
        await Promise.all(uniquePatientIds.map(async (patientId) => {
          const patientResponse = await fetch(`${serverUrl}/api/patient/${patientId}`);
          if (patientResponse.ok) {
            const patient = await patientResponse.json();
            patientsData[patientId] = patient;
          }
        }));

        setPatients(patientsData);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [practitioner.identifier, practitioner.practitionerId]);

  const handleTabChange = (newValue: string) => {
    setTabValue(newValue);
    setPage(0);
  };

  const handleChangePage = (newPage: number) => {
    setPage(newPage);
  };




  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
    setPage(0);
  };

  const clearSearch = () => {
    setSearchTerm('');
    setPage(0);
  };

  const filteredRequests = requests.filter(request => {
    let matchesTab = true;
    if (tabValue !== 'all') matchesTab = request.status === tabValue;
    
    const matchesSearch = searchTerm === '' || 
      request.identifier.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.status.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (patients[request.patientId]?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.dosageInstruction.toLowerCase().includes(searchTerm.toLowerCase()));

    return matchesTab && matchesSearch;
  });

  const emptyRows = page > 0 ? Math.max(0, (1 + page) * rowsPerPage - filteredRequests.length) : 0;

  const visibleRequests = filteredRequests.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const getPatientName = (patientId: string) => {
    return patients[patientId]?.name || `${patientId.slice(0, 8)}...`;
  };

  if (loading) {
    return (
      <div className="animate-pulse w-full h-full relative items-center justify-center">
        <div className="rounded-2xl bg-gray-200/50 backdrop-blur-md border border-gray-300/30 p-6">
          <div className="flex flex-col h-full space-y-6">
            {/* Header section */}
            <div className="space-y-2">
              <div className="h-6 w-3/4 bg-gray-300 rounded"></div>
              <div className="flex items-center space-x-4">
                <div className="h-4 w-20 bg-gray-300 rounded"></div>
                <div className="h-4 w-24 bg-gray-300 rounded"></div>
              </div>
            </div>

            <div className="h-px bg-gray-300"></div>

            {/* Days of week */}
            <div className="grid grid-cols-7 gap-2">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                <div key={day} className="text-center space-y-2">
                  <div className="h-4 w-full bg-gray-300 rounded"></div>
                  <div className="h-6 w-full bg-gray-300 rounded"></div>
                </div>
              ))}
            </div>

            <div className="h-px bg-gray-300"></div>

            {/* Chart area */}
            <div className="space-y-2">
              <div className="h-4 w-1/3 bg-gray-300 rounded"></div>
              <div className="h-40 bg-gray-300/50 rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border-l-4 border-red-500 rounded-md shadow-sm">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error loading data</h3>
            <div className="mt-2 text-sm text-red-700">
              <p>{error}</p>
            </div>
            <div className="mt-4">
              <button
                onClick={() => window.location.reload()}
                className="text-sm font-medium text-red-700 hover:text-red-600 focus:outline-none"
              >
                <span aria-hidden="true">&rarr;</span> Try again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2 px-2 py-2" style={{
      backgroundImage: "url('https://www.heropatterns.com/static/svg/xs-light.svg')",
      backgroundBlendMode: "multiply",
      backgroundColor: "rgba(231, 231, 231, 0.98)"
    }}>
      <div className="rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        {/* Header with search and filters */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50/50">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-semibold text-gray-800 mb-2 flex items-center">
                <svg className="w-5 h-5 text-indigo-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                </svg>
                My Prescription Requests
              </h2>
              <div className="relative max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  id="search"
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all duration-200"
                  placeholder="Search requests by ID, patient or status..."
                  value={searchTerm}
                  onChange={handleSearchChange}
                />
                {searchTerm && (
                  <button
                    onClick={clearSearch}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    <svg className="h-5 w-5 text-gray-400 hover:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="relative w-48">
                <label htmlFor="status" className="sr-only">Filter by Status</label>
                <button 
                  id="status"
                  className="block w-full pl-3 pr-10 py-2 text-left text-sm border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white transition-all duration-200 hover:border-gray-400"
                  onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
                >
                  <div className="flex items-center justify-between">
                    <span>{statusOptions.find(opt => opt.value === tabValue)?.label}</span>
                    <svg className="h-5 w-5 text-gray-400 transition-transform" style={{ transform: isStatusDropdownOpen ? 'rotate(180deg)' : '' }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 010 1.414L4.414 10l.879.879a1 1 0 01-1.414 1.414l-2.828-2.828a1 1 0 010-1.414l2.828-2.828a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                </button>
                
                <Dropdown 
                  isOpen={isStatusDropdownOpen} 
                  onClose={() => setIsStatusDropdownOpen(false)}
                  className="w-full mt-1 shadow-lg rounded-lg py-1 bg-white border border-gray-200 animate-fade-in"
                >
                  {statusOptions.map(option => (
                    <DropdownItem
                      key={option.value}
                      onClick={() => {
                        handleTabChange(option.value);
                        setIsStatusDropdownOpen(false);
                      }}
                      className={`px-4 py-2 text-sm flex items-center transition-colors ${option.value === tabValue ? "bg-blue-50 text-blue-700" : "text-gray-700 hover:bg-gray-100"}`}
                    >
                      {option.value === tabValue && (
                        <svg className="w-4 h-4 mr-2 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0L8 10.586l-4.293-4.293a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                      {option.label}
                      {option.value !== 'all' && (
                        <span className="ml-auto text-xs text-gray-500">
                          ({requests.filter(r => r.status === option.value).length})
                        </span>
                      )}
                    </DropdownItem>
                  ))}
                </Dropdown>
              </div>
            </div>
          </div>
        </div>
        
        {/* Main Table Container */}
        <div className="relative overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="relative overflow-auto max-h-[calc(100vh-200px)] rounded-lg border border-gray-200 shadow-sm">
            {/* Background SVG grid effect */}
            <div className="absolute inset-0 overflow-hidden opacity-50 pointer-events-none z-0">
              <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
                <pattern id="grid-pattern" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="0.5" />
                </pattern>
                <rect width="100%" height="100%" fill="url(#grid-pattern)" />
              </svg>
            </div>

            {/* Table */}
            <div className="relative">
              <table className="min-w-full table-auto text-sm text-left relative z-10 bg-white bg-opacity-90 backdrop-blur-md">
                <thead className="sticky top-0 z-20 backdrop-blur-sm bg-gray-50/80 border-b border-gray-100">
                  <tr className="[&>th]:border-r [&>th]:border-gray-100 last:[&>th]:border-r-0">
                    {['Request ID', 'Patient', 'Status', 'Date', 'Quantity', 'Instructions', ''].map((header, i) => (
                      <th
                        key={i}
                        className={`px-5 py-3.5 text-xs font-medium text-gray-500 uppercase tracking-wider ${i === 6 ? 'text-right' : 'text-left'}`}
                      >
                        {header && (
                          <div className="flex items-center space-x-2">
                            <span>{header}</span>
                          </div>
                        )}
                        {!header && <span className="sr-only">Actions</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <AnimatePresence>
                    {visibleRequests.map((request) => (
                      <motion.tr
                        key={request.requestId}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                        className="hover:bg-gray-50 group relative"
                      >
                        <td className="px-5 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {request.identifier}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center">
                            <div className="h-9 w-9 rounded-md bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center shadow-inner border border-blue-100">
                              <span className="text-sm font-medium text-blue-600">
                                {getPatientName(request.patientId).split(' ').map(n => n[0]).join('')}
                              </span>
                            </div>
                            <div className="ml-4">
                              <p className="text-sm font-medium text-gray-900">
                                {getPatientName(request.patientId)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={request.status} />
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {new Date(request.authoredOn).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {request.dispenseRequestQuantity}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-sm text-gray-900">
                            {formatDosageInstructions(request.dosageInstruction)}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            className="inline-flex items-center px-2.5 py-1.5 border border-gray-200 shadow-xs text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-500 transition-all duration-150"
                          >
                            View
                            <svg className="ml-1.5 -mr-0.5 h-3.5 w-3.5 text-gray-400 group-hover:text-blue-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                  {emptyRows > 0 && (
                    <tr style={{ height: 53 * emptyRows }}>
                      <td colSpan={7} />
                    </tr>
                  )}
                  {filteredRequests.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-4 text-center text-sm text-gray-500">
                        No requests found matching your criteria
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="px-5 py-3.5 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between">
            <div className="flex-1 flex justify-between sm:hidden">
              <button 
                onClick={() => handleChangePage(page - 1)}
                disabled={page === 0}
                className="relative inline-flex items-center px-3 py-2 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
              >
                Previous
              </button>
              <button 
                onClick={() => handleChangePage(page + 1)}
                disabled={page >= Math.ceil(filteredRequests.length / rowsPerPage) - 1}
                className="ml-3 relative inline-flex items-center px-3 py-2 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-gray-700">
                  Showing <span className="font-medium">{page * rowsPerPage + 1}</span> to{' '}
                  <span className="font-medium">
                    {Math.min((page + 1) * rowsPerPage, filteredRequests.length)}
                  </span> of{' '}
                  <span className="font-medium">{filteredRequests.length}</span> results
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                  <button
                    onClick={() => handleChangePage(page - 1)}
                    disabled={page === 0}
                    className={`relative inline-flex items-center px-2 py-1.5 rounded-l-md border text-xs font-medium ${page === 0 ? 'bg-gray-100 border-gray-300 text-gray-400 cursor-not-allowed' : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'}`}
                  >
                    <span className="sr-only">Previous</span>
                    <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </button>
                  
                  {/* Page numbers */}
                  {Array.from({ length: Math.min(5, Math.ceil(filteredRequests.length / rowsPerPage)) }).map((_, i) => {
                    let pageNum;
                    const totalPages = Math.ceil(filteredRequests.length / rowsPerPage);
                    
                    if (totalPages <= 5) {
                      pageNum = i;
                    } else if (page <= 2) {
                      pageNum = i;
                    } else if (page >= totalPages - 3) {
                      pageNum = totalPages - 5 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => handleChangePage(pageNum)}
                        className={`relative inline-flex items-center px-3 py-1 border text-xs font-medium ${page === pageNum ? 'z-10 bg-blue-50 border-blue-500 text-blue-600' : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'}`}
                      >
                        {pageNum + 1}
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => handleChangePage(page + 1)}
                    disabled={page >= Math.ceil(filteredRequests.length / rowsPerPage) - 1}
                    className={`relative inline-flex items-center px-2 py-1.5 rounded-r-md border text-xs font-medium ${page >= Math.ceil(filteredRequests.length / rowsPerPage) - 1 ? 'bg-gray-100 border-gray-300 text-gray-400 cursor-not-allowed' : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'}`}
                  >
                    <span className="sr-only">Next</span>
                    <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                    </svg>
                  </button>
                </nav>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;