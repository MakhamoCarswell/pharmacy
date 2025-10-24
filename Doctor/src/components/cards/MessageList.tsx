import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaUserCircle, FaSearch } from 'react-icons/fa';
import type { Practitioner } from '../../types/Pharmacy';

const MessageList = () => {
  const currentPractitioner = JSON.parse(localStorage.getItem("practitioner") || '{}');
  const [practitioners, setPractitioners] = useState<Practitioner[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [profilePics, setProfilePics] = useState<Record<string, string | null>>({});
  const navigate = useNavigate();
  const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

  useEffect(() => {
    const fetchPractitioners = async () => {
      try {
        const response = await axios.get(`${serverUrl}/api/practitioner`);
        const practitionersData = response.data as Practitioner[];
        const filteredPractitioners = practitionersData.filter(
          (p: Practitioner) => p.practitionerId !== currentPractitioner.practitionerId
        );
        
        const pics: Record<string, string | null> = {};
        filteredPractitioners.forEach(p => {
          pics[p.practitionerId] = p.picURL;
        });
        setProfilePics(pics);
        
        setPractitioners(filteredPractitioners);
      } catch (error) {
        console.error('Error fetching practitioners:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPractitioners();
  }, [currentPractitioner.practitionerId]);

  const renderProfilePic = (practitionerId: string, className: string) => {
    const picURL = profilePics[practitionerId];
    if (picURL) {
      return (
        <img 
          src={picURL} 
          alt="Profile" 
          className={`rounded-full object-cover ${className}`}
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/avatar.png';
            (e.target as HTMLImageElement).onerror = null;
          }}
        />
      );
    }
    return (
      <div className={`rounded-full bg-gray-200 flex items-center justify-center ${className}`}>
        <FaUserCircle className="text-gray-400" />
      </div>
    );
  };

  const filteredPractitioners = practitioners.filter(practitioner =>
    practitioner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    practitioner.identifier.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  return (
    <div className="w-64 border-r border-gray-200 bg-white flex flex-col h-full">
      <div className="p-2 border-b border-gray-200 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Messages</h1>
      </div>
      
      <div className="p-3 border-b border-gray-200">
        <div className="relative">
          <FaSearch className="absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            placeholder="Search practitioners..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredPractitioners.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            No practitioners found
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {filteredPractitioners.map((practitioner) => (
              <li
                key={practitioner.practitionerId}
                className="p-3 hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => navigate(`/dashboard/messages/chat/${practitioner.identifier}`)}
              >
                <div className="flex items-center">
                  {renderProfilePic(practitioner.practitionerId, "h-10 w-10")}
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-gray-900">{practitioner.name}</h3>
                    <p className="text-xs text-gray-500">{practitioner.role}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default MessageList;