import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'https://linkup-144b.onrender.com';

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const communityChatService = {
  getMessages: (communityId, params) =>
    api.get(`/communities/${communityId}/messages`, { params }).then((r) => r.data),
  getPinnedMessages: (communityId) =>
    api.get(`/communities/${communityId}/messages/pinned`).then((r) => r.data),
  sendMessage: (communityId, formData) =>
    api
      .post(`/communities/${communityId}/messages`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  editMessage: (communityId, messageId, content) =>
    api.patch(`/communities/${communityId}/messages/${messageId}`, { content }).then((r) => r.data),
  deleteMessage: (communityId, messageId) =>
    api.delete(`/communities/${communityId}/messages/${messageId}`).then((r) => r.data),
  toggleReaction: (communityId, messageId, emoji) =>
    api
      .post(`/communities/${communityId}/messages/${messageId}/reactions`, { emoji })
      .then((r) => r.data),
  togglePin: (communityId, messageId) =>
    api.post(`/communities/${communityId}/messages/${messageId}/pin`).then((r) => r.data),
};

export default communityChatService;
