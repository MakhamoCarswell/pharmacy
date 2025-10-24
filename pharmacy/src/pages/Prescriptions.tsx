import { useState, useEffect } from 'react';
import { 
  FaSpinner, 
  FaExclamationTriangle, 
  FaClock, 
  FaCheckCircle,
  FaBoxOpen,
  FaSearch,
  FaSync,
  FaFilter
} from 'react-icons/fa';
import { motion } from 'framer-motion';
import Table from "../components/cards/PrescriptionsPageTable";

import type { MedicationDispense, Patient, Practitioner, PrescriptionDisplay } from '../types/Pharmacy';

const Prescriptions = () => {
  const [prescriptions, setPrescriptions] = useState<PrescriptionDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    const fetchData = async () => {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      try {
        setLoading(true);
        setIsRefreshing(true);
        
        const medDisResponse = await fetch(`${serverUrl}/api/med-dis`);
        if (!medDisResponse.ok) throw new Error('Failed to fetch medication dispenses');
        const medicationDispenses: MedicationDispense[] = await medDisResponse.json();

        const practitionersResponse = await fetch(`${serverUrl}/api/practitioner`);
        if (!practitionersResponse.ok) throw new Error('Failed to fetch practitioners');
        const allPractitioners: Practitioner[] = await practitionersResponse.json();

        const transformedPrescriptions = await Promise.all(
          medicationDispenses.map(async (dispense) => {
            const patientResponse = await fetch(`${serverUrl}/api/patient/${dispense.patientId}`);
            if (!patientResponse.ok) throw new Error(`Failed to fetch patient ${dispense.patientId}`);
            const patient: Patient = await patientResponse.json();

            const practitioner = allPractitioners.find(p => p.practitionerId === dispense.performerId);

            let ingredient = '';
            try {
              const medResponse = await fetch(`${serverUrl}/api/medication/${dispense.medicationId}`);
              if (medResponse.ok) {
                const medication = await medResponse.json();
                ingredient = medication.ingredient || '';
              }
            } catch (err) {
              console.error('Error fetching medication:', err);
            }

            let status: PrescriptionDisplay['status'];
            switch (dispense.status.toLowerCase()) {
              case 'in-progress': status = 'processing'; break;
              case 'completed': status = 'completed'; break;
              case 'cancelled': status = 'cancelled'; break;
              default: status = 'pending';
            }

            return {
              id: dispense.dispenseId,
              displayId: dispense.identifier,
              patient: {
                name: patient.name,
                dob: new Date(patient.birthDate).toLocaleDateString(),
                gender: patient.gender,
              },
              doctor: {
                name: practitioner?.name || 'Unknown Practitioner',
                medications: dispense.medicationId,
                role: practitioner?.role || 'Unknown Role',
                practitionerId: practitioner?.practitionerId || '',
                picURL: practitioner?.picURL,
                medicationId: dispense.medicationId,
                ingredient: ingredient
              },
              date: new Date(dispense.whenPrepared).toLocaleDateString(),
              status: status,
            };
          })
        );

        setPrescriptions(transformedPrescriptions);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    };

    fetchData();
  }, []);


  const stats = [
    {
      title: "Total Prescriptions",
      value: prescriptions.length,
      icon: <FaBoxOpen className="text-blue-500 text-2xl" />,
      bg: "bg-blue-50 dark:bg-blue-900/30",
      text: "text-blue-600 dark:text-blue-200"
    },
    {
      title: "Pending",
      value: prescriptions.filter(p => p.status === 'pending').length,
      icon: <FaClock className="text-yellow-500 text-2xl" />,
      bg: "bg-yellow-50 dark:bg-yellow-900/30",
      text: "text-yellow-600 dark:text-yellow-200"
    },
    {
      title: "Processing",
      value: prescriptions.filter(p => p.status === 'processing').length,
      icon: <FaSpinner className="text-blue-400 text-2xl" />,
      bg: "bg-blue-50 dark:bg-blue-900/30",
      text: "text-blue-400 dark:text-blue-300"
    },
    {
      title: "Completed",
      value: prescriptions.filter(p => p.status === 'completed').length,
      icon: <FaCheckCircle className="text-green-500 text-2xl" />,
      bg: "bg-green-50 dark:bg-green-900/30",
      text: "text-green-600 dark:text-green-200"
    },
    {
      title: "Cancelled",
      value: prescriptions.filter(p => p.status === 'cancelled').length,
      icon: <FaExclamationTriangle className="text-red-500 text-2xl" />,
      bg: "bg-red-50 dark:bg-red-900/30",
      text: "text-red-600 dark:text-red-200"
    }
  ];

  if (loading && !isRefreshing) {
    return (
      <main className="flex-1 bg-gray-50 dark:bg-gray-900 p-6 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </main>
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
          <div className="flex items-center">
            <FaExclamationTriangle className="mr-2" />
            <strong className="font-bold">Error: </strong>
            <span className="ml-1">{error}</span>
          </div>
          <button 
            onClick={() => window.location.reload()}
            className="absolute top-0 right-0 mt-1 mr-2 text-red-700 dark:text-red-200 hover:text-red-900 dark:hover:text-red-100"
          >
            <FaSync />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <main className="flex-1 bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Prescriptions</h1>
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
                placeholder="Search prescriptions..."
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FaFilter className="text-gray-400" />
              </div>
              <select
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            
            <button 
              onClick={() => window.location.reload()}
              disabled={isRefreshing}
              className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center justify-center"
            >
              <FaSync className={`mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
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

        {/* Prescriptions Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
          <Table  />
        </div>
      </div>
    </main>
  );
};

export default Prescriptions;