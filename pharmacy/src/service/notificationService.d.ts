// src/services/notificationService.ts
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

export const fetchNotifications = async (userUID: string): Promise<Notification[]> => {
  try {
    const response = await axios.get(`${API_BASE_URL}/notification`, {
      params: { userUID }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
};

export const markNotificationAsViewed = async (notificationId: string, practitionerId: string): Promise<boolean> => {
  try {
    await axios.post(`${API_BASE_URL}/notifications/${notificationId}/view/${practitionerId}`);
    return true;
  } catch (error) {
    console.error('Error marking notification as viewed:', error);
    return false;
  }
};