/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState, useEffect, useCallback, memo } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { 
  FaHome, 
  FaPrescriptionBottleAlt, 
  FaComments, 
  FaCog, 
  FaSignOutAlt,
  FaBars,
  FaTimes,
} from "react-icons/fa";
import axios from 'axios';
import NotificationComponent from '../components/cards/NotificationDialog';
import WeatherWidget from '../components/WeatherWidget';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { HiStatusOnline, HiStatusOffline } from "react-icons/hi";

i18n.use(initReactI18next).init({
  resources: {
    en: {
      translation: {
        dashboard: 'Doctor Portal',
        home: 'Home',
        prescriptions: 'Prescriptions',
        inventory: 'Inventory',
        messages: 'Messages',
        analytics: 'Analytics',
        settings: 'Settings',
        logout: 'Log Out',
        loading: 'Loading dashboard...',
        error: 'Error',
        retry: 'Retry',
        notifications: 'Notifications'
      }
    }
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false
  }
});

interface Practitioner {
  practitionerId: string;
  picURL?: string;
  identifier: string;
  name: string;
  role: string;
  isActive: number;
  createdBy: string;
  createdDate: string;
  updatedBy?: string | null;
  updatedDate?: string | null;
  deletedBy?: string | null;
  deletedDate?: string | null;
}

interface PractitionerResponse extends Practitioner {
  additionalDetails?: {
    lastLogin?: string;
    permissions?: string[];
  };
}

interface NavItem {
  path: string;
  icon: React.ReactNode;
  label: string;
  exact?: boolean;
  badge?: number;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280
};

const useMediaQuery = (query: string) => {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) {
      setMatches(media.matches);
    }
    const listener = () => setMatches(media.matches);
    media.addListener(listener);
    return () => media.removeListener(listener);
  }, [matches, query]);

  return matches;
};

const trackPageView = (pageName: string, metadata: Record<string, unknown>) => {
  if (import.meta.env.PROD) {
    console.log(`Tracking page view: ${pageName}`, metadata);
  }
};

const getSafeProfilePic = (url: string | null) => {
  if (!url) return '/avatar.png';
  try {
    new URL(url);
    return url;
  } catch {
    return '/avatar.png';
  }
};

interface NavItemProps {
  onClick: () => void;
  icon: React.ReactNode;
  badge?: number;
  children: React.ReactNode;
  active?: boolean;
  className?: string;
  activeClassName?: string;
}

const NavItem: React.FC<NavItemProps> = memo(({ 
  onClick, 
  icon, 
  badge, 
  children, 
  active = false,
  className = '',
  activeClassName = 'bg-blue-300/20'
}) => {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      onClick();
    }
  };

  return (
    <div
      tabIndex={0}
      className={`flex items-center p-3 cursor-pointer transition-colors ${className} ${
        active ? activeClassName : ''
      }`}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role="button"
      aria-pressed={active}
    >
      <div className="text-lg">{icon}</div>
      <span className="ml-3">{children}</span>
      {badge && badge > 0 && (
        <span className="ml-auto bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
          {badge}
        </span>
      )}
    </div>
  );
});

NavItem.displayName = 'NavItem';

