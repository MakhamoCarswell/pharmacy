
import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import PrescriptionCard from '../components/cards/prescriptionQueue';
import StockCard from '../components/cards/StockCard';
import PrescriptionsTable from '../components/cards/PrescriptionsTable';

import type {
  DashboardContext,
  Notification,

} from '../types/Pharmacy';
import Calendar from "../components/cards/Calander"



const Home = () => {
  const { practitioner } = useOutletContext<DashboardContext>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [, setNotifications] = useState<Notification[]>([]);


  useEffect(() => {
    const fetchData = async () => {
      try {
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
        
        const [notificationsRes] = await Promise.all([
          fetch(`${serverUrl}/api/notification`).catch(err => { throw new Error(`Failed to fetch notifications: ${err.message}`); }),
          fetch(`${serverUrl}/api/med-dis`).catch(err => { throw new Error(`Failed to fetch medication dispenses: ${err.message}`); }),
          fetch(`${serverUrl}/api/stock`).catch(err => { throw new Error(`Failed to fetch stock: ${err.message}`); }),
          fetch(`${serverUrl}/api/medication`).catch(err => { throw new Error(`Failed to fetch medications: ${err.message}`); }),
          fetch(`${serverUrl}/api/patient`).catch(err => { throw new Error(`Failed to fetch patients: ${err.message}`); })
        ]);

        if (!notificationsRes.ok) {
          throw new Error('Failed to fetch notifications: Server returned error');
        }

        const notificationsData = await notificationsRes.json().catch(() => {
          throw new Error('Failed to parse notifications data');
        });
        
        // Filter notifications to show orders and diaries for this practitioner
        const filteredNotifications: Notification[] = notificationsData.filter((notif: Notification) => 
          (notif.type === 'order' || notif.type === 'diary') && 
          notif.sendTo.special && Object.values(notif.sendTo.special).includes(practitioner.identifier)
        );
        setNotifications(filteredNotifications);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [practitioner.identifier]);






  if (loading) return (
    <div className="flex justify-center items-center h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
    </div>
  );

  if (error) return (
    <div className="p-6 bg-red-50 border-l-4 border-red-500 text-red-700">
      <p className="font-bold">Error</p>
      <p>{error}</p>
      <button 
        className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        onClick={() => setError(null)}
      >
        Dismiss
      </button>
    </div>
  );

  return (
    <main className="flex-1 bg-gray-100 p-6">
      {/* Dashboard Cards */}
      <div className='grid grid-cols-2 gap-6 w-full bg-gray-100'>
        <div className="grid grid-cols-2 gap-4 mb-8">
          <PrescriptionCard/>
          <StockCard/>
        </div>
        
       <Calendar/>
      </div>

      {/* Prescriptions Table */}
      <PrescriptionsTable />

    
    </main>
  );
};

export default Home;