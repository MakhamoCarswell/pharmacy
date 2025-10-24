const express = require('express');
const chatController = require('./../controllers/chat.controller');

const router = express.Router();

const routes = [
  // Chat creation
  { method: 'post', path: '/single', handler: chatController.createSingleChat },
  { method: 'post', path: '/group', handler: chatController.createGroupChat },
  { method: 'post', path: '/news', handler: chatController.createNewsChat },
  { method: 'get', path: '/groups/all', handler: chatController.getAllGroupChats },
  
  // Chat management
  { method: 'get', path: '/:correlationID', handler: chatController.getChat },
  { method: 'put', path: '/:correlationID/settings', handler: chatController.updateChatSettings },
  
  // Participant management
  { method: 'post', path: '/:correlationID/participants', handler: chatController.addChatParticipant },
  { method: 'put', path: '/:correlationID/participants/:uid/role', handler: chatController.updateParticipantRole },
  { method: 'put', path: '/:correlationID/participants/:uid/block', handler: chatController.blockChatUser },
  { method: 'put', path: '/:correlationID/participants/:uid/mute', handler: chatController.muteChatUser },
  
  // Message handling
  { method: 'post', path: '/:correlationID/messages', handler: chatController.sendMessage },
  { method: 'post', path: '/:correlationID/messages/:chat_uuid/react/:uid', handler: chatController.addMessageReaction },
  { method: 'post', path: '/:correlationID/messages/:chat_uuid/comment/:uid', handler: chatController.addMessageComment },
  { method: 'post', path: '/:correlationID/messages/:chat_uuid/view/:uid', handler: chatController.markMessageAsViewed },
  
  // User chats
  { method: 'get', path: '/user/:uid/chats', handler: chatController.getUserChats }
];

routes.forEach(route => router[route.method](route.path, route.handler));

export default router;