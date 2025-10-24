import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { 
  FaCommentAlt, 
  FaChevronLeft, 
  FaEnvelope, 
  FaPhone, 
  FaExclamationCircle,
  FaUserMd,
  FaInfoCircle,
  FaPaperclip,
  FaCheckCircle
} from 'react-icons/fa';
import { useApi } from '../../lib/useApi';
import type { Practitioner, PractitionerContactPoint } from '../types/Pharmacy';

const NotifyDoctor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [doctor, setDoctor] = useState<Practitioner | null>(null);
  const [doctorContacts, setDoctorContacts] = useState<PractitionerContactPoint[]>([]);
  const [message, setMessage] = useState('');
  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState<'normal' | 'high'>('normal');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [characterCount, setCharacterCount] = useState(0);
  const maxCharacters = 1000;

  // Get prescriptionId from location state if coming from prescription details
  const prescriptionId = location.state?.prescriptionId;

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch doctor details
        const doctorResponse = await fetch(`${useApi}/api/practitioner/${id}`);
        if (!doctorResponse.ok) throw new Error('Failed to fetch doctor details');
        const doctorData: Practitioner = await doctorResponse.json();
        setDoctor(doctorData);

        // Fetch doctor contacts
        const doctorContactsResponse = await fetch(`${useApi}/api/pract-contact-point?practitionerId=${id}`);
        if (!doctorContactsResponse.ok) throw new Error('Failed to fetch doctor contacts');
        const doctorContactsData: PractitionerContactPoint[] = await doctorContactsResponse.json();
        setDoctorContacts(doctorContactsData);

        // Set default subject if prescriptionId exists
        if (prescriptionId) {
          setSubject(`Regarding Prescription #${prescriptionId}`);
        }

        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
        setLoading(false);
      }
    };

    fetchData();
  }, [id, prescriptionId]);

  useEffect(() => {
    setCharacterCount(message.length);
  }, [message]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setAttachments(prev => [...prev, ...files]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const sendDoctorMessage = async () => {
    try {
      setSendingMessage(true);
      setError(null);
      setSuccess(false);
      
      if (!message.trim() || !doctor) {
        throw new Error('Message cannot be empty');
      }

      if (characterCount > maxCharacters) {
        throw new Error(`Message exceeds ${maxCharacters} character limit`);
      }

      const originName = subject || 
        (prescriptionId ? `Prescription ${prescriptionId}` : 'Message from Pharmacy');

      // Prepare form data for attachments
      const formData = new FormData();
      attachments.forEach(file => {
        formData.append('attachments', file);
      });

      const notificationData = {
        type: "direct-message",
        receiver: doctor.practitionerId,
        sendTo: {
          all: false,
          special: {
            userUID1: doctor.identifier
          }
        },
        viewedBy: {},
        origin: {
          originName: originName,
          priority: priority,
          timeStamp: new Date().toISOString()
        },
        message: {
          senderUID: "Pharmacist", // This should be the actual pharmacist ID in a real app
          text: message,
        },
        createdAt: new Date().toISOString(),
        prescriptionId: prescriptionId || null
      };

      formData.append('notification', JSON.stringify(notificationData));

      const response = await fetch(`${useApi}/api/notification`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to send notification');
      }

      setSuccess(true);
      setTimeout(() => navigate(-1), 2000); // Go back after showing success
      
    } catch (err) {
      console.error('Error sending notification:', err);
      setError(err instanceof Error ? err.message : 'Failed to send message. Please try again.');
    } finally {
      setSendingMessage(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-800">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading doctor information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
          <button 
            onClick={() => navigate(-1)}
            className="absolute top-0 bottom-0 right-0 px-4 py-3"
          >
            <FaChevronLeft />
          </button>
        </div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-yellow-100 dark:bg-yellow-900/30 border border-yellow-400 dark:border-yellow-700 text-yellow-700 dark:text-yellow-300 px-4 py-3 rounded relative" role="alert">
          <span className="block sm:inline">Doctor data not found</span>
          <button 
            onClick={() => navigate(-1)}
            className="absolute top-0 bottom-0 right-0 px-4 py-3"
          >
            <FaChevronLeft />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-800 min-h-screen p-4 md:p-6">
      <div className="">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button 
            onClick={() => navigate(-1)} 
            className="flex items-center px-4 py-2 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors shadow-sm"
          >
            <FaChevronLeft className="mr-2" />
            Back
          </button>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center">
            <FaUserMd className="mr-2 text-blue-500" />
            Contact Doctor
          </h1>
          <div className="w-24"></div> {/* Spacer for alignment */}
        </div>

        {/* Main Content */}
        <div className="bg-white dark:bg-gray-700 rounded-xl shadow-md overflow-hidden">
          {/* Success Message */}
          {success && (
            <div className="bg-green-100 dark:bg-green-900/30 border border-green-400 dark:border-green-700 text-green-700 dark:text-green-300 px-4 py-3 flex items-center">
              <FaCheckCircle className="mr-2" />
              Message sent successfully! You'll be redirected back shortly.
            </div>
          )}

          {/* Doctor Information */}
          <div className="p-6 border-b border-gray-200 dark:border-gray-600">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center">
              <FaUserMd className="mr-2 text-blue-500" />
              Doctor Information
            </h2>
            <div className="bg-gray-50 dark:bg-gray-600 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{doctor.name}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">{doctor.role}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center text-sm">
                    <FaPhone className="mr-2 text-blue-500" />
                    <span className="text-gray-600 dark:text-gray-300">
                      {doctorContacts.find(c => c.contactSystem === 'phone')?.contactValue || 'No phone number'}
                    </span>
                  </div>
                  <div className="flex items-center text-sm">
                    <FaEnvelope className="mr-2 text-blue-500" />
                    <span className="text-gray-600 dark:text-gray-300">
                      {doctorContacts.find(c => c.contactSystem === 'email')?.contactValue || 'No email'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Prescription Info */}
          {prescriptionId && (
            <div className="p-6 border-b border-gray-200 dark:border-gray-600 bg-blue-50 dark:bg-blue-900/20">
              <div className="flex items-center">
                <FaInfoCircle className="mr-2 text-blue-500" />
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  <strong>Prescription Reference:</strong> #{prescriptionId}
                </p>
              </div>
            </div>
          )}

          {/* Message Form */}
          <div className="p-6">
            <div className="space-y-6">
              {/* Subject */}
              <div>
                <label htmlFor="subject" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Subject
                </label>
                <input 
                  type="text" 
                  id="subject"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-600 dark:text-white"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject of your message"
                />
              </div>

              {/* Priority */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Priority
                </label>
                <div className="flex space-x-4">
                  <label className="inline-flex items-center">
                    <input
                      type="radio"
                      className="form-radio h-4 w-4 text-blue-600 dark:text-blue-400"
                      checked={priority === 'normal'}
                      onChange={() => setPriority('normal')}
                    />
                    <span className="ml-2 text-gray-700 dark:text-gray-300">Normal</span>
                  </label>
                  <label className="inline-flex items-center">
                    <input
                      type="radio"
                      className="form-radio h-4 w-4 text-red-600 dark:text-red-400"
                      checked={priority === 'high'}
                      onChange={() => setPriority('high')}
                    />
                    <span className="ml-2 text-gray-700 dark:text-gray-300 flex items-center">
                      <FaExclamationCircle className="mr-1 text-red-500" />
                      High Priority
                    </span>
                  </label>
                </div>
              </div>

              {/* Message */}
              <div>
                <label htmlFor="message" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Message
                </label>
                <textarea 
                  id="message"
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-600 dark:text-white" 
                  placeholder="Type your message here..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={maxCharacters}
                />
                <div className={`text-xs mt-1 ${
                  characterCount > maxCharacters * 0.9 ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'
                }`}>
                  {characterCount}/{maxCharacters} characters
                </div>
              </div>

              {/* Attachments */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Attachments
                </label>
                <div className="flex items-center">
                  <label className="cursor-pointer bg-gray-100 dark:bg-gray-600 hover:bg-gray-200 dark:hover:bg-gray-500 px-4 py-2 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center transition-colors">
                    <FaPaperclip className="mr-2" />
                    Add Files
                    <input 
                      type="file" 
                      className="hidden"
                      onChange={handleFileUpload}
                      multiple
                    />
                  </label>
                  <span className="ml-3 text-sm text-gray-500 dark:text-gray-400">
                    {attachments.length} file(s) attached
                  </span>
                </div>
                {attachments.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {attachments.map((file, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-50 dark:bg-gray-600 p-2 rounded">
                        <span className="text-sm text-gray-700 dark:text-gray-300 truncate max-w-xs">
                          {file.name}
                        </span>
                        <button 
                          onClick={() => removeAttachment(index)}
                          className="text-red-500 hover:text-red-700 dark:hover:text-red-400"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 pt-4">
                <button 
                  onClick={() => navigate(-1)} 
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-600 hover:bg-gray-50 dark:hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                  disabled={sendingMessage}
                >
                  Cancel
                </button>
                <button 
                  onClick={sendDoctorMessage}
                  className={`px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white flex items-center focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors ${
                    priority === 'high' 
                      ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500' 
                      : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                  } ${sendingMessage ? 'opacity-75 cursor-not-allowed' : ''}`}
                  disabled={!message.trim() || sendingMessage || characterCount > maxCharacters}
                >
                  <FaCommentAlt className="mr-2" />
                  {sendingMessage ? 'Sending...' : `Send ${priority === 'high' ? 'Urgent ' : ''}Message`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotifyDoctor;