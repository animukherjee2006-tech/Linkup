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

export const COMMUNITY_CATEGORIES = [
  'Technology',
  'Programming',
  'Education',
  'Gaming',
  'Science',
  'Business',
  'Entertainment',
  'Sports',
  'Art & Design',
  'Lifestyle',
  'Other',
];

export const communityService = {
  // Discovery & CRUD
  explore: (params) => api.get('/communities', { params }).then((r) => r.data),
  getMyCommunities: () => api.get('/communities/me/all').then((r) => r.data),
  getDetails: (communityId) => api.get(`/communities/${communityId}`).then((r) => r.data),
  create: (formData) =>
    api.post('/communities', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),
  update: (communityId, formData) =>
    api.put(`/communities/${communityId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),
  deleteCommunity: (communityId) => api.delete(`/communities/${communityId}`).then((r) => r.data),
  transferOwnership: (communityId, newOwnerId) =>
    api.post(`/communities/${communityId}/transfer-ownership`, { newOwnerId }).then((r) => r.data),

  // Membership
  requestJoin: (communityId) => api.post(`/communities/${communityId}/join`).then((r) => r.data),
  cancelRequest: (communityId) => api.delete(`/communities/${communityId}/join-request`).then((r) => r.data),
  leave: (communityId) => api.delete(`/communities/${communityId}/leave`).then((r) => r.data),
  getRequests: (communityId, params) =>
    api.get(`/communities/${communityId}/requests`, { params }).then((r) => r.data),
  handleRequest: (communityId, userId, action) =>
    api.patch(`/communities/${communityId}/requests/${userId}`, { action }).then((r) => r.data),
  getMembers: (communityId, params) =>
    api.get(`/communities/${communityId}/members`, { params }).then((r) => r.data),
  removeMember: (communityId, userId) =>
    api.delete(`/communities/${communityId}/members/${userId}`).then((r) => r.data),
  updateRole: (communityId, userId, role) =>
    api.patch(`/communities/${communityId}/members/${userId}/role`, { role }).then((r) => r.data),
  banMember: (communityId, userId) =>
    api.post(`/communities/${communityId}/members/${userId}/ban`).then((r) => r.data),

  // Posts
  getPosts: (communityId, params) =>
    api.get(`/communities/${communityId}/posts`, { params }).then((r) => r.data),
  createPost: (communityId, formData) =>
    api.post(`/communities/${communityId}/posts`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),
  updatePost: (communityId, postId, content) =>
    api.put(`/communities/${communityId}/posts/${postId}`, { content }).then((r) => r.data),
  deletePost: (communityId, postId) =>
    api.delete(`/communities/${communityId}/posts/${postId}`).then((r) => r.data),
  toggleLike: (communityId, postId) =>
    api.post(`/communities/${communityId}/posts/${postId}/like`).then((r) => r.data),
  addComment: (communityId, postId, text) =>
    api.post(`/communities/${communityId}/posts/${postId}/comment`, { text }).then((r) => r.data),

  // Notifications
  getNotifications: (params) => api.get('/notifications', { params }).then((r) => r.data),
  markNotificationRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllNotificationsRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};

export default communityService;