const PharmacyDashboard: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [practitioner, setPractitioner] = useState<Practitioner | null>(null);
  const [unreadMessageCount] = useState(0);
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useMediaQuery(`(max-width: ${breakpoints.md}px)`);

  const fetchPractitionerDetails = useCallback(async (practitionerId: string) => {
    try {
      const response = await axios.get<PractitionerResponse>(
        `${API_BASE_URL}/api/practitioner/${practitionerId}`
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching practitioner details:', error);
      setError(i18n.t('error'));
      return null;
    }
  }, []);

  useEffect(() => {
    const storedPractitioner = localStorage.getItem("practitioner");
    if (storedPractitioner) {
      const parsedPractitioner: Practitioner = JSON.parse(storedPractitioner);
      setPractitioner(parsedPractitioner);
      
      const loadData = async () => {
        setIsLoading(true);
        try {
          const details = await fetchPractitionerDetails(parsedPractitioner.practitionerId);
          if (details) {
            setProfilePic(details.picURL || null);
            setPractitioner(prev => ({ ...prev, ...details }));
          }
        } catch (err) {
          setError('Failed to load dashboard data');
        } finally {
          setIsLoading(false);
        }
      };
      
      loadData();

      const pollInterval = setInterval(() => {
        // Polling logic if needed
      }, 30000);
      
      return () => clearInterval(pollInterval);
    } else {
      navigate("/");
    }
  }, [navigate, fetchPractitionerDetails]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("authId");
    localStorage.removeItem("practitioner");
    navigate("/");
  }, [navigate]);

  useEffect(() => {
    if (practitioner) {
      trackPageView('Dashboard', {
        practitionerId: practitioner.practitionerId,
        role: practitioner.role,
        path: location.pathname
      });
    }
  }, [practitioner, location.pathname]);

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center p-6 bg-white rounded-lg shadow-md max-w-md">
          <h2 className="text-xl font-bold text-red-500 mb-2">{i18n.t('error')}</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-teal-600 text-white rounded hover:bg-teal-700 transition"
          >
            {i18n.t('retry')}
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || !practitioner) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">{i18n.t('loading')}</p>
        </div>
      </div>
    );
  }

  const navItems: NavItem[] = [
    {
      path: '/dashboard/home',
      icon: <FaHome size={18} />,
      label: 'home',
      exact: true
    },
    {
      path: '/dashboard/prescriptions',
      icon: <FaPrescriptionBottleAlt size={18} />,
      label: 'prescriptions',
    },
    {
      path: '/messages',
      icon: <FaComments size={18} />,
      label: 'messages',
    },
    {
      path: '/dashboard/settings',
      icon: <FaCog size={18} />,
      label: 'settings'
    }
  ];

  return (
    <div className="flex h-screen font-sans bg-gray-50" >
      {/* Mobile Menu Button */}
      <button
        className="md:hidden fixed top-3 left-2 z-50 p-2 rounded-md bg-teal-600 text-white"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
        aria-expanded={mobileMenuOpen}
      >
        {mobileMenuOpen ? <FaTimes size={20} /> : <FaBars size={20} />}
      </button>

      {/* Sidebar */}
<aside
  className={`w-56 p-4 fixed h-full z-40 transition-all duration-300 ease-in-out -r border-gray-300 
    ${mobileMenuOpen ? "left-0" : "-left-64"} md:left-0`}
 style={{
    backgroundImage: "url('https://www.heropatterns.com/static/svg/basket-weave-light.svg')",
    backgroundRepeat: 'repeat',
    backgroundSize: 'cover',
    backgroundColor: '#f0f0f0',
  }}
>
  {/* Sidebar Header */}
  <div className="mb-2 flex flex-col items-center shadow-b-md rounded">
    <div className="relative">
      <img 
        src="/logo.png"
        alt="Logo" 
        className="h-16 w-16 mb-4 rounded-full border-2 border-white/30 shadow-lg bg-blue-50/50"
      />
      <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-1 shadow-md">
        {practitioner.isActive ? (
          <HiStatusOnline className="w-4 h-4 text-green-500" />
        ) : (
          <HiStatusOffline className="w-4 h-4 text-gray-400" />
        )}
      </div>
    </div>
    <h1 className="text-xl font-bold text-black drop-shadow-md">
      {i18n.t('dashboard')}
    </h1>
  </div>
<hr className="border-t border-blue-700 w-full" />
  {/* Navigation */}
  <nav className="space-y-2 font-medium text-black">
    {navItems.map((item) => (
      <NavItem
        key={item.path}
        onClick={() => {
          navigate(item.path);
          if (isMobile) setMobileMenuOpen(false);
        }}
        icon={item.icon}
        badge={item.badge}
        active={
          location.pathname === item.path || 
          (item.exact && location.pathname.startsWith(item.path))
        }
        className="text-gray-700/90 hover:text-black hover:bg-blue-300/10 transition-colors"
        activeClassName="bg-blue-300/20 text-blue-400"
      >
        {i18n.t(item.label)}
      </NavItem>
    ))}
    <hr className="border-t border-blue-700 w-full" />

    <div 
      className="flex items-center p-3 hover:bg-blue-300/10 cursor-pointer transition-colors text-white/90 hover:text-white mt-8 group"
      onClick={handleLogout}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          handleLogout();
        }
      }}
    >
      <FaSignOutAlt size={18} className="text-red-500/80 group-hover:text-white" />
      <span className="ml-3 text-red-500">{i18n.t('logout')}</span>
    </div>
  </nav>

  {/* Weather Widget for Mobile */}
  {isMobile && (
    <div className="mt-4">
      {/* @ts-ignore */}
      <WeatherWidget />
    </div>
  )}

  {/* Footer */}
  <div className="absolute bottom-4 left-0 right-0 px-4 text-center">
    <p className="text-xs text-blue-500">
      {new Date().getFullYear()} © DocSystem
    </p>
  </div>
</aside>


      {/* Main Content */}
      <div className="flex-1 mb-2 shadow-md flex flex-col overflow-hidden ml-0 md:ml-56 transition-all duration-300 ease-in-out" 
style={{
  backgroundImage: `
    linear-gradient(135deg, rgba(255, 255, 255, 0.6), rgba(245, 245, 245, 0.9)),
    url('https://grainy-gradients.vercel.app/noise.svg')
  `,
  backgroundBlendMode: "overlay, multiply",
  backgroundColor: "#e5e7eb", // Tailwind gray-200
  backgroundSize: "100%, 200px",
  backgroundRepeat: "no-repeat, repeat",
  backgroundPosition: "center top, top left",
  backdropFilter: "blur(10px)",
  WebkitBackdropFilter: "blur(10px)",
  border: "1px solid rgba(255, 255, 255, 0.2)",

  color: "#1f2937", // Tailwind gray-800
  minHeight: "100vh"
}}
>
        {/* Top Navigation Bar */}
        <header className="border border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100/70 z-30 "
       >
          <div className="flex items-center justify-between p-1">
            <div className="flex items-center space-x-2 md:space-x-4">
              <button 
                className="md:hidden p-4 rounded-full hover:bg-gray-100"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              >
                <FaBars size={20} />
              </button>
              
              <div className="flex items-center space-x-2 cursor-pointer">
                <img 
                  src={getSafeProfilePic(profilePic)} 
                  alt="User" 
                  className="h-8 w-8 rounded-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/avatar.png';
                    (e.target as HTMLImageElement).onerror = null;
                  }}
                />
                <div className="text-xs md:text-sm">
                  <p className="font-medium">{practitioner.name}</p>
                  <p className="text-gray-500 capitalize">{practitioner.role}</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 md:space-x-4">
              {!isMobile && <WeatherWidget />}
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
        <main className="flex-1 overflow-y-auto bg-gray-50 mb-1">
          <Outlet context={{ practitioner }} />
        </main>
      </div>
    </div>
  );
};

export default PharmacyDashboard;