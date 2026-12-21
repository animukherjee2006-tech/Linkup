import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'https://linkup-144b.onrender.com';

const api = axios.create({
  baseURL: `${API_BASE}/api/discovery`,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const discoveryApi = {
  getInterests: () => api.get('/interests').then((r) => r.data),
  updateInterests: (data) => api.put('/interests', data).then((r) => r.data),
  discoverPeople: (params) => api.get('/people', { params }).then((r) => r.data),
  getTrending: (params) => api.get('/trending', { params }).then((r) => r.data),
  getRecommended: (params) => api.get('/recommended', { params }).then((r) => r.data),
  semanticSearch: (params) => api.get('/search', { params }).then((r) => r.data),
};

export default discoveryApi;
