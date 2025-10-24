import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dropdown } from '../components/ui/dropdown/Dropdown';
import { DropdownItem } from '../components/ui/dropdown/DropdownItem';
//import { grainBackgrounds } from '../background/grainBackgrounds';
import type {
  MedicationDispense,
  Patient,
  Practitioner,
  MedicationRequest
} from '../types/Pharmacy';

const PatientInfoRotator = ({ dob, gender }: { dob: string; gender: string }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const infoItems = [
    `Gender: ${gender.charAt(0).toUpperCase() + gender.slice(1)}`,
    `DOB: ${dob}`
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setIsVisible(false);
      setTimeout(() => {
        setCurrentIndex(prev => (prev + 1) % infoItems.length);
        setIsVisible(true);
      }, 500);
    }, 5000);
    
    return () => clearInterval(interval);
  }, [infoItems.length]);

  return (
    <div className="text-sm text-gray-600 h-6 relative">
      <div 
        className={`transition-opacity duration-300 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
        style={{ height: '24px' }}
      >
        {infoItems[currentIndex]}
      </div>
    </div>
  );
};

const StatusBadge = ({ status, count }: { status: string; count: number }) => {
  const statusConfig = {
    active: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-100', short: 'A' },
    completed: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-100', short: 'C' },
    cancelled: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-100', short: 'X' },
    draft: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-100', short: 'D' },
    processing: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-100', short: 'P' }
  };

  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;

  return (
    <span 
      className={`px-2.5 py-1 inline-flex items-center text-xs leading-4 font-medium rounded-full border ${config.bg} ${config.text} ${config.border}`}
      title={`${count} ${status} prescriptions`}
    >
      <span className="font-bold mr-1">{count}</span>
      {config.short}
    </span>
  );
};


const StatusDistributionChart = ({ data }: { data: { status: string; count: number; color: string }[] }) => {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  
  return (
    <div 
      className="shadow-sm h-fit bg-gradient-to-r from-green-50/40 to-blue-50/70 dark:bg-gray-800 rounded-xl overflow-hidden p-5 border border-gray-200/50"
     
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full opacity-20 -mr-16 -mt-16"></div>
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-50 rounded-full opacity-20 -ml-12 -mb-12"></div>
      
      <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
        <svg className="w-5 h-5 text-blue-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l2.293 2.293a1 1 0 001.414-1.414L12.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
        </svg>
        Prescription Status Distribution
      </h3>
      
      <div className="space-y-4 relative z-10">
        {data.map((item) => (
          <div key={item.status} className="flex items-center group">
            <div className="w-28 text-sm font-medium text-gray-600 capitalize transition-colors group-hover:text-gray-800">
              {item.status}
            </div>
            <div className="flex-1 mx-3">
              <div className="w-full bg-gray-100 rounded-full h-2.5 shadow-inner overflow-hidden">
                <div 
                  className={`h-2.5 rounded-full ${item.color} transition-all duration-1000 ease-out`} 
                  style={{ 
                    width: `${(item.count / total) * 100}%`,
                    backgroundImage: item.status === 'completed' 
                      ? 'linear-gradient(to right, #10B981, #3B82F6)'
                      : item.status === 'pending'
                      ? 'linear-gradient(to right, #F59E0B, #F97316)'
                      : 'linear-gradient(to right, #EF4444, #F97316)'
                  }}
                ></div>
              </div>
            </div>
            <div className="w-12 text-right">
              <span className="inline-block px-2 py-1 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 group-hover:bg-blue-100 transition-colors">
                {Math.round((item.count / total) * 100)}%
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 pt-4 border-t border-gray-100 flex justify-between items-center">
        <div className="text-sm text-gray-500">
          <span className="font-medium text-gray-700">{total}</span> total prescriptions
        </div>
        <div className="text-xs text-gray-400">
          Updated {new Date().toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
};

const Prescriptions = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [dispenses, setDispenses] = useState<MedicationDispense[]>([]);
  const [prescriptions, setPrescriptions] = useState<MedicationRequest[]>([]);
  const [, setPractitioners] = useState<Practitioner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig] = useState<{key: string; direction: 'ascending' | 'descending'} | null>(null);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
 
  const itemsPerPage = 10;

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'active', label: 'Active' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'draft', label: 'Draft' },
  ];

  useEffect(() => {
    const fetchData = async () => {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      try {
        const [patientsResponse, medDisResponse, practitionersResponse, prescriptionsResponse] = await Promise.all([
          fetch(`${serverUrl}/api/patient`),
          fetch(`${serverUrl}/api/med-dis`),
          fetch(`${serverUrl}/api/practitioner`),
          fetch(`${serverUrl}/api/med-req`)
        ]);

        if (!patientsResponse.ok) throw new Error('Failed to fetch patients');
        if (!medDisResponse.ok) throw new Error('Failed to fetch medication dispenses');
        if (!practitionersResponse.ok) throw new Error('Failed to fetch practitioners');
        if (!prescriptionsResponse.ok) throw new Error('Failed to fetch prescriptions');

        const [patientsData, dispensesData, practitionersData, prescriptionsData] = await Promise.all([
          patientsResponse.json(),
          medDisResponse.json(),
          practitionersResponse.json(),
          prescriptionsResponse.json()
        ]);

        setPatients(patientsData);
        setDispenses(dispensesData);
        setPractitioners(practitionersData);
        setPrescriptions(prescriptionsData);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Calculate statistics
  //const totalPatients = patients.length;
 // const activePatients = patients.filter(p => p.isActive).length;
  //const totalPrescriptions = prescriptions.length;
  //const prescriptionsLastMonth = Math.round(totalPrescriptions * 0.85); // Simulated data
 // const prescriptionTrend = ((totalPrescriptions - prescriptionsLastMonth) / prescriptionsLastMonth) * 100;
  
  const statusDistribution = [
    { status: 'active', count: prescriptions.filter(p => p.status.toLowerCase() === 'active').length, color: 'bg-blue-500' },
    { status: 'completed', count: prescriptions.filter(p => p.status.toLowerCase() === 'completed').length, color: 'bg-purple-500' },
    { status: 'cancelled', count: prescriptions.filter(p => p.status.toLowerCase() === 'cancelled').length, color: 'bg-red-500' },
    { status: 'draft', count: prescriptions.filter(p => p.status.toLowerCase() === 'draft').length, color: 'bg-gray-500' },
  ];

  // Group prescriptions by patient ID
  const prescriptionsByPatient = prescriptions.reduce((acc, prescription) => {
    if (!acc[prescription.patientId]) {
      acc[prescription.patientId] = [];
    }
    acc[prescription.patientId].push(prescription);
    return acc;
  }, {} as Record<string, MedicationRequest[]>);

  // Group dispenses by patient ID
  const dispensesByPatient = dispenses.reduce((acc, dispense) => {
    if (!acc[dispense.patientId]) {
      acc[dispense.patientId] = [];
    }
    acc[dispense.patientId].push(dispense);
    return acc;
  }, {} as Record<string, MedicationDispense[]>);

  // Map status to our display status
  const mapPrescriptionStatus = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'active';
      case 'completed':
        return 'completed';
      case 'cancelled':
        return 'cancelled';
      case 'draft':
        return 'draft';
      default:
        return 'active';
    }
  };

  const mapDispenseStatus = (status: string) => {
    switch (status.toLowerCase()) {
      case 'in-progress':
      case 'preparation':
        return 'processing';
      case 'completed':
        return 'completed';
      case 'cancelled':
        return 'cancelled';
      default:
        return 'processing';
    }
  };

  // Process patient data with their prescriptions and dispenses
  const processedPatients = patients.map(patient => {
    const patientPrescriptions = prescriptionsByPatient[patient.patientId] || [];
    const patientDispenses = dispensesByPatient[patient.patientId] || [];
    
    const totalPrescriptions = patientPrescriptions.length;
    
    const prescriptionStatusCounts = patientPrescriptions.reduce((acc, p) => {
      const status = mapPrescriptionStatus(p.status);
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const dispenseStatusCounts = patientDispenses.reduce((acc, d) => {
      const status = mapDispenseStatus(d.status);
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Get latest prescription date
    const latestPrescription = patientPrescriptions.length > 0 ? 
      new Date(Math.max(...patientPrescriptions.map(p => new Date(p.authoredOn).getTime())))
        .toLocaleDateString() : 'None';

    // Get latest dispense date
    const latestDispense = patientDispenses.length > 0 ? 
      new Date(Math.max(...patientDispenses.map(d => new Date(d.whenPrepared).getTime())))
        .toLocaleDateString() : 'None';

    return {
      patient: {
        id: patient.patientId,
        identifier: patient.identifier,
        name: patient.name,
        shortName: patient.name.length > 10 ? `${patient.name.slice(0, 10)}...` : patient.name,
        dob: new Date(patient.birthDate).toLocaleDateString(),
        gender: patient.gender,
        isActive: patient.isActive
      },
      totalPrescriptions,
      prescriptionStatusCounts,
      dispenseStatusCounts,
      latestPrescription,
      latestDispense
    };
  });



  // Apply sorting
  const sortedPatients = [...processedPatients];
  if (sortConfig) {
    sortedPatients.sort((a, b) => {
      let aValue: unknown, bValue: unknown;

      if (sortConfig.key === 'name') {
        aValue = a.patient.name;
        bValue = b.patient.name;
      } else if (sortConfig.key === 'total') {
        aValue = a.totalPrescriptions;
        bValue = b.totalPrescriptions;
      } else if (sortConfig.key === 'latest') {
        aValue = a.latestPrescription;
        bValue = b.latestPrescription;
      } else {
        return 0;
      }

      if ((aValue as string | number) < (bValue as string | number)) {
        return sortConfig.direction === 'ascending' ? -1 : 1;
      }
      if ((aValue as string | number) > (bValue as string | number)) {
        return sortConfig.direction === 'ascending' ? 1 : -1;
      }
      return 0;
    });
  }

  // Filter patients based on search term
  const filteredPatients = sortedPatients.filter(patient => {
    const matchesSearch = 
      patient.patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.patient.identifier.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (selectedStatus === 'all') return matchesSearch;
    return matchesSearch && patient.prescriptionStatusCounts[selectedStatus] > 0;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredPatients.length / itemsPerPage);
  const paginatedPatients = filteredPatients.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="animate-pulse w-full h-full relative items-center justify-center">
        <div className="rounded-2xl bg-gray-200/50 dark:bg-gray-700/50 backdrop-blur-md border border-gray-300/30 dark:border-gray-600/30 p-6">
          <div className="flex flex-col h-full space-y-6">
            {/* Header section */}
            <div className="space-y-2">
              <div className="h-6 w-3/4 bg-gray-300 dark:bg-gray-600 rounded"></div>
              <div className="flex items-center space-x-4">
                <div className="h-4 w-20 bg-gray-300 dark:bg-gray-600 rounded"></div>
                <div className="h-4 w-24 bg-gray-300 dark:bg-gray-600 rounded"></div>
              </div>
            </div>

            <div className="h-px bg-gray-300 dark:bg-gray-600"></div>

            {/* Days of week */}
            <div className="grid grid-cols-7 gap-2">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                <div key={day} className="text-center space-y-2">
                  <div className="h-4 w-full bg-gray-300 dark:bg-gray-600 rounded"></div>
                  <div className="h-6 w-full bg-gray-300 dark:bg-gray-600 rounded"></div>
                </div>
              ))}
            </div>

            <div className="h-px bg-gray-300 dark:bg-gray-600"></div>

            {/* Chart area */}
            <div className="space-y-2">
              <div className="h-4 w-1/3 bg-gray-300 dark:bg-gray-600 rounded"></div>
              <div className="h-40 bg-gray-300/50 dark:bg-gray-600/50 rounded-lg"></div>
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
    <div className="space-y-2 px-2 py-2"  style={{
               backgroundImage: "url('https://www.heropatterns.com/static/svg/xs-light.svg')",
               backgroundBlendMode: "multiply",
               backgroundColor: "rgba(231, 231, 231, 0.98)"
             }}
             >

      {/* Status Distribution and Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <div className="rounded-2xl  relative overflow-hidden"
             >
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <svg className="w-5 h-5 text-indigo-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
            </svg>
            Status Distribution
          </h3>
          <StatusDistributionChart data={statusDistribution} />
        </div>
        
        <div className="rounded-2xl p-2 lg:col-span-2 relative overflow-hidden"
             >
          <h3 className="text-lg font-semibold text-gray-800 mb-5 flex items-center">
            <svg className="w-5 h-5 text-blue-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            Pharmacy Summary
          </h3>
          <div className="grid grid-cols-1  md:grid-cols-2 gap-6 relative z-10">
            <div className="shadow-sm h-fit bg-gradient-to-r from-green-50/40 to-blue-50/70 dark:bg-gray-800 rounded-xl overflow-hidden p-5 border border-gray-200/50">
              <h4 className="text-sm font-medium text-gray-600 uppercase tracking-wider mb-4 flex items-center">
                <svg className="w-4 h-4 text-gray-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
                Recent Activity
              </h4>
              <ul className="space-y-4">
                <li className="flex items-start group">
                  <div className="flex-shrink-0 h-6 w-6 text-green-500 bg-green-50 rounded-full p-1 mt-0.5 transition-transform group-hover:scale-110">
                    <svg fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="ml-3 text-base text-gray-600 group-hover:text-gray-800 transition-colors">
                    <span className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors">12</span> new prescriptions processed today
                  </p>
                </li>
                <li className="flex items-start group">
                  <div className="flex-shrink-0 h-6 w-6 text-blue-500 bg-blue-50 rounded-full p-1 mt-0.5 transition-transform group-hover:scale-110">
                    <svg fill="currentColor" viewBox="0 0 20 20">
                      <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6z" />
                    </svg>
                  </div>
                  <p className="ml-3 text-base text-gray-600 group-hover:text-gray-800 transition-colors">
                    <span className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors">3</span> new patients registered
                  </p>
                </li>
                <li className="flex items-start group">
                  <div className="flex-shrink-0 h-6 w-6 text-yellow-500 bg-yellow-50 rounded-full p-1 mt-0.5 transition-transform group-hover:scale-110">
                    <svg fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 2a4 4 0 00-4 4v1H5a1 1 0 00-.994.89l-1 9A1 1 0 004 18h12a1 1 0 00.994-1.11l-1-9A1 1 0 0015 7h-1V6a4 4 0 00-4-4zm2 5V6a2 2 0 10-4 0v1h4zm-6 3a1 1 0 112 0 1 1 0 01-2 0zm7-1a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="ml-3 text-base text-gray-600 group-hover:text-gray-800 transition-colors">
                    <span className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors">8</span> medications dispensed today
                  </p>
                </li>
              </ul>
            </div>
            <div className="shadow-sm h-fit bg-gradient-to-r from-green-50/40 to-blue-50/70 dark:bg-gray-800 rounded-xl overflow-hidden p-5 border border-gray-200/50">
              <h4 className="text-sm font-medium text-gray-600 uppercase tracking-wider mb-4 flex items-center">
                <svg className="w-4 h-4 text-gray-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                </svg>
                System Health
              </h4>
              <div className="space-y-4 ">
                <div>
                  <div className="flex justify-between text-sm text-gray-600 mb-2">
                    <span>Prescription Processing</span>
                    <span className="font-medium">98%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                    <div 
                      className="h-2.5 rounded-full bg-gradient-to-r from-green-400 to-green-500 animate-progress" 
                      style={{ width: '98%' }}
                    ></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm text-gray-600 mb-2">
                    <span>Patient Records</span>
                    <span className="font-medium">100%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                    <div 
                      className="h-2.5 rounded-full bg-gradient-to-r from-blue-400 to-blue-500 animate-progress" 
                      style={{ width: '100%' }}
                    ></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm text-gray-600 mb-2">
                    <span>Inventory Accuracy</span>
                    <span className="font-medium">94%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                    <div 
                      className="h-2.5 rounded-full bg-gradient-to-r from-yellow-400 to-yellow-500 animate-progress" 
                      style={{ width: '94%' }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Patient Prescriptions Table */}
      <div className=" rounded-2xl shadow-xl border border-gray-100 overflow-hidden" 
      
      >
        {/* Header with search and filters */}
        
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50/50"
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-semibold text-gray-800 mb-2 flex items-center">
                <svg className="w-5 h-5 text-indigo-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                </svg>
                Patient Prescriptions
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
                  placeholder="Search patients by name or ID..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                />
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
                    <span>{statusOptions.find(opt => opt.value === selectedStatus)?.label}</span>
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
                        setSelectedStatus(option.value);
                        setCurrentPage(1);
                        setIsStatusDropdownOpen(false);
                      }}
                      className={`px-4 py-2 text-sm flex items-center transition-colors ${option.value === selectedStatus ? "bg-blue-50 text-blue-700" : "text-gray-700 hover:bg-gray-100"}`}
                    >
                      {option.value === selectedStatus && (
                        <svg className="w-4 h-4 mr-2 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0L8 10.586l-4.293-4.293a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                      {option.label}
                    </DropdownItem>
                  ))}
                </Dropdown>
              </div>
            </div>
          </div>
        </div>
        
        {/* Main Table Container */}
        <div className="relative overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
          {/* Subtle grid pattern background */}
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
        
        <div className="absolute inset-0 overflow-hidden opacity-50">
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <pattern id="grid-pattern" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="0.5" />
            </pattern>
            <rect width="100%" height="100%" fill="url(#grid-pattern)" />
          </svg>
        </div>

        <table className="min-w-full table-auto text-sm text-left relative z-10 bg-white bg-opacity-90 backdrop-blur-md">
                    <div className="absolute inset-0 overflow-hidden opacity-8">
            <svg 
              className="h-full w-full" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <pattern 
                id="grid-pattern" 
                width="20" 
                height="20" 
                patternUnits="userSpaceOnUse"
              >
                <path 
                  d="M 20 0 L 0 0 0 20" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="0.5"
                />
              </pattern>
              <rect width="100%" height="100%" fill="url(#grid-pattern)" />
            </svg>
          </div>
          <thead className="sticky top-0 z-20 backdrop-blur-sm bg-gray-50/80 border-b border-gray-100">
            <tr className="[&>th]:border-r [&>th]:border-gray-100 last:[&>th]:border-r-0">
              {['Patient', 'Total Scripts', 'Rx Status', 'Dispense Status', 'Last Rx Date', 'Patient Info', ''].map((header, i) => (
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
            {paginatedPatients.map(({ patient, totalPrescriptions, prescriptionStatusCounts, dispenseStatusCounts, latestPrescription }) => (
              <tr key={patient.id} className="hover:bg-gray-50 transition-colors group relative">
                <td className="px-5 py-4 bg-white/80 backdrop-blur-md">
                  <div className="flex items-center">
                    <div className="relative flex-shrink-0">
                      <div className="h-9 w-9 rounded-md bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center shadow-inner border border-blue-100">
                        <span className="text-sm font-medium text-blue-600">
                          {patient.name.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                      <div className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-white bg-green-400" />
                    </div>
                    <div className="ml-4 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate flex items-center">
                        {patient.name}
                        <svg className="ml-1.5 h-4 w-4 text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                        </svg>
                      </p>
                      <p className="text-xs text-gray-500 font-mono mt-0.5">ID: {patient.identifier}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900 flex items-center">
                    <span>{totalPrescriptions}</span>
                    <span className="ml-1.5 text-xs font-normal text-gray-400">scripts</span>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(prescriptionStatusCounts).map(([status, count]) => (
                      <StatusBadge key={`prescription-${status}`} status={status} count={count} />
                    ))}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(dispenseStatusCounts).map(([status, count]) => (
                      <StatusBadge key={`dispense-${status}`} status={status} count={count} />
                    ))}
                  </div>
                </td>
                <td className="px-5 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900 font-medium">{latestPrescription}</div>
                </td>
                <td className="px-5 py-4 max-w-[120px]">
                  <PatientInfoRotator dob={patient.dob} gender={patient.gender} />
                </td>
                <td className="px-5 py-4 text-right">
                  <button
                    onClick={() => navigate(`/dashboard/patients/${patient.id}`)}
                    className="inline-flex items-center px-2.5 py-1.5 border border-gray-200 shadow-xs text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-500 transition-all duration-150"
                  >
                    View
                    <svg className="ml-1.5 -mr-0.5 h-3.5 w-3.5 text-gray-400 group-hover:text-blue-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

          {/* Pagination */}
          <div className="px-5 py-3.5 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between"
          
          >
            <div className="flex-1 flex justify-between sm:hidden">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-3 py-2 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
              >
                Previous
              </button>
              <button 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage >= totalPages}
                className="ml-3 relative inline-flex items-center px-3 py-2 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-gray-700">
                  Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
                  <span className="font-medium">
                    {Math.min(currentPage * itemsPerPage, filteredPatients.length)}
                  </span> of{' '}
                  <span className="font-medium">{filteredPatients.length}</span> results
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className={`relative inline-flex items-center px-2 py-1.5 rounded-l-md border text-xs font-medium ${currentPage === 1 ? 'bg-gray-100 border-gray-300 text-gray-400 cursor-not-allowed' : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'}`}
                  >
                    <span className="sr-only">Previous</span>
                    <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </button>
                  
                  {/* Page numbers */}
                  {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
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
                        onClick={() => setCurrentPage(pageNum)}
                        className={`relative inline-flex items-center px-3 py-1 border text-xs font-medium ${currentPage === pageNum ? 'z-10 bg-blue-50 border-blue-500 text-blue-600' : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'}`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage >= totalPages}
                    className={`relative inline-flex items-center px-2 py-1.5 rounded-r-md border text-xs font-medium ${currentPage >= totalPages ? 'bg-gray-100 border-gray-300 text-gray-400 cursor-not-allowed' : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'}`}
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

export default Prescriptions;