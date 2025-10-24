import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { format, isToday, isYesterday } from 'date-fns';
import Modal from 'react-modal';
import { 
  FaUserCircle, FaSearch, FaEllipsisV, FaPaperclip, FaSmile, 
  FaThumbsUp, FaComment, 
  FaRegTrashAlt, FaRegUser, FaRegTimesCircle, FaExclamationCircle, 
  FaUserFriends, FaDownload, FaUsers, FaPlus, 
} from 'react-icons/fa';
import { IoMdSend } from 'react-icons/io';
import type { GroupChat, Message, Comment, ParticipantRole } from '../../../types/Pharmacy';
import StatusBadge from '../../../components/ui/StatusBadge/index';
import { parseISO } from 'date-fns/parseISO';

Modal.setAppElement('#root');

const GroupChatComponent = () => {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const currentPractitioner = JSON.parse(localStorage.getItem("practitioner") || '{}');
  const [groups, setGroups] = useState<GroupChat[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<GroupChat | null>(null);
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
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupMembers, setNewGroupMembers] = useState('');
  const [participants, setParticipants] = useState<Record<string, ParticipantRole>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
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
    const fetchGroups = async () => {
      try {
        const response = await axios.get(`${serverUrl}/api/chat/groups/all`);
        const groupsData = response.data as GroupChat[];
        
        // Filter groups where current user is a participant
        const userGroups = groupsData.filter(group => 
          group.participants.roles[currentPractitioner.identifier]
        );
        
        setGroups(userGroups);

        if (groupId) {
          const group = userGroups.find(g => g.correlationID === groupId);
          if (group) {
            handleGroupSelect(group);
          } else {
            console.warn(`No group found with ID: ${groupId}`);
            navigate('/messages/group', { replace: true });
          }
        }
      } catch (error) {
        console.error('Error fetching groups:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchGroups();
  }, [currentPractitioner.identifier, groupId, navigate]);

  const convertConversationToMessages = (conversation: Record<string, Message>) => {
    if (!conversation) return [];
    return Object.values(conversation).sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  };

  const handleGroupSelect = async (group: GroupChat) => {
    setChatLoading(true);
    setSelectedGroup(group);
    setParticipants(group.participants.roles);
    navigate(`/messages/group/${group.correlationID}`, { replace: true });
    
    try {
      const messagesArray = convertConversationToMessages(group.conversation);
      setMessages(messagesArray);
    } catch (error) {
      console.error('Error fetching group messages:', error);
    } finally {
      setChatLoading(false);
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const createNewGroup = async () => {
    if (!newGroupName.trim()) return;

    try {
      const initialParticipants: { uid: string; roleId: ParticipantRole }[] = newGroupMembers.split(',')
        .map(member => member.trim())
        .filter(member => member)
        .map(member => ({ uid: member, roleId: 'normal' }));

      // Add current user as admin
      initialParticipants.push({
        uid: currentPractitioner.identifier,
        roleId: 'admin'
      });

      const response = await axios.post(`${serverUrl}/api/group`, {
        creatorUid: currentPractitioner.identifier,
        groupName: newGroupName,
        initialParticipants
      });

      const newGroup = response.data as GroupChat;
      setGroups(prev => [...prev, newGroup]);
      setShowCreateGroupModal(false);
      setNewGroupName('');
      setNewGroupMembers('');
    } catch (error) {
      console.error('Error creating group:', error);
    }
  };

  const sendGroupNotification = async (messageText: string, isComment: boolean) => {
    if (!selectedGroup) return;
    
    try {
      await axios.post(`${serverUrl}/api/notification`, {
        type: "group_message",
        sendTo: {
          all: false,
          special: {
            groupID: selectedGroup.correlationID
          }
        },
        origin: {
          originName: isComment ? "Group Comment" : "Group Message",
          priority: isHighPriority ? "high" : "normal"
        },
        message: {
          senderUID: currentPractitioner.identifier,
          text: messageText,
          comment: isComment,
          groupName: selectedGroup.group_name
        }
      });
    } catch (error) {
      console.error('Error sending group notification:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedGroup || isSending) return;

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
      const response = await axios.post(
        `${serverUrl}/api/chat/${selectedGroup.correlationID}/messages`,
        {
          senderUid: currentPractitioner.identifier,
          text: newMessage
        }
      );

      const serverMessage = response.data as Message;
      setMessages(prev => prev.map(msg =>
        msg.chat_uuid === tempId ? serverMessage : msg
      ));

      await sendGroupNotification(newMessage, false);
    } catch (error) {
      console.error("Send failed:", error);
      setMessages(prev => prev.filter(msg => msg.chat_uuid !== tempId));
    } finally {
      setIsHighPriority(false);
      setIsSending(false);
    }
  };

  const handleAddReaction = async (messageId: string, emoji: string) => {
    if (!selectedGroup) return;
    
    try {
      await axios.post(
        `${serverUrl}/api/chat/${selectedGroup.correlationID}/messages/${messageId}/react/${currentPractitioner.identifier}`,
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
    if (!selectedGroup) return;
    
    try {
      await axios.post(
        `${serverUrl}/api/chat/${selectedGroup.correlationID}/messages/${messageId}/comment/${commentId}/react/${currentPractitioner.identifier}`,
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
      setCommentText(replyToComment ? `@${replyToComment.sender === currentPractitioner.identifier ? 'You' : replyToComment.sender} ` : '');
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
    if (!commentDialog.message || !commentText.trim() || !selectedGroup || isSending) return;
    
    setIsSending(true);
    try {
      await axios.post(
        `${serverUrl}/api/chat/${selectedGroup.correlationID}/messages/${commentDialog.message.chat_uuid}/comment/${currentPractitioner.identifier}`,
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

      await sendGroupNotification(commentText, true);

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

  const filteredGroups = groups.filter(group =>
    group.group_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    group.correlationID.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenReactionPicker = (
    type: 'message' | 'comment',
    messageId: string,
    commentId?: string
  ) => {
    setActiveReactionPicker({ type, messageId, commentId });
  };

  const renderProfilePic = (_userId: string, className: string) => {
    // In a real app, you'd fetch profile pictures for each user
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
        <div className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      );
    }

    if (messages.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-gray-500 p-8">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-full mb-4">
            <FaUsers className="text-3xl text-blue-500" />
          </div>
          <p className="text-lg font-medium text-gray-700">No messages yet</p>
          <p className="text-sm mt-2 text-gray-500">Start the conversation by sending a message</p>
        </div>
      );
    }

    return (
      <div 
        className="space-y-4 p-6 overflow-y-auto flex-1 pb-6" 
        ref={messagesContainerRef}
        style={{
          background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
          scrollbarWidth: 'thin',
          scrollbarColor: '#cbd5e1 #f1f5f9',
        }}
      >
        {Object.entries(groupedMessages).map(([date, dateMessages]) => (
          <div key={date} className="relative">
            <div className="sticky top-2 z-10 flex justify-center">
              <div className="bg-white px-3 py-1 rounded-full shadow-sm text-xs font-medium text-gray-500 border border-gray-200">
                {date}
              </div>
            </div>
            
            <div className="space-y-4 mt-4">
              {dateMessages.map((message) => {
                const isCurrentUser = message.sender === currentPractitioner.identifier;
                
                return (
                  <div key={message.chat_uuid} className="space-y-2">
                    <div className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-xs md:max-w-md lg:max-w-lg xl:max-w-xl`}>
                        <div className={`rounded-xl p-4 ${isCurrentUser ? 
                          'bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-md' : 
                          'bg-white text-gray-800 shadow-sm border border-gray-200'}`}
                        >
                          <div className="flex items-center mb-2">
                            {!isCurrentUser && (
                              <span className="font-semibold text-sm mr-2">
                                {message.sender}
                              </span>
                            )}
                            <span className={`text-xs ${isCurrentUser ? 'text-blue-100' : 'text-gray-500'}`}>
                              {format(new Date(message.timestamp), 'h:mm a')}
                            </span>
                          </div>
                          
                          <div className={`text-sm mb-3 ${isCurrentUser ? 'text-white' : 'text-gray-700'}`}>
                            {message.message}
                          </div>

                          {message.picsUrl && Object.keys(message.picsUrl).length > 0 && (
                            <div className="grid grid-cols-1 gap-2 mb-3">
                              {Object.entries(message.picsUrl).map(([key, picData]) => (
                                <div key={key} className="relative group">
                                  <img
                                    src={picData.url}
                                    alt="Chat attachment"
                                    className="rounded-lg max-h-60 object-contain cursor-pointer"
                                    onClick={() => setSelectedImage({url: picData.url, messageId: message.chat_uuid})}
                                  />
                                  <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                      className="bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDownloadImage(picData.url, `chat-image-${message.chat_uuid}-${key}`);
                                      }}
                                      title="Download image"
                                    >
                                      <FaDownload size={14} />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          
                          <div className={`flex items-center space-x-4 text-xs ${isCurrentUser ? 'text-blue-100' : 'text-gray-500'}`}>
                            <button 
                              className={`flex items-center hover:scale-110 transition-transform ${isCurrentUser ? 'hover:text-white' : 'hover:text-blue-600'}`}
                              onClick={() => handleOpenReactionPicker('message', message.chat_uuid)}
                            >
                              {message.react?.[currentPractitioner.identifier] ? (
                                <span className="mr-1">
                                  {message.react[currentPractitioner.identifier]}
                                </span>
                              ) : (
                                <FaThumbsUp className="mr-1" />
                              )}
                              {Object.values(message.react || {}).length > 0 && (
                                <span>{Object.values(message.react || {}).length}</span>
                              )}
                            </button>
                            
                            <button 
                              className={`hover:scale-110 transition-transform flex items-center ${isCurrentUser ? 'hover:text-white' : 'hover:text-blue-600'}`}
                              onClick={() => openCommentDialog(message, false)}
                            >
                              <FaComment className="mr-1" />
                              Reply
                            </button>
                            
                            {message.comments && Object.keys(message.comments).length > 0 && (
                              <button 
                                className={`hover:scale-110 transition-transform ${isCurrentUser ? 'hover:text-white' : 'hover:text-blue-600'}`}
                                onClick={() => openCommentDialog(message, true)}
                              >
                                View replies ({Object.keys(message.comments).length})
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
    );
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
          <p className="text-gray-600">Loading groups...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex bg-gray-50 h-[calc(100vh)]">
      {/* Groups List */}
      <div className="w-64 border-r border-gray-200 bg-white flex flex-col h-full shadow-sm">
        <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-semibold text-gray-800">Groups</h1>
            <StatusBadge status="active" count={groups.length} />
          </div>
          
          <div className="mt-3 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaSearch className="text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search groups..."
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <button
            className="w-full py-3 px-4 text-left text-sm font-medium text-blue-600 hover:bg-blue-50 flex items-center border-b border-gray-100"
            onClick={() => setShowCreateGroupModal(true)}
          >
            <FaPlus className="mr-2" />
            Create New Group
          </button>

          {filteredGroups.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <FaUserFriends className="mx-auto text-gray-300 text-2xl mb-2" />
              <p className="text-sm">No groups found</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {filteredGroups.map((group) => (
                <li
                  key={group.correlationID}
                  className={`p-3 hover:bg-gray-50 cursor-pointer transition-colors ${
                    selectedGroup?.correlationID === group.correlationID 
                      ? 'bg-blue-50 border-l-4 border-blue-500' 
                      : ''
                  }`}
                  onClick={() => handleGroupSelect(group)}
                >
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <FaUsers className="text-blue-500" />
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-gray-900">{group.group_name}</h3>
                      <p className="text-xs text-gray-500">
                        {Object.keys(group.participants.roles).length} members
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-white border-l border-gray-200">
        {selectedGroup ? (
          <>
            <div className="p-4 border-b border-gray-200 bg-white flex items-center justify-between shadow-sm">
              <div className="flex items-center">
                <div className="flex items-center">
                  <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <FaUsers className="text-blue-500" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-gray-900">{selectedGroup.group_name}</h3>
                    <p className="text-xs text-gray-500">
                      {Object.keys(participants).length} members
                    </p>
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
                    <button 
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                      onClick={() => {
                        setShowSettings(false);
                        // Implement view participants functionality
                      }}
                    >
                      <FaUserFriends className="mr-2 text-gray-500" />
                      View Participants
                    </button>
                    <button 
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                      onClick={() => {
                        setShowSettings(false);
                        // Implement group settings functionality
                      }}
                    >
                      <FaRegUser className="mr-2 text-gray-500" />
                      Group Settings
                    </button>
                    <div className="border-t border-gray-200 my-1"></div>
                    <button 
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center"
                      onClick={() => {
                        setShowSettings(false);
                        // Implement leave group functionality
                      }}
                    >
                      <FaRegTrashAlt className="mr-2" />
                      Leave Group
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Messages Container */}
            <div className="flex-1 overflow-hidden flex flex-col">
              {renderMessages()}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-200 bg-white">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  {renderProfilePic(currentPractitioner.identifier, "h-10 w-10")}
                </div>
                <div className="flex-1 bg-gray-50 rounded-xl px-4 py-2 flex items-center border border-gray-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="Write a message..."
                    className="flex-1 bg-transparent focus:outline-none text-sm"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  />
                  <div className="flex space-x-2 text-gray-500">
                    <button className="p-1 hover:text-blue-600 rounded-full hover:bg-blue-50">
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
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 p-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-full mb-4">
              <FaUsers className="text-3xl text-blue-500" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-1">Select a group</h3>
            <p className="text-sm text-gray-500 text-center max-w-md">
              Choose a group from the sidebar to start a conversation or create a new group
            </p>
          </div>
        )}
      </div>

      {/* Create Group Modal */}
      {showCreateGroupModal && (
        <Modal
          isOpen={showCreateGroupModal}
          onRequestClose={() => setShowCreateGroupModal(false)}
          className="modal-content"
          overlayClassName="modal-overlay"
          style={{
            content: {
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '90%',
              maxWidth: '500px',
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
          <div className="bg-white rounded-xl shadow-xl w-full flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">Create New Group</h3>
              <button 
                onClick={() => setShowCreateGroupModal(false)}
                className="p-2 rounded-full bg-white text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors shadow-sm"
              >
                <FaRegTimesCircle size={18} />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Group Name</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter group name"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Add Members</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter user IDs, separated by commas"
                  value={newGroupMembers}
                  onChange={(e) => setNewGroupMembers(e.target.value)}
                />
                <p className="mt-1 text-xs text-gray-500">
                  You will be added as the group admin
                </p>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-200 bg-white flex justify-end space-x-3">
              <button
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg"
                onClick={() => setShowCreateGroupModal(false)}
              >
                Cancel
              </button>
              <button
                className={`px-4 py-2 text-sm font-medium text-white rounded-lg ${
                  newGroupName.trim() 
                    ? 'bg-blue-600 hover:bg-blue-700' 
                    : 'bg-gray-300 cursor-not-allowed'
                }`}
                onClick={createNewGroup}
                disabled={!newGroupName.trim()}
              >
                Create Group
              </button>
            </div>
          </div>
        </Modal>
      )}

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
                    renderProfilePic(currentPractitioner.identifier, "h-10 w-10")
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
                          : commentDialog.message.sender}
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
                        renderProfilePic(currentPractitioner.identifier, "h-8 w-8")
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
                              {comment.sender === currentPractitioner.identifier ? 'You' : comment.sender}
                            </p>
                            <p className="text-xs text-gray-400">
                              {comment.timestamp && format(new Date(comment.timestamp), 'MMM d, h:mm a')}
                            </p>
                          </div>
                          
                          {comment.replyTo && (
                            <div className="text-xs text-gray-500 mt-1 mb-2">
                              Replying to <span className="font-medium">
                                {comment.replyTo.sender === currentPractitioner.identifier ? 'yourself' : comment.replyTo.sender}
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
                        ? `Replying to ${commentDialog.replyToComment.sender === currentPractitioner.identifier ? 'yourself' : commentDialog.replyToComment.sender}...`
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

export default GroupChatComponent;