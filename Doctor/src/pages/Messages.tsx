import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { format, isToday, isYesterday } from 'date-fns';
import Modal from 'react-modal';
import { 
  FaUserCircle, FaSearch, FaEllipsisV, FaPaperclip, FaSmile, 
  FaComment, FaArrowLeft, FaRegBell, 
  FaRegTrashAlt, FaRegUser, FaRegTimesCircle, FaExclamationCircle, 
  FaUserFriends, FaDownload, FaHome, FaUsers, FaNewspaper, FaRobot
} from 'react-icons/fa';
import { IoMdSend } from 'react-icons/io';
import type { Chat, Comment, Practitioner, Message } from '../types/Pharmacy';
import StatusBadge from '../components/ui/StatusBadge/index';
import { parseISO } from 'date-fns/parseISO';
import AI from '../components/cards/message/AI';
import GroupChat from '../components/cards/message/groupChat';

import { FaReply, FaCheck } from "react-icons/fa6";


Modal.setAppElement('#root');

const Messages = () => {
  const { correlationId, chatType } = useParams();
  const navigate = useNavigate();
  const currentPractitioner = JSON.parse(localStorage.getItem("practitioner") || '{}');
  const [practitioners, setPractitioners] = useState<Practitioner[]>([]);
  const [selectedPractitioner, setSelectedPractitioner] = useState<Practitioner | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [activeReactionPicker, setActiveReactionPicker] = useState<{
    type: 'message' | 'comment';
    messageId: string;
    commentId?: string;
  } | null>(null);
  const [isHighPriority, setIsHighPriority] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{url: string, messageId: string} | null>(null);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [profilePics, setProfilePics] = useState<Record<string, string | null>>({});
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeMenu, setActiveMenu] = useState(chatType || 'single');
  const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

  const [commentDialog, setCommentDialog] = useState<{
    open: boolean;
    message: Message | null;
    viewMode: boolean; 
    replyToComment: Comment | null;
  }>({
    open: false,
    message: null,
    viewMode: true,
    replyToComment: null
  });

  // Group messages by date
  const groupMessagesByDate = (messages: Message[]) => {
    const grouped: Record<string, Message[]> = {};
    
    messages.forEach(message => {
      const date = parseISO(message.timestamp);
      let dateKey;
      
      if (isToday(date)) {
        dateKey = 'Today';
      } else if (isYesterday(date)) {
        dateKey = 'Yesterday';
      } else {
        dateKey = format(date, 'MMMM d, yyyy');
      }
      
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(message);
    });
    
    return grouped;
  };

  const groupedMessages = groupMessagesByDate(messages);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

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

        if (correlationId && activeMenu === 'single') {
          const practitioner = filteredPractitioners.find(
            p => p.identifier === correlationId || p.practitionerId === correlationId
          );
          if (practitioner) {
            handlePractitionerSelect(practitioner);
          } else {
            console.warn(`No practitioner found with ID: ${correlationId}`);
            navigate('/messages/single', { replace: true });
          }
        }
      } catch (error) {
        console.error('Error fetching practitioners:', error);
      } finally {
        setLoading(false);
      }
    };

    if (activeMenu === 'single') {
      fetchPractitioners();
    }
  }, [currentPractitioner.practitionerId, correlationId, navigate, activeMenu]);

  const generateChatId = (otherParticipantId: string) => {
    const participants = [currentPractitioner.identifier, otherParticipantId].sort();
    return `single_${participants[0]}_${participants[1]}`;
  };

  const convertConversationToMessages = (conversation: unknown): Message[] => {
    if (!conversation || typeof conversation !== 'object') return [];
    
    const conversationRecord = conversation as Record<string, Message>;
    
    return Object.values(conversationRecord).sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  };

  const handlePractitionerSelect = async (practitioner: Practitioner) => {
    setChatLoading(true);
    setSelectedPractitioner(practitioner);
    navigate(`/messages/${practitioner.identifier}`, { replace: true });
    
    try {
      const chatId = generateChatId(practitioner.identifier);
      const response = await axios.get(`${serverUrl}/api/chat/${chatId}`);
      const chatData = response.data as Chat;
      
      const messagesArray = convertConversationToMessages(chatData.conversation);
      setMessages(messagesArray);
      setHasMoreMessages(messagesArray.length >= 20);
      
    } catch (error: unknown) {
      console.error('Error fetching chat:', error);
      
      if (typeof error === 'object' && error !== null && 'response' in error) {
        const axiosError = error as { response?: { status?: number } };
        if (axiosError.response?.status === 404) {
          try {
            await axios.post(`${serverUrl}/api/chat/single`, {
              creatorUid: currentPractitioner.identifier,
              otherParticipant: practitioner.identifier
            });
            setMessages([]);
          } catch (createError) {
            console.error('Error creating chat:', String(createError));
          }
        }
      } else if (error instanceof Error) {
        console.error('Error:', error.message);
      } else {
        console.error('Unexpected error:', String(error));
      }
    } finally {
      setChatLoading(false);
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const loadMoreMessages = async () => {
    if (!selectedPractitioner || loadingMore || !hasMoreMessages) return;
    
    setLoadingMore(true);
    try {
      const chatId = generateChatId(selectedPractitioner.identifier);
      const lastMessageId = messages[0]?.chat_uuid;
      const response = await axios.get(
        `${serverUrl}/api/chat/${chatId}/messages?before=${lastMessageId}&limit=20`
      );
      
      const newMessages = convertConversationToMessages(response.data);
      if (newMessages.length > 0) {
        setMessages(prev => [...newMessages, ...prev]);
      }
      setHasMoreMessages(newMessages.length >= 20);
    } catch (error) {
      console.error('Error loading more messages:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleScroll = useCallback(() => {
    if (!messagesContainerRef.current) return;
    
    const { scrollTop } = messagesContainerRef.current;
    if (scrollTop < 100 && hasMoreMessages && !loadingMore) {
      loadMoreMessages();
    }
  }, [hasMoreMessages, loadingMore]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => {
        container.removeEventListener('scroll', handleScroll);
      };
    }
  }, [handleScroll]);

  const sendNotification = async (recipientId: string, messageText: string, isComment: boolean) => {
    try {
      await axios.post(`${serverUrl}/api/notification`, {
        type: "message",
        sendTo: {
          all: false,
          special: {
            userUID2: recipientId
          }
        },
        origin: {
          originName: isComment ? "Comment" : "Message",
          priority: isHighPriority ? "high" : "normal"
        },
        message: {
          senderUID: currentPractitioner.identifier,
          text: messageText,
          comment: isComment
        }
      });
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedPractitioner || isSending) return;

    setIsSending(true);
    const tempId = `temp_${Date.now()}`;
    const tempMessage: Message = {
      chat_uuid: tempId,
      sender: currentPractitioner.identifier,    
      senderUID: currentPractitioner.identifier, 
      text: newMessage,                         
      message: newMessage,                      
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, tempMessage]);
    setNewMessage('');
    scrollToBottom();

    try {
      const chatId = generateChatId(selectedPractitioner.identifier);
      const response = await axios.post(
        `${serverUrl}/api/chat/${chatId}/messages`,
        {
          senderUid: currentPractitioner.identifier,
          text: newMessage
        }
      );

      const serverMessage = response.data as Message;
      setMessages(prev => prev.map(msg =>
        msg.chat_uuid === tempId
          ? {
              ...serverMessage,
              chat_uuid: serverMessage.chat_uuid,
              senderUID: serverMessage.senderUID,
              text: serverMessage.text,
              timestamp: serverMessage.timestamp
            }
          : msg
      ));

      await sendNotification(selectedPractitioner.identifier, newMessage, false);
    } catch (error) {
      console.error("Send failed:", error);
      setMessages(prev => prev.filter(msg => msg.chat_uuid !== tempId));
    } finally {
      setIsHighPriority(false);
      setIsSending(false);
    }
  };

  const handleAddReaction = async (messageId: string, emoji: string) => {
    if (!selectedPractitioner) return;
    
    try {
      const chatId = generateChatId(selectedPractitioner.identifier);
      await axios.post(
        `${serverUrl}/api/chat/${chatId}/messages/${messageId}/react/${currentPractitioner.identifier}`,
        { icon: emoji }
      );

      setMessages(prev => prev.map(msg => {
        if (msg.chat_uuid === messageId) {
          return {
            ...msg,
            react: {
              ...msg.react,
              [currentPractitioner.identifier]: emoji
            }
          };
        }
        return msg;
      }));
    } catch (error) {
      console.error('Error adding reaction:', error);
    }
  };

  const handleAddCommentReaction = async (messageId: string, commentId: string, emoji: string) => {
    if (!selectedPractitioner) return;
    
    try {
      const chatId = generateChatId(selectedPractitioner.identifier);
      await axios.post(
        `${serverUrl}/api/chat/${chatId}/messages/${messageId}/comment/${commentId}/react/${currentPractitioner.identifier}`,
        { icon: emoji }
      );

      setMessages(prev => prev.map(msg => {
        if (msg.chat_uuid === messageId && msg.comments && msg.comments[commentId]) {
          return {
            ...msg,
            comments: {
              ...msg.comments,
              [commentId]: {
                ...msg.comments[commentId],
                react: {
                  ...msg.comments[commentId].react,
                  [currentPractitioner.identifier]: emoji
                }
              }
            }
          };
        }
        return msg;
      }));
    } catch (error) {
      console.error('Error adding comment reaction:', error);
    }
  };

  const openCommentDialog = (message: Message, viewMode: boolean = true, replyToComment: Comment | null = null) => {
    setCommentDialog({
      open: true,
      message,
      viewMode,
      replyToComment
    });
    if (!viewMode) {
      setCommentText(replyToComment ? `@${replyToComment.sender === currentPractitioner.identifier ? 'You' : selectedPractitioner?.name} ` : '');
    }
  };

  const closeCommentDialog = () => {
    setCommentDialog({
      open: false,
      message: null,
      viewMode: true,
      replyToComment: null
    });
    setCommentText('');
  };

  const handleAddComment = async () => {
    if (!commentDialog.message || !commentText.trim() || !selectedPractitioner || isSending) return;
    
    setIsSending(true);
    try {
      const chatId = generateChatId(selectedPractitioner.identifier);
      await axios.post(
        `${serverUrl}/api/chat/${chatId}/messages/${commentDialog.message.chat_uuid}/comment/${currentPractitioner.identifier}`,
        { message: commentText }
      );

      setMessages(prev => prev.map(msg => {
        if (msg.chat_uuid === commentDialog.message?.chat_uuid) {
          const newComment = {
            sender: currentPractitioner.identifier,
            message: commentText,
            timestamp: new Date().toISOString(),
            react: {},
            replyTo: commentDialog.replyToComment ? {
              sender: commentDialog.replyToComment.sender,
              message: commentDialog.replyToComment.message
            } : undefined
          };
          
          return {
            ...msg,
            comments: {
              ...msg.comments,
              [`comment_${Date.now()}`]: newComment
            }
          };
        }
        return msg;
      }));

      if (selectedPractitioner) {
        await sendNotification(selectedPractitioner.identifier, commentText, true);
      }

      setCommentDialog(prev => ({ ...prev, viewMode: true }));
      setCommentText('');
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setIsHighPriority(false);
      setIsSending(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const filteredPractitioners = practitioners.filter(practitioner =>
    practitioner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    practitioner.identifier.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenReactionPicker = (
    type: 'message' | 'comment',
    messageId: string,
    commentId?: string
  ) => {
    setActiveReactionPicker({ type, messageId, commentId });
  };

  const renderProfilePic = (practitionerId: string, className: string) => {
    if (practitionerId === currentPractitioner.practitionerId && currentPractitioner.picURL) {
      return (
        <img 
          src={currentPractitioner.picURL} 
          alt="Profile" 
          className={`rounded-full object-cover ${className}`}
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/avatar.png';
            (e.target as HTMLImageElement).onerror = null;
          }}
        />
      );
    }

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

  const handleDownloadImage = (url: string, filename: string) => {
    fetch(url)
      .then(response => response.blob())
      .then(blob => {
        const blobUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename || 'download';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(blobUrl);
        document.body.removeChild(a);
      })
      .catch(error => console.error('Error downloading image:', error));
  };

const renderMessages = () => {
  if (chatLoading) {
    return (
      <div className="relative h-full overflow-hidden">
        {/* WhatsApp-style background */}
        <div className="absolute inset-0 opacity-5 bg-[url('https://web.whatsapp.com/img/bg-chat-tile-light_a4be512e7195b6b733d9110b408f075d.png')] bg-repeat" />
        
        <div className="relative h-full overflow-y-auto p-2" ref={messagesContainerRef}>
          {Object.entries(groupedMessages).map(([date, dateMessages]) => {
            let prevSender: string | null = null;
            
            return (
              <div key={date} className="relative mb-4">
                {/* Date bubble */}
                <div className="sticky top-2 z-10 flex justify-center mb-3">
                  <div className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full shadow-sm text-xs font-medium text-gray-500 border border-gray-200/80">
                    {date}
                  </div>
                </div>
                
                {/* Messages */}
                <div className="space-y-1.5">
                  {dateMessages.map((message) => {
                    const isCurrentUser = message.sender === currentPractitioner.identifier;
                    const isPreviousSameSender = message.sender === prevSender;
                    prevSender = message.sender;
                    
                    return (
                      <div 
                        key={message.chat_uuid} 
                        className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} px-2`}
                      >
                        <div className={`flex max-w-[85%] md:max-w-[65%] ${isCurrentUser ? 'flex-row-reverse' : ''}`}>
                          {/* Profile pic (only show for first message in sequence) */}
                          {!isCurrentUser && !isPreviousSameSender && (
                            <div className="flex-shrink-0 self-end mb-1 mr-2">
                              {renderProfilePic(selectedPractitioner?.practitionerId || '', "h-8 w-8")}
                            </div>
                          )}
                          
                          {/* Message bubble */}
                          <div 
                            className={`relative rounded-2xl p-3 ${isCurrentUser ? 
                              'bg-green-100 rounded-tr-none' : 
                              'bg-white rounded-tl-none'} shadow-sm`}
                          >
                            {/* Sender name (only for group chats) */}
                            {!isCurrentUser && selectedPractitioner && !isPreviousSameSender && (
                              <div className="font-semibold text-xs text-gray-700 mb-1">
                                {selectedPractitioner.name}
                              </div>
                            )}
                            
                            {/* Message text */}
                            <div className={`text-sm ${isCurrentUser ? 'text-gray-800' : 'text-gray-700'}`}>
                              {message.message}
                            </div>

                            {/* Image attachments */}
                            {message.picsUrl && Object.keys(message.picsUrl).length > 0 && (
                              <div className="grid grid-cols-1 gap-1.5 my-2">
                                {Object.entries(message.picsUrl).map(([key, picData]) => (
                                  <div key={key} className="relative group rounded-xl overflow-hidden">
                                    <img
                                      src={picData.url}
                                      alt="Chat attachment"
                                      className="w-full h-auto max-h-80 object-cover cursor-pointer transition-transform hover:scale-[1.02]"
                                      onClick={() => setSelectedImage({url: picData.url, messageId: message.chat_uuid})}
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                                      <button
                                        className="ml-auto bg-white/90 text-gray-800 p-1.5 rounded-full hover:bg-white transition-colors"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDownloadImage(picData.url, `chat-image-${message.chat_uuid}-${key}`);
                                        }}
                                        title="Download image"
                                      >
                                        <FaDownload size={12} />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            {/* Message metadata */}
                            <div className={`flex items-center justify-end mt-1 space-x-1.5 ${isCurrentUser ? 'text-gray-500' : 'text-gray-400'}`}>
                              <span className="text-[0.65rem]">
                                {format(new Date(message.timestamp), 'h:mm a')}
                              </span>
                              
                              {isCurrentUser && (
                                <span className="text-[0.7rem]">
                                  <FaCheck />
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 p-8">
        <div className="bg-green-100 p-6 rounded-full mb-4">
          <FaComment size={32} className="text-green-600" />
        </div>
        <p className="text-lg font-medium text-gray-700">No messages yet</p>
        <p className="text-sm mt-2 text-gray-500 text-center max-w-md">
          Start the conversation by sending your first message below
        </p>
      </div>
    );
  }

  return (
    <div 
      className="space-y-1 p-2 overflow-y-auto flex-1 pb-6" 
      ref={messagesContainerRef}
      style={{
        backgroundImage: "url('https://web.whatsapp.com/img/bg-chat-tile-light_a4be512e7195b6b733d9110b408f075d.png')",
        backgroundColor: '#e5ddd5',
        backgroundBlendMode: 'overlay',
        opacity: 0.95
      }}
    >
      {loadingMore && (
        <div className="flex justify-center py-2">
          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-green-500"></div>
        </div>
      )}
      
      {Object.entries(groupedMessages).map(([date, dateMessages]) => {
        let prevSender: string | null = null;
        
        return (
          <div key={date} className="relative">
            <div className="sticky top-2 z-10 flex justify-center mb-3">
              <div className="bg-white px-3 py-1 rounded-full shadow-sm text-xs font-medium text-gray-500 border border-gray-200">
                {date}
              </div>
            </div>
            
            <div className="space-y-1">
              {dateMessages.map((message) => {
                const isCurrentUser = message.sender === currentPractitioner.identifier;
                const isPreviousSameSender = message.sender === prevSender;
                prevSender = message.sender;
                
                return (
                  <div 
                    key={message.chat_uuid} 
                    className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} px-2`}
                  >
                    <div 
                      className={`max-w-xs md:max-w-md lg:max-w-lg xl:max-w-xl rounded-lg p-2 ${isCurrentUser ? 
                        'bg-green-100' : 
                        'bg-white'}`}
                      style={{
                        boxShadow: '0 1px 0.5px rgba(0,0,0,0.13)'
                      }}
                    >
                      {!isCurrentUser && selectedPractitioner && !isPreviousSameSender && (
                        <div className="flex items-center mb-1">
                          {renderProfilePic(selectedPractitioner.practitionerId, "h-5 w-5 rounded-full mr-2")}
                          <span className="font-semibold text-xs text-gray-700">
                            {selectedPractitioner.name}
                          </span>
                        </div>
                      )}
                      
                      <div className={`text-sm ${isCurrentUser ? 'text-gray-800' : 'text-gray-700'}`}>
                        {message.message}
                      </div>

                      {message.picsUrl && Object.keys(message.picsUrl).length > 0 && (
                        <div className="grid grid-cols-1 gap-1 my-2">
                          {Object.entries(message.picsUrl).map(([key, picData]) => (
                            <div key={key} className="relative group">
                              <img
                                src={picData.url}
                                alt="Chat attachment"
                                className="rounded-lg max-h-60 object-cover cursor-pointer w-full"
                                onClick={() => setSelectedImage({url: picData.url, messageId: message.chat_uuid})}
                              />
                              <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  className="bg-black bg-opacity-50 text-white p-1 rounded-full hover:bg-opacity-70"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDownloadImage(picData.url, `chat-image-${message.chat_uuid}-${key}`);
                                  }}
                                  title="Download image"
                                >
                                  <FaDownload size={12} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      
                      <div className="flex items-center justify-end mt-1 space-x-2">
                        <span className={`text-xs ${isCurrentUser ? 'text-gray-500' : 'text-gray-400'}`}>
                          {format(new Date(message.timestamp), 'h:mm a')}
                        </span>
                        
                        {isCurrentUser && (
                          <span className="text-xs text-gray-400">
                            <FaCheck />
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-3 mt-1">
                        <button 
                          className="text-gray-400 hover:text-green-600 transition-colors"
                          onClick={() => handleOpenReactionPicker('message', message.chat_uuid)}
                        >
                          {message.react?.[currentPractitioner.identifier] ? (
                            <span className="text-sm">
                              {message.react[currentPractitioner.identifier]}
                            </span>
                          ) : (
                            <FaSmile className="text-sm" />
                          )}
                        </button>
                        
                        <button 
                          className="text-gray-400 hover:text-green-600 transition-colors"
                          onClick={() => openCommentDialog(message, false)}
                        >
                          <FaReply className="text-sm" />
                        </button>
                        
                        {message.comments && Object.keys(message.comments).length > 0 && (
                          <button 
                            className="text-xs text-gray-400 hover:text-green-600"
                            onClick={() => openCommentDialog(message, true)}
                          >
                            {Object.keys(message.comments).length} replies
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      <div ref={messagesEndRef} />
    </div>
  );
};

  const renderChatTypeContent = () => {
    switch (activeMenu) {
      case 'single':
        return (
          <>
            <div className="p-1 border-b border-gray-200  flex items-center justify-between shadow-sm "

            >
              <div className="flex items-center bg-white-50/50">
                <button 
                  className="md:hidden p-2 mr-2 rounded-lg hover:bg-gray-100"
                  onClick={() => setSelectedPractitioner(null)}
                >
                  <FaArrowLeft className="text-gray-500" />
                </button>
                <div className="flex items-center">
                  {selectedPractitioner && renderProfilePic(selectedPractitioner.practitionerId, "h-10 w-10")}
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-gray-900">{selectedPractitioner?.name || 'Select a practitioner'}</h3>
                    <p className="text-xs text-gray-500">Active now</p>
                  </div>
                </div>
              </div>
              
              <div className="relative">
                <button 
                  className="p-2 rounded-lg hover:bg-gray-100"
                  onClick={() => setShowSettings(!showSettings)}
                >
                  <FaEllipsisV className="text-gray-500" />
                </button>
                
                {showSettings && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg py-1 z-10 border border-gray-200">
                    <button className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center">
                      <FaRegUser className="mr-2 text-gray-500" />
                      View Profile
                    </button>
                    <button className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center">
                      <FaRegBell className="mr-2 text-gray-500" />
                      Mute Notifications
                    </button>
                    <div className="border-t border-gray-200 my-1"></div>
                    <button className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center">
                      <FaRegTrashAlt className="mr-2" />
                      Delete Chat
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Messages Container */}
            <div className="flex-1 overflow-hidden flex flex-col" >
              {renderMessages()}
            </div>

            {/* Message Input */}
            {selectedPractitioner && (
              <div className="p-2 border-t border-gray-200 ">
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">
                    {renderProfilePic(currentPractitioner.practitionerId, "h-9 w-9")}
                  </div>
                  <div className="flex-1 bg-gray-50/50 rounded-xl px-4 py-2 flex
                   items-center border border-gray-200 focus-within:border-blue-500
                    focus-within:ring-2 focus-within:ring-blue-100/50 transition-all">
                    <input
                      ref={inputRef}
                      type="text"
                      placeholder="Write a message..."
                      className="flex-1  focus:outline-none text-sm"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    />
                    <div className="flex space-x-2 text-gray-500">
                      <button 
                        className="p-1 hover:text-blue-600/50 rounded-full hover:bg-blue-50"
                        onClick={() => {
                          if (selectedPractitioner) {
                            const chatId = generateChatId(selectedPractitioner.identifier);
                            navigate(`/pic/${chatId}`);
                          }
                        }}
                      >
                        <FaPaperclip />
                      </button>
                      <button className="p-1 hover:text-blue-600 rounded-full hover:bg-blue-50">
                        <FaSmile />
                      </button>
                      <button 
                        className={`p-1 rounded-full hover:bg-blue-50 ${
                          isHighPriority ? 'text-red-500 hover:text-red-600' : 'hover:text-blue-600'
                        }`}
                        onClick={() => setIsHighPriority(!isHighPriority)}
                        title={isHighPriority ? "High priority" : "Normal priority"}
                      >
                        <FaExclamationCircle />
                      </button>
                    </div>
                  </div>
                  <button
                    className={`p-3 rounded-full ${
                      newMessage.trim() 
                        ? isSending
                          ? 'bg-blue-400 text-white cursor-not-allowed'
                          : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md' 
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    } transition-all flex items-center justify-center`}
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || isSending}
                  >
                    {isSending ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                    ) : (
                      <IoMdSend size={18} />
                    )}
                  </button>
                </div>
              </div>
            )}
          </>
        );
      case 'group':
        return (
          <GroupChat/>
        );
      case 'news':
        return (
          <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 p-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-full mb-4">
              <FaNewspaper className="text-3xl text-blue-500" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-1">News Room</h3>
            <p className="text-sm text-gray-500 text-center max-w-md">
              Stay updated with the latest announcements and news
            </p>
            <button 
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              onClick={() => console.log('View news')}
            >
              View Announcements
            </button>
          </div>
        );
      case 'ai':
        return (
          <AI/>
        );
      default:
        return (
          <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 p-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-full mb-4">
              <FaUserFriends className="text-3xl text-blue-500" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-1">Select a practitioner</h3>
            <p className="text-sm text-gray-500 text-center max-w-md">
              Choose a practitioner from the sidebar to start a conversation or view your message history
            </p>
          </div>
        );
    }
  };

  if (loading && activeMenu === 'single') {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
          <p className="text-gray-600">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex bg-gray-50 h-screen w-full">
      {/* Compact Sidebar Menu */}
      <div className="w-full border-r flex border-gray-200 bg-white items-start pb-4 space-y-4 shadow-sm"
    
       style={{
               backgroundImage: "url('https://www.heropatterns.com/static/svg/xs-light.svg')",
               backgroundBlendMode: "multiply",
               backgroundColor: "rgba(231, 231, 231, 0.98)"
             }}
            >
          <div className='w-13 py-4 space-y-2 items-center ml-1'>
          <button 
          className={`p-3 rounded-xl ${activeMenu === 'single' ? 'bg-white/50 text-blue-600' : 'text-gray-500 hover:bg-gray-100/50'}`}
          onClick={() => {
            setActiveMenu('single');
            navigate('/messages/single');
          }}
          title="Single Chat"
        >
          <FaUserCircle size={20} className='text-gray-600' />
        </button>
        
        <button 
          className={`p-3 rounded-xl ${activeMenu === 'group' ? 'bg-white/50 text-blue-600' : 'text-gray-500 hover:bg-gray-100/50'}`}
          onClick={() => {
            setActiveMenu('group');
            navigate('/messages/group');
          }}
          title="Group Chat"
        >
          <FaUsers size={20}  className='text-gray-600'/>
        </button>
        
        <button 
          className={`p-3 rounded-xl ${activeMenu === 'news' ? 'bg-white/50 text-blue-600' : 'text-gray-500 hover:bg-gray-100/50'}`}
          onClick={() => {
            setActiveMenu('news');
            navigate('/messages/news');
          }}
          title="News Room"
        >
          <FaNewspaper size={20}  className='text-gray-600'/>
        </button>
        
        <button 
          className={`p-3 rounded-xl ${activeMenu === 'ai' ? 'bg-white/50 text-blue-600' : 'text-gray-500 hover:bg-gray-100/50'}`}
          onClick={() => {
            setActiveMenu('ai');
            navigate('/messages/ai');
          }}
          title="AI Chat"
        >
          <FaRobot size={20}  className='text-gray-600'/>
        </button>
        
        <div className="border-t border-gray-800 w-8 mx-auto"></div>
        
        <button 
          className="p-3 rounded-xl text-gray-500 hover:bg-gray-100/50"
          onClick={() => navigate('/dashboard')}
          title="Dashboard"
        >
          <FaHome size={20}  className='text-gray-600'/>
        </button>
      </div>
      <div className='pt-3 mx-2 h-full flex w-full'>
        {/* Practitioners List (only for single chat) */}
      {activeMenu === 'single' && (
        <div className="w-64 border-r border-gray-200 bg-white/50 flex flex-col shadow-sm rounded-l-2xl">
          <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-50/50 to-blue-100/70 rounded-l-2xl rounded-br-2xl">
            <div className="flex items-center justify-between">
              <h1 className="text-lg font-semibold text-gray-800">Messages</h1>
              <StatusBadge status="active" count={practitioners.length} />
            </div>
            
            <div className="mt-3 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FaSearch className="text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search practitioners..."
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredPractitioners.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                <FaUserFriends className="mx-auto text-gray-300 text-2xl mb-2" />
                <p className="text-sm">No practitioners found</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {filteredPractitioners.map((practitioner) => (
                  <li
                    key={practitioner.practitionerId}
                    className={`p-3 hover:bg-gray-50 cursor-pointer transition-colors ${
                      selectedPractitioner?.practitionerId === practitioner.practitionerId 
                        ? 'bg-blue-50 border-l-4 border-blue-500' 
                        : ''
                    }`}
                    onClick={() => handlePractitionerSelect(practitioner)}
                  >
                    <div className="flex items-center">
                      {renderProfilePic(practitioner.practitionerId, "h-10 w-10 rounded-full border-2 border-white shadow-sm")}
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
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full w-full overflow-hidden bg-white border-l border-gray-200 rounded=2xl">
        {renderChatTypeContent()}
      </div>
      </div>
      

      </div>
       
      {/* Comment Dialog */}
      {commentDialog.open && commentDialog.message && (
        <Modal
          isOpen={commentDialog.open}
          onRequestClose={closeCommentDialog}
          className="modal-content"
          overlayClassName="modal-overlay"
          style={{
            content: {
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '90%',
              maxWidth: '600px',
              maxHeight: '80vh',
              padding: '0',
              border: 'none',
              borderRadius: '12px',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
            },
            overlay: {
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              zIndex: 1000
            }
          }}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-h-[80vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {commentDialog.viewMode 
                    ? `Conversation (${Object.keys(commentDialog.message.comments || {}).length} replies)`
                    : commentDialog.replyToComment ? 'Replying to comment' : 'Add your thoughts'}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  {format(new Date(commentDialog.message.timestamp), 'MMMM d, yyyy h:mm a')}
                </p>
              </div>
              <button 
                onClick={closeCommentDialog}
                className="p-2 rounded-full bg-white text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors shadow-sm"
              >
                <FaRegTimesCircle size={18} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6" style={{ scrollbarWidth: 'thin' }}>
              {/* Original Message */}
              <div className="mb-6 bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                <div className="flex items-start space-x-3">
                  {commentDialog.message.sender === currentPractitioner.identifier ? (
                    renderProfilePic(currentPractitioner.practitionerId, "h-10 w-10")
                  ) : selectedPractitioner ? (
                    renderProfilePic(selectedPractitioner.practitionerId, "h-10 w-10")
                  ) : (
                    <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <FaUserCircle className="h-8 w-8 text-blue-500" />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-baseline justify-between">
                      <p className="text-sm font-medium text-gray-900">
                        {commentDialog.message.sender === currentPractitioner.identifier 
                          ? 'You' 
                          : selectedPractitioner?.name}
                      </p>
                      <span className="text-xs text-gray-400">
                        Original message
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 mt-2">
                      {commentDialog.message.message}
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Comments */}
              <div className="space-y-4">
                {commentDialog.message.comments && Object.entries(commentDialog.message.comments).map(([commentId, comment]) => {
                  const isCurrentUser = comment.sender === currentPractitioner.identifier;
                  
                  return (
                    <div key={commentId} className="flex items-start space-x-3">
                      {isCurrentUser ? (
                        renderProfilePic(currentPractitioner.practitionerId, "h-8 w-8")
                      ) : selectedPractitioner ? (
                        renderProfilePic(selectedPractitioner.practitionerId, "h-8 w-8")
                      ) : (
                        <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                          <FaUserCircle className="h-6 w-6 text-blue-500" />
                        </div>
                      )}
                      
                      <div className="flex-1">
                        <div className={`rounded-lg p-3 ${
                          isCurrentUser 
                            ? 'bg-blue-50 border border-blue-100'
                            : 'bg-gray-50 border border-gray-200'
                        }`}>
                          <div className="flex items-baseline justify-between">
                            <p className="text-sm font-medium text-gray-900">
                              {comment.sender === currentPractitioner.identifier ? 'You' : selectedPractitioner?.name}
                            </p>
                            <p className="text-xs text-gray-400">
                              {comment.timestamp && format(new Date(comment.timestamp), 'MMM d, h:mm a')}
                            </p>
                          </div>
                          
                          {comment.replyTo && (
                            <div className="text-xs text-gray-500 mt-1 mb-2">
                              Replying to <span className="font-medium">
                                {comment.replyTo.sender === currentPractitioner.identifier ? 'yourself' : selectedPractitioner?.name}
                              </span>
                            </div>
                          )}
                          
                          <p className="text-sm text-gray-700 mt-1">
                            {comment.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {!commentDialog.viewMode && (
              <div className="p-4 border-t border-gray-200 bg-white">
                <div className="relative">
                  <textarea
                    className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={3}
                    placeholder={
                      commentDialog.replyToComment 
                        ? `Replying to ${commentDialog.replyToComment.sender === currentPractitioner.identifier ? 'yourself' : selectedPractitioner?.name}...`
                        : 'Add to the discussion...'
                    }
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    autoFocus
                  />
                  <div className="absolute right-3 bottom-3 flex items-center space-x-2">
                    <button 
                      className={`p-1 rounded-full ${
                        isHighPriority ? 'text-red-500' : 'text-gray-400 hover:text-gray-600'
                      }`}
                      onClick={() => setIsHighPriority(!isHighPriority)}
                    >
                      <FaExclamationCircle />
                    </button>
                    <button className="p-1 text-gray-400 hover:text-blue-600 rounded-full">
                      <FaSmile />
                    </button>
                  </div>
                </div>
                
                <div className="flex justify-end mt-3 space-x-2">
                  <button
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg"
                    onClick={closeCommentDialog}
                  >
                    Cancel
                  </button>
                  <button
                    className={`px-4 py-2 text-sm font-medium text-white rounded-lg ${
                      commentText.trim() 
                        ? isSending
                          ? 'bg-blue-400 cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700' 
                        : 'bg-gray-300 cursor-not-allowed'
                    } flex items-center justify-center min-w-[100px]`}
                    onClick={handleAddComment}
                    disabled={!commentText.trim() || isSending}
                  >
                    {isSending ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                    ) : (
                      commentDialog.replyToComment ? 'Post Reply' : 'Post Comment'
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Image Preview Modal */}
      {selectedImage && (
        <Modal
          isOpen={!!selectedImage}
          onRequestClose={() => setSelectedImage(null)}
          className="modal-content"
          overlayClassName="modal-overlay"
          style={{
            content: {
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '90%',
              maxWidth: '800px',
              maxHeight: '90vh',
              padding: '0',
              border: 'none',
              borderRadius: '12px',
              backgroundColor: 'transparent',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center'
            },
            overlay: {
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              zIndex: 1000
            }
          }}
        >
          <div className="relative max-w-4xl max-h-screen">
            <button 
              onClick={() => setSelectedImage(null)}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 p-2"
            >
              <FaRegTimesCircle size={24} />
            </button>
            <img 
              src={selectedImage.url} 
              alt="Full size" 
              className="max-h-[90vh] max-w-full object-contain"
            />
            <div className="absolute bottom-4 right-4">
              <button
                className="bg-black bg-opacity-50 text-white p-3 rounded-full hover:bg-opacity-70"
                onClick={() => handleDownloadImage(selectedImage.url, `chat-image-${selectedImage.messageId}`)}
              >
                <FaDownload size={18} />
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Reaction Picker */}
      {activeReactionPicker && (
        <Modal
          isOpen={!!activeReactionPicker}
          onRequestClose={() => setActiveReactionPicker(null)}
          className="modal-content"
          overlayClassName="modal-overlay"
          style={{
            content: {
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 'fit-content',
              padding: '0',
              borderRadius: '12px',
              border: 'none',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              backgroundColor: 'transparent'
            },
            overlay: {
              backgroundColor: 'rgba(0, 0, 0, 0.1)',
              zIndex: 1000
            }
          }}
        >
          <div className="bg-white p-3 rounded-xl shadow-lg">
            <div className="flex space-x-2">
              {['👍', '❤️', '😂', '😮', '😢'].map(emoji => (
                <button
                  key={emoji}
                  className="text-2xl p-2 hover:bg-gray-100 rounded-full transition-colors"
                  onClick={() => {
                    if (activeReactionPicker.type === 'message') {
                      handleAddReaction(activeReactionPicker.messageId, emoji);
                    } else if (activeReactionPicker.commentId) {
                      handleAddCommentReaction(
                        activeReactionPicker.messageId, 
                        activeReactionPicker.commentId, 
                        emoji
                      );
                    }
                    setActiveReactionPicker(null);
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Messages;