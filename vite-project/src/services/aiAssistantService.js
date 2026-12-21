import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'https://linkup-144b.onrender.com';

const api = axios.create({
  baseURL: `${API_BASE}/api/ai-assistant`,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const aiAssistantService = {
  chat: (message, history = []) => api.post('/chat', { message, history }).then((r) => r.data),
  generatePost: (topic, tone = 'engaging') =>
    api.post('/generate-post', { topic, tone }).then((r) => r.data),
  generateCaption: (content, tone = 'casual', length = 'medium') =>
    api.post('/generate-caption', { content, tone, length }).then((r) => r.data),
  generateHashtags: (content) => api.post('/generate-hashtags', { content }).then((r) => r.data),
  improveContent: (content, tone = 'engaging') =>
    api.post('/improve-content', { content, tone }).then((r) => r.data),
  generateComment: (postContent, tone = 'friendly') =>
    api.post('/generate-comment', { postContent, tone }).then((r) => r.data),
};

export default aiAssistantService;
