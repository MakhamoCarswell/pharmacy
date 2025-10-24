import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Typography, Divider } from '@mui/material';
import { motion } from 'framer-motion';
import { styled } from '@mui/system';
import ErrorIcon from '@mui/icons-material/Error';

const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

// Glassmorphism styled components
const GlassCard = styled(motion.div)(({ theme }) => ({
  background: 'rgba(255, 255, 255, 0.1)',
  backdropFilter: 'blur(10px)',
  borderRadius: '16px',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  boxShadow: '0 4px 30px rgba(0, 0, 0, 0.1)',
  padding: theme.spacing(3),
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-5px)',
    boxShadow: '0 8px 40px rgba(0, 0, 0, 0.15)'
  }
}));

const GlassDivider = styled(Divider)({
  background: 'rgba(255, 255, 255, 0.3)',
  height: '60px',
  margin: '0 24px'
});

const TotalPill = styled(motion.div)({
  background: 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)',
  color: 'white',
  padding: '4px 12px',
  borderRadius: '16px',
  fontWeight: 'bold',
  fontSize: '0.75rem',
  boxShadow: '0 2px 4px rgba(33, 150, 243, 0.3)',
  display: 'inline-block'
});

const DraftPill = styled(motion.div)({
  background: 'linear-gradient(45deg, #FF9800 30%, #FFC107 90%)',
  color: 'white',
  padding: '4px 12px',
  borderRadius: '16px',
  fontWeight: 'bold',
  fontSize: '0.75rem',
  boxShadow: '0 2px 4px rgba(255, 152, 0, 0.3)',
  display: 'inline-block'
});

type DashboardContext = {
  practitioner: {
    practitionerId: string;
  };
};

type Notification = {
  status: string;
  // Add other properties as needed
};

const Home = () => {
  const { practitioner } = useOutletContext<DashboardContext>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [prescriptions, setPrescriptions] = useState<Notification[]>([]);

  useEffect(() => {
    const fetchPrescriptions = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`${serverUrl}/api/med-req/r/${practitioner.practitionerId}`);
        if (!response.ok) throw new Error('Failed to fetch prescriptions');

        const data = await response.json();
        setPrescriptions(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    fetchPrescriptions();
  }, [practitioner.practitionerId]);

  const totalPrescriptions = prescriptions.length;
  const draftPrescriptions = prescriptions.filter(p => p.status === 'draft').length;

 if (loading) {
  return (
    <div className="w-full h-full ">
      <div className="w-full gap-2">
        
        {/* Prescriptions Card Skeleton */}
        <div className="animate-pulse">
          <div className="h-48 rounded-2xl bg-gray-200/50 dark:bg-gray-700/50 backdrop-blur-md border border-gray-300/30 dark:border-gray-600/30 p-6">
            <div className="flex flex-col h-full justify-between">
              <div className="text-center space-y-4">
                <div className="h-5 w-1/3 bg-gray-300 dark:bg-gray-600 rounded mx-auto"></div>
                <div className="h-12 w-1/4 bg-gray-300 dark:bg-gray-600 rounded mx-auto"></div>
                <div className="h-5 w-1/2 bg-gray-300 dark:bg-gray-600 rounded mx-auto"></div>
              </div>
              <div className="flex justify-between">
                <div className="space-y-2">
                  <div className="h-5 w-20 bg-gray-300 dark:bg-gray-600 rounded"></div>
                  <div className="h-8 w-16 bg-gray-300 dark:bg-gray-600 rounded"></div>
                </div>
                <div className="space-y-2 text-right">
                  <div className="h-5 w-24 bg-gray-300 dark:bg-gray-600 rounded ml-auto"></div>
                  <div className="h-8 w-16 bg-gray-300 dark:bg-gray-600 rounded ml-auto"></div>
                </div>
              </div>
              <div className="h-4 w-1/2 bg-gray-300 dark:bg-gray-600 rounded mx-auto"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
  if (error) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 bg-red-50 dark:bg-red-900/30 rounded-xl border-l-4 border-red-500 text-red-700 dark:text-red-200 shadow-md"
      >
        <div className="flex items-center">
          <ErrorIcon className="mr-2 text-red-500" fontSize="large" />
          <div>
            <p className="font-bold text-lg">Error</p>
            <p>{error}</p>
            <button 
              onClick={() => setError(null)}
              className="mt-2 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-all"
            >
              Dismiss
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <main className="w-full">
      <GlassCard 
        whileHover={{ scale: 1.02 }}
        className="w-full p-6"
      >
        <div className="flex justify-between items-center">
          <div className="flex-1 text-center">
            <Typography variant="subtitle1" className="text-gray-400 mb-2">
              Prescriptions
            </Typography>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <Typography variant="h4" className="font-bold text-blue-400 mb-3">
                {totalPrescriptions}
              </Typography>
            </motion.div>
            <TotalPill whileHover={{ scale: 1.05 }}>
              Last 30 days
            </TotalPill>
          </div>

          <GlassDivider orientation="vertical" flexItem />

          <div className="flex-1 text-center">
            <Typography variant="subtitle1" className="text-gray-400 mb-2">
              Draft
            </Typography>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Typography variant="h4" className="font-bold text-orange-400 mb-3">
                {draftPrescriptions}
              </Typography>
            </motion.div>
            <DraftPill whileHover={{ scale: 1.05 }}>
              Need completion
            </DraftPill>
          </div>
        </div>

        <motion.div 
          className="text-right text-sm text-gray-400 mt-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          Updated {new Date().toLocaleTimeString()}
        </motion.div>
      </GlassCard>
    </main>
  );
};

export default Home;