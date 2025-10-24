import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';


interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
  uploadUrl: string;
}

interface CloudinaryResponse {
  secure_url: string;
  [key: string]: unknown;
}

interface ServerResponse {
  success: boolean;
  message?: string;
  [key: string]: unknown;
}

interface Practitioner {
  identifier: string;
  [key: string]: unknown;
}

const CLOUDINARY_CONFIG: CloudinaryConfig = {
  cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string,
  uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string,
  uploadUrl: import.meta.env.VITE_CLOUDINARY_BASE_URL as string,
};

const MAX_IMAGES = 10;
const PREVIEW_SIZE = 100;

const SendingPic = () => {
  const { id: chatId } = useParams();
  const navigate = useNavigate();
  const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
  const currentPractitioner = JSON.parse(localStorage.getItem("practitioner") || '{}') as Practitioner;
  
  const [message, setMessage] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Generate previews when images are selected
  useEffect(() => {
    if (images.length > 0) {
      const newPreviews: string[] = [];
      images.forEach(image => {
        const reader = new FileReader();
        reader.onload = () => {
          newPreviews.push(reader.result as string);
          if (newPreviews.length === images.length) {
            setPreviews(newPreviews);
          }
        };
        reader.readAsDataURL(image);
      });
    } else {
      setPreviews([]);
    }
  }, [images]);

  // Clean up recording resources
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    
    const newImages = Array.from(e.target.files);
    
    if (images.length + newImages.length > MAX_IMAGES) {
      setError(`Maximum ${MAX_IMAGES} images allowed`);
      return;
    }
    
    const oversizedFiles = newImages.filter(file => file.size > 5 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      setError('Some files are too large (max 5MB each)');
      return;
    }
    
    setError('');
    setImages(prev => [...prev, ...newImages].slice(0, MAX_IMAGES)); 
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setError('');
  };

  const removeAudio = () => {
    setAudioBlob(null);
    setAudioUrl(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      
      mediaRecorder.ondataavailable = (e) => {
        audioChunksRef.current.push(e.data);
      };
      
      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const audioUrl = URL.createObjectURL(audioBlob);
        setAudioBlob(audioBlob);
        setAudioUrl(audioUrl);
      };
      
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      setError('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRecording(false);
      
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

const uploadFileToCloudinary = async (file: File | Blob, folder: string): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);
  formData.append('cloud_name', CLOUDINARY_CONFIG.cloudName);
  formData.append('folder', folder);

  const config = {
    onUploadProgress: (progressEvent: ProgressEvent) => {
      const percentCompleted = Math.round(
        (progressEvent.loaded * 100) / (progressEvent.total || 1)
      );
      setUploadProgress(percentCompleted);
    },
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  };

  const response = await axios.post<CloudinaryResponse>(
    CLOUDINARY_CONFIG.uploadUrl,
    formData,
    config
  );

  return response.data.secure_url;
};

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message && images.length === 0 && !audioBlob) return;

    try {
      setIsUploading(true);
      const picsUrl: string[] = [];
      let voiceUrl: string | null = null;

      // Upload images one by one
      for (let i = 0; i < images.length; i++) {
        const url = await uploadFileToCloudinary(images[i], 'chat_images');
        picsUrl.push(url);
        setUploadProgress(((i + 1) / (images.length + (audioBlob ? 1 : 0)) * 50));
      }

      // Upload audio if exists
      if (audioBlob) {
        const audioFile = new File([audioBlob], 'voice-message.wav', { type: 'audio/wav' });
        voiceUrl = await uploadFileToCloudinary(audioFile, 'chat_voices');
        setUploadProgress(100);
      }

      await axios.post<ServerResponse>(
        `${serverUrl}/api/chat/${chatId}/messages`,
        {
          senderUid: currentPractitioner.identifier,
          text: message,
          picsUrl: picsUrl.length > 0 ? picsUrl : undefined,
          voice: voiceUrl || undefined,
          voiceExtension: voiceUrl ? 'wav' : undefined
        }
      );

      setMessage('');
      setImages([]);
      removeAudio();
      navigate(-1);
    } catch (error) {
      console.error('Error sending message:', error);
      setError('Failed to send message. Please try again.');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-black p-4 md:p-8 flex items-center justify-center">
      <div className="w-full max-w-2xl bg-gray-100 rounded-xl shadow-2xl overflow-hidden">
        <div className="p-6 md:p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Send Media</h2>
            <button 
              onClick={() => navigate(-1)}
              className="flex items-center space-x-1 px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors rounded-lg hover:bg-gray-200"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              <span>Cancel</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type a message (optional)"
                className="w-full p-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm"
                rows={3}
                disabled={isUploading}
              />
            </div>

            {error && (
              <div className="p-3 bg-red-100 text-red-700 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Voice Recording Section */}
            <div className="space-y-3">
              <div className="flex items-center space-x-4">
                {!isRecording && !audioUrl ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    disabled={isUploading}
                    className="flex items-center space-x-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:bg-red-300"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                    </svg>
                    <span>Record Voice</span>
                  </button>
                ) : isRecording ? (
                  <div className="flex items-center space-x-4">
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="flex items-center space-x-2 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse"></div>
                      <span>Stop Recording ({formatTime(recordingTime)})</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center space-x-4 w-full">
                    <audio controls src={audioUrl || ''} className="flex-1" />
                    <button
                      type="button"
                      onClick={removeAudio}
                      className="p-2 text-red-500 hover:text-red-700"
                      disabled={isUploading}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {previews.length > 0 && (
              <div className="space-y-3">
                <div className="text-sm text-gray-600">
                  {images.length} of {MAX_IMAGES} images selected
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                  {previews.map((preview, index) => (
                    <div key={index} className="relative group" style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}>
                      <img 
                        src={preview} 
                        alt={`Preview ${index}`}
                        className="w-full h-full object-cover rounded-lg shadow-sm border border-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-red-600"
                        disabled={isUploading}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isUploading && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Uploading media...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-300 rounded-full h-2.5">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-blue-600 h-2.5 rounded-full transition-all duration-300" 
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageChange}
                  accept="image/*"
                  multiple
                  className="hidden"
                  disabled={isUploading || images.length >= MAX_IMAGES}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all shadow-sm text-sm ${
                    isUploading || images.length >= MAX_IMAGES
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                  disabled={isUploading || images.length >= MAX_IMAGES}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  <span>Add Images</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={isUploading || (message.trim() === '' && images.length === 0 && !audioBlob)}
                className={`flex items-center space-x-2 px-5 py-2 rounded-lg transition-all shadow-md text-sm ${
                  isUploading
                    ? 'bg-blue-400 text-white cursor-not-allowed'
                    : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 disabled:from-blue-300 disabled:to-blue-400'
                }`}
              >
                {isUploading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    <span>Send</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SendingPic;