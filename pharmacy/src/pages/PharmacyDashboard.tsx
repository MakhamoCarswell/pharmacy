import React, { useState, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { 
  FaHome, 
  FaPrescriptionBottleAlt, 
  FaBoxes, 
  FaComments, 
  FaChartBar, 
  FaCog, 
  FaSignOutAlt,
  FaBars,
  FaTimes,
  FaUser
} from "react-icons/fa";
import axios from 'axios';
import  NotificationComponent  from '../components/cards/NotificationDialog';
import WeatherWidget from '../components/cards/WeatherWidget';

export interface Practitioner {
  practitionerId: string;
  picURL?: string;
  identifier: string;
  name: string;
  role: string;
  isActive: number;
  createdBy?: string;
  createdDate?: string;
  updatedBy?: string | null;
  updatedDate?: string | null;
  deletedBy?: string | null;
  deletedDate?: string | null;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

const PharmacyDashboard: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [practitioner, setPractitioner] = useState<Practitioner | null>(null);
  const [unreadMessageCount, ] = useState(0);
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchPractitionerDetails = async (practitionerId: string): Promise<Practitioner | null> => {
    try {
      const response = await axios.get<Practitioner>(`${API_BASE_URL}/api/practitioner/${practitionerId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching practitioner details:', error);
      return null;
    }
  };

  useEffect(() => {
    const storedPractitioner = localStorage.getItem("practitioner");
    if (storedPractitioner) {
      const parsedPractitioner: Practitioner = JSON.parse(storedPractitioner);
      setPractitioner(parsedPractitioner);
      
      const loadPractitionerDetails = async () => {
        const details = await fetchPractitionerDetails(parsedPractitioner.practitionerId);
        if (details) {
          setProfilePic(details.picURL || null);
          setPractitioner(prev => {
            if (!prev) return details;
            return { ...prev, ...details };
          });
        }
      };
      loadPractitionerDetails();

      // const loadUnreadMessages = async () => {
      //   try {
      //     const response = await axios.get<{ count: number }>(`${API_BASE_URL}/api/messages/unread-count`, {
      //       params: { userId: parsedPractitioner.identifier }
      //     });
      //     setUnreadMessageCount(response.data.count);
      //   } catch (error) {
      //     console.error('Error fetching unread messages:', error);
      //   }
      // };
      // loadUnreadMessages();

      // const pollInterval = setInterval(loadUnreadMessages, 30000);
      // return () => clearInterval(pollInterval);
    } else {
      navigate("/");
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("authId");
    localStorage.removeItem("practitioner");
    navigate("/");
  };

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  if (!practitioner) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen font-sans bg-gray-50">
      {/* Mobile Menu Button */}
      <button
        className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-md bg-teal-600 text-white"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
      >
        {mobileMenuOpen ? <FaTimes size={20} /> : <FaBars size={20} />}
      </button>

      {/* Sidebar */}
      <aside
        className={`${sidebarCollapsed ? 'w-20' : 'w-64'} bg-[#d8f5f2] p-4 border-r border-amber-50 fixed h-full z-40 transition-all duration-300 ease-in-out 
          ${mobileMenuOpen ? "left-0" : "-left-64"} md:left-0`}
      >
        <div 
          className="mb-8 flex flex-col items-center cursor-pointer"
          onClick={toggleSidebar}
        >
          <img 
            src="/logo.png" 
            alt="Logo" 
            className={`${sidebarCollapsed ? 'h-12 w-12' : 'h-20 w-20'} mb-4`} 
          />
          {!sidebarCollapsed && (
            <h1 className="text-xl font-bold text-teal-800">
              Pharmacy
            </h1>
          )}
        </div>
        
        <nav className="space-y-4 font-semibold text-black">
          <NavItem 
            onClick={() => navigate('/dashboard/home')}
            icon={<FaHome size={20} />}
            collapsed={sidebarCollapsed}
          >
            Home
          </NavItem>

          <NavItem
            onClick={() => navigate('/dashboard/prescriptions')}
            icon={<FaPrescriptionBottleAlt size={20} />}
            collapsed={sidebarCollapsed}
          >
            Prescriptions
          </NavItem>

          <NavItem 
            onClick={() => navigate('/dashboard/stock-management')}
            icon={<FaBoxes size={20} />}
            collapsed={sidebarCollapsed}
          >
            Stock Management
          </NavItem>

          <NavItem 
            onClick={() => navigate('/messages')}
            icon={<FaComments size={20} />}
            collapsed={sidebarCollapsed}
            badge={unreadMessageCount}
          >
            Messages
          </NavItem>

          <NavItem 
            onClick={() => navigate('/dashboard/reports')}
            icon={<FaChartBar size={20} />}
            collapsed={sidebarCollapsed}
          >
            Reports
          </NavItem>

          <NavItem 
            onClick={() => navigate('/dashboard/settings')}
            icon={<FaCog size={20} />}
            collapsed={sidebarCollapsed}
          >
            Settings
          </NavItem>
          
          <div 
            className={`flex items-center p-3 rounded-lg hover:bg-red-100 hover:text-red-500 cursor-pointer transition-colors ${sidebarCollapsed ? 'justify-center' : ''}`}
            onClick={handleLogout}
          >
            <FaSignOutAlt size={20} />
            {!sidebarCollapsed && <span className="ml-3">Log Out</span>}
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <div className={`flex-1 flex flex-col overflow-hidden ml-0 ${sidebarCollapsed ? 'md:ml-20' : 'md:ml-64'} transition-all duration-300 ease-in-out`}>
        {/* Top Navigation Bar */}
        <header className="bg-white shadow-sm z-30">
          <div className="flex items-center justify-between p-2">
            <div className="flex items-center space-x-6">
              <button 
                className="md:hidden p-2 rounded-full hover:bg-gray-100"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                <FaBars size={20} />
              </button>
              
              <div className="flex items-center space-x-2 cursor-pointer">
                {profilePic ? (
                  <img 
                    src={profilePic} 
                    alt="User" 
                    className="h-8 w-8 rounded-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/avatar.png';
                      (e.target as HTMLImageElement).onerror = null;
                    }}
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center">
                    <FaUser className="text-gray-500" size={14} />
                  </div>
                )}
                {!sidebarCollapsed && (
                  <div className="text-sm">
                    <p className="font-medium">{practitioner.name}</p>
                    <p className="text-gray-500 capitalize">{practitioner.role}</p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <WeatherWidget/>
              <NotificationComponent 
                practitioner={practitioner}
                API_BASE_URL={API_BASE_URL}
                unreadMessageCount={unreadMessageCount}
                navigate={navigate}
              />
            </div>
          </div>
        </header>

        {/* Main Dashboard Content */}
        <main className="flex-1 overflow-y-auto bg-gray-50">
          <Outlet context={{ practitioner }} />
        </main>
      </div>

      {/* Animation styles */}
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slideIn {
          animation: slideIn 0.5s forwards;
        }
      `}</style>
    </div>
  );
};

interface NavItemProps {
  onClick: () => void;
  icon: React.ReactNode;
  badge?: number;
  children: React.ReactNode;
  collapsed?: boolean;
}

const NavItem: React.FC<NavItemProps> = ({ 
  onClick, 
  icon, 
  badge = 0, 
  children, 
  collapsed = false 
}) => {
  return (
    <div
      className={`flex items-center p-3 rounded-lg cursor-pointer transition-colors hover:bg-teal-50 hover:text-teal-600 ${collapsed ? 'justify-center' : ''}`}
      onClick={onClick}
      title={collapsed ? String(children) : undefined}
    >
      <div className="text-lg">{icon}</div>
      {!collapsed && (
        <>
          <span className="ml-3">{children}</span>
          {badge > 0 && (
            <span className="ml-auto bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
              {badge}
            </span>
          )}
        </>
      )}
    </div>
  );
};

export default PharmacyDashboard;