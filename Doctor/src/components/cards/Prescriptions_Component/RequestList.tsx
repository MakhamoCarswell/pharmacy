import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaEye, 
  FaPlus, 
  FaPrescriptionBottleAlt, 
  FaPills, 
  FaSyringe, 
  FaCapsules,
  FaSearch,
  FaFilter,
  FaCheckCircle,
  FaSpinner,
  FaPen,
  FaTimesCircle
} from 'react-icons/fa';
import type { MedicationRequest, Patient } from "../../../types/Pharmacy";
import { Table, TableBody, TableRow, TableCell } from '../../../components/ui/table/index';

interface RequestListProps {
  requests?: MedicationRequest[];
  selectedRequest?: MedicationRequest | null;
  patient: Patient;
  onViewRequest: (request: MedicationRequest) => void;
}

const RequestList: React.FC<RequestListProps> = ({
  requests = [],
  selectedRequest = null,
  patient,
  onViewRequest,
}) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = React.useState('');

  const handleAddRequest = () => {
    navigate('/dashboard/add-medication-request', { 
      state: { 
        patientId: patient?.patientId,
        patientName: patient?.name
      } 
    });
  };

  const handleRowClick = (request: MedicationRequest) => {
    onViewRequest(request);
  };

  const getStatusBadge = (status?: string) => {
    if (!status) return 'bg-gray-100 text-gray-800';
    
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'active':
        return 'bg-green-50 text-green-700 border border-green-100';
      case 'completed':
        return 'bg-blue-50 text-blue-700 border border-blue-100';
      case 'cancelled':
      case 'canceled':
        return 'bg-red-50 text-red-700 border border-red-100';
      case 'draft':
        return 'bg-yellow-50 text-yellow-700 border border-yellow-100';
      case 'in_progress':
      case 'in-progress':
        return 'bg-purple-50 text-purple-700 border border-purple-100';
      case 'entered-in-error':
        return 'bg-gray-50 text-gray-700 border border-gray-100';
      default:
        return 'bg-gray-50 text-gray-700 border border-gray-100';
    }
  };

  const getStatusIcon = (status?: string) => {
    if (!status) return <FaPills className="text-gray-400" size={14} />;
    
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'active':
        return <FaPills className="text-green-500" size={14} />;
      case 'completed':
        return <FaCheckCircle className="text-blue-500" size={14} />;
      case 'cancelled':
      case 'canceled':
        return <FaTimesCircle className="text-red-500" size={14} />;
      case 'draft':
        return <FaPen className="text-yellow-500" size={14} />;
      case 'in_progress':
      case 'in-progress':
        return <FaSpinner className="text-purple-500 animate-spin" size={14} />;
      default:
        return <FaPills className="text-gray-400" size={14} />;
    }
  };

  const parseDosageInstruction = (instruction?: string) => {
    if (!instruction) {
      return {
        description: 'No instructions',
        form: 'Unknown',
        ingredient: 'Unknown',
        reference: null
      };
    }

    try {
      const parts = instruction.split('|');
      const mainPart = parts[0];
      const [description, form, ingredient] = mainPart.split(', ').map(s => s.trim());
      
      return {
        description: description || 'No description',
        form: form || 'Unknown',
        ingredient: ingredient || 'Unknown',
        reference: parts[1] || null
      };
    } catch {
      return {
        description: instruction,
        form: 'Unknown',
        ingredient: 'Unknown',
        reference: null
      };
    }
  };

  const getFormIcon = (form?: string) => {
    if (!form) return <FaPills className="text-blue-400" size={16} />;
    
    const formLower = form.toLowerCase();
    if (formLower.includes('injection') || formLower.includes('injectable')) {
      return <FaSyringe className="text-red-400" size={16} />;
    } else if (formLower.includes('capsule')) {
      return <FaCapsules className="text-green-400" size={16} />;
    } else if (formLower.includes('tablet') || formLower.includes('pill')) {
      return <FaPills className="text-blue-400" size={16} />;
    } else if (formLower.includes('cream') || formLower.includes('ointment')) {
      return <FaPrescriptionBottleAlt className="text-yellow-400" size={16} />;
    } else {
      return <FaPrescriptionBottleAlt className="text-gray-400" size={16} />;
    }
  };

  const filteredRequests = requests.filter(request => {
    if (!searchTerm) return true;
    const dosage = parseDosageInstruction(request?.dosageInstruction);
    return (
      dosage.ingredient?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      dosage.form?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.status?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.requestId?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // Count statuses for the footer
  const statusCounts = React.useMemo(() => {
    return requests.reduce((acc, request) => {
      const status = request?.status?.toLowerCase() || 'unknown';
      if (status === 'active') acc.active++;
      else if (status === 'completed') acc.completed++;
      else if (status === 'cancelled' || status === 'canceled') acc.canceled++;
      else if (status === 'draft') acc.draft++;
      else if (status === 'in_progress' || status === 'in-progress') acc.inProgress++;
      return acc;
    }, { active: 0, completed: 0, canceled: 0, draft: 0, inProgress: 0 });
  }, [requests]);

  return (
    <div className=" h-[calc(95vh-3rem)] rounded-xl shadow-sm overflow-hidden border border-gray-100 flex flex-col" 
    >
      {/* Header */}
     {<div className="p-4  flex flex-col gap-4 sticky top-0 z-10 bg-gradient-to-r from-blue-50/50 to-green-50/70"  
     >
        <div className="flex items-center justify-between ">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/50 bg-opacity-20 rounded-lg shadow-lg">
              <FaPrescriptionBottleAlt className="text-blue-600/50 " size={18} />
            </div>
            <div>
              <h2 className="text-xm font-semibold text-black tracking-wider">MED REQUESTS</h2>
              <p className="text-xs  text-gray-700 truncate max-w-[200px]" title={patient?.name}>
                {patient?.name || 'Unknown Patient'}
              </p>
            </div>
          </div>
          
          <button
            onClick={handleAddRequest}
            className="px-4 py-2 bg-white/50 text-blue-700 rounded-lg text-sm font-semibold hover:bg-blue-50 active:scale-[0.98] transition-all duration-200 flex items-center gap-2 shadow-sm hover:shadow-md"
          >
            <FaPlus /> New Request
          </button>
        </div>

        {/* Search and Filter */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <FaSearch className="text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search medications..."
            className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg bg-white bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            <button className="text-gray-400 hover:text-blue-500">
              <FaFilter size={14} />
            </button>
          </div>
        </div>
      </div>}

      {/* Requests List */}
      <div className="flex-1 overflow-y-auto" >
        {filteredRequests && filteredRequests.length > 0 ? (
          <Table className="min-w-full">
 
            
            <TableBody className="divide-y divide-gray-100">
              {filteredRequests.map((request) => {
                const dosage = parseDosageInstruction(request?.dosageInstruction);
                const isSelected = selectedRequest?.requestId === request?.requestId;

                return (
                  <TableRow
                    key={request?.requestId || Math.random().toString(36).substring(2, 9)}
                    className={`grid grid-cols-12 gap-2 px-6 py-3 items-center transition-all ${
                      isSelected
                        ? 'bg-blue-50/50 border-l-4 border-l-blue-500/50'
                        : 'hover:bg-gray-50 border-l-4 border-l-transparent'
                    }`}
                  >
                    {/* Medication Info */}
                    <TableCell 
                      className="col-span-8 flex items-center min-w-0 cursor-pointer group" 
                     
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className="flex-shrink-0 relative">
                          <div className="p-2 bg-gray-50 rounded-lg group-hover:bg-white">
                            {getFormIcon(dosage.form)}
                          </div>
                          <span
                            className={`absolute top-0 right-0 w-2.5 h-2.5 rounded-full ${
                              request?.status?.toLowerCase() === 'active' ? 'bg-green-500' : 
                              request?.status?.toLowerCase() === 'completed' ? 'bg-blue-500' : 
                              request?.status?.toLowerCase() === 'draft' ? 'bg-yellow-500' : 
                              request?.status?.toLowerCase() === 'in_progress' || request?.status?.toLowerCase() === 'in-progress' ? 'bg-purple-500' : 
                              request?.status?.toLowerCase() === 'cancelled' || request?.status?.toLowerCase() === 'canceled' ? 'bg-red-500' : 
                              'bg-gray-400'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {dosage.ingredient}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {dosage.form}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    {/* Status */}
                    <TableCell className="col-span-2 flex justify-center">
                      <div className="flex items-center gap-1">
                        {getStatusIcon(request?.status)}
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(request?.status)}`}
                        >
                          {request?.status ? request.status.replace(/_/g, ' ') : 'Unknown'}
                        </span>
                      </div>
                    </TableCell>

                    {/* View Action */}
                    <TableCell className="col-span-2 flex justify-end">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRowClick(request);
                        }}
                        className={`p-2 rounded-md transition-all ${
                          isSelected 
                            ? 'text-blue-600 bg-blue-100' 
                            : 'text-gray-400 hover:text-blue-600 hover:bg-blue-50'
                        }`}
                        title="View details"
                      >
                        <FaEye size={14} />
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center">
            <div className="max-w-xs">
              <div className="mx-auto h-20 w-20 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                <FaPrescriptionBottleAlt className="text-blue-400 text-2xl" />
              </div>
              <h3 className="mt-2 text-lg font-semibold text-gray-900">
                {searchTerm ? 'No matching requests' : 'No medication requests'}
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                {searchTerm 
                  ? 'Try adjusting your search or filter criteria'
                  : 'Get started by creating a new medication request'}
              </p>
              <div className="mt-6">
                <button
                  onClick={handleAddRequest}
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                >
                  <FaPlus className="-ml-1 mr-2 h-4 w-4" />
                  New Medication Request
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Stats */}
      {filteredRequests && filteredRequests.length > 0 && (
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 text-xs text-gray-500 flex justify-between items-center" 
        style={{
               backgroundImage: "url('data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h100v100H0z' fill='%23222'/%3E%3Cpath d='M0 0h1v1H0z' fill='%23333' transform='translate(0 0)'/%3E%3C/svg%3E')",
    backgroundBlendMode: "overlay",
    backgroundColor: "rgba(230, 230, 240, 0.95)",
    backgroundSize: "10px 10px"
             }}>
          <span>Showing {filteredRequests.length} of {requests.length} requests</span>
          <div className="flex items-center gap-3">
            {statusCounts.active > 0 && (
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-green-500"></span>
                <span>{statusCounts.active} Active</span>
              </div>
            )}
            {statusCounts.completed > 0 && (
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-blue-500"></span>
                <span>{statusCounts.completed} Completed</span>
              </div>
            )}
            {statusCounts.inProgress > 0 && (
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-purple-500"></span>
                <span>{statusCounts.inProgress} In Progress</span>
              </div>
            )}
            {statusCounts.draft > 0 && (
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-yellow-500"></span>
                <span>{statusCounts.draft} Draft</span>
              </div>
            )}
            {statusCounts.canceled > 0 && (
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-red-500"></span>
                <span>{statusCounts.canceled} Canceled</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default RequestList;