const express = require('express');
const {
  getAllNotifications,
  createNotification,
  getNotification,
  deleteNotification,
  markNotificationAsViewed
} = require('../controllers/notification.controller');

const router = express.Router();

const routes = [
  { method: 'get', path: '/', handler: getAllNotifications },
  { method: 'post', path: '/', handler: createNotification },
  { method: 'get', path: '/:id', handler: getNotification },
  { method: 'delete', path: '/:id', handler: deleteNotification },
  { method: 'post', path: '/:id/viewed', handler: markNotificationAsViewed }
];

routes.forEach(route => router[route.method](route.path, route.handler));

export default router;