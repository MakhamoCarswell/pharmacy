import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { 
  FaTasks, 
  FaPrescriptionBottleAlt, 
  FaChartLine, 
  FaLightbulb 
} from 'react-icons/fa';
import type { DashboardContext, Notification } from '../types/Pharmacy';
import Event from "../components/cards/homepage/calander";
//import Tprescrition from "../components/cards/homepage/totalPrescription";
import PrescriptionDetails from '../components/cards/homepage/PrescriptionTrends';
import PrescriptionDetails2 from '../components/cards/homepage/PrescriptionDetails';
import LevelStock from "../components/cards/homepage/StockLevels";
import ExpStock from "../components/cards/homepage/UpcomingExpirations";
import CriticalStock from "../components/cards/homepage/CriticalStock";
//import TotaStock from "../components/cards/homepage/totalStock";
//import OutOfStock from "../components/cards/homepage/outOfStock";

const Home = () => {
  const { practitioner } = useOutletContext<DashboardContext>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [, setNotifications] = useState<Notification[]>([]);
  const [activeTab, setActiveTab] = useState<'tasks' | 'prescription' | 'analysis' | 'discoveries'>('tasks');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);


  

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
        
        const [notificationsRes] = await Promise.all([
          fetch(`${serverUrl}/api/notification`),
          fetch(`${serverUrl}/api/med-dis`),
          fetch(`${serverUrl}/api/stock`)
        ]);

        if (!notificationsRes.ok) throw new Error('Failed to fetch notifications');
        
        const notificationsData = await notificationsRes.json();

        
        // Filter notifications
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

  // Data processing functions remain the same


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
    <div className="flex flex-col h-full bg-gray-200"  style={{
               backgroundImage: "url('https://www.heropatterns.com/static/svg/xs-light.svg')",
               backgroundBlendMode: "multiply",
               backgroundColor: "rgba(231, 231, 231, 0.98)"
             }}>
      {/* Fixed Top Navigation */}
<div 
  className="sticky top-0 z-20 w-full bg-blue-300/40 backdrop-blur-lg shadow-md border-b border-blue-100"
>
  <div className="px-2 md:px-2 py-1">
    <div className="flex flex-cols-4 gap-2 md:gap-4 w-full">
      {([
        { id: 'tasks', icon: <FaTasks />, label: 'Tasks' },
        { id: 'prescription', icon: <FaPrescriptionBottleAlt />, label: 'Prescription' },
        { id: 'analysis', icon: <FaChartLine />, label: 'Analysis' },
        { id: 'discoveries', icon: <FaLightbulb />, label: 'Discoveries' }
      ] as const).map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`
            group flex w-20 flex-col items-center justify-center text-sm md:text-base rounded-md px-2 py-2
            transition-all duration-200 ease-in-out shadow-sm hover:shadow-md
            ${
              activeTab === tab.id
                ? 'bg-gradient-to-br from-sky-100 to-blue-200 text-gray-700 font-semibold border-b-2 border-blue-500'
                : 'bg-white/30 text-gray-600 hover:text-blue-600 hover:bg-white/50'
            }
          `}
          aria-label={tab.label}
        >
          <div className="text-lg md:text-xl">{tab.icon}</div>
          {!isMobile && (
            <span className="text-xs mt-1 tracking-wide">{tab.label}</span>
          )}
        </button>
      ))}
    </div>
  </div>
</div>


      {/* Scrollable Content */}
      <main 
        className="flex-1 overflow-y-auto p-1 md:p-2"
       
      >
        {/* Tab Content */}
        {activeTab === 'prescription' && (
          <div className="space-y-4 md:space-y-6">
            <div className=" gap-4 md:grid-cols-2 md:gap-6">
              <div className={`flex ${isMobile ? 'flex-col' : 'flex-row'} gap-4`}>
                <div className={`${isMobile ? 'w-full' : 'w-full'}`}>
                  <CriticalStock/>
                </div>
                
              </div>

              
            </div>
            
            <div className="w-full">
              <PrescriptionDetails2/>
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
            <PrescriptionDetails/>
            <Event/>
          </div>
        )}

        {activeTab === 'analysis' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
            <ExpStock/>
            <LevelStock/> 
          </div>
        )}

        {activeTab === 'discoveries' && (
          <div className="bg-white/50 p-4 md:p-6 rounded-lg shadow">
            <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4">Discoveries</h2>
            <p className="text-sm md:text-base text-gray-600">
              News and related discoveries will appear here. This section is under development.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Home;