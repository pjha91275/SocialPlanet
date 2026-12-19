import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 25000,
});

// Attach JWT token from localStorage automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sp_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize API errors cleanly
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      (error.code === 'ERR_NETWORK'
        ? 'Cannot reach the server. Please make sure the backend is running.'
        : 'Something went wrong. Please try again.');
    error.friendlyMessage = message;
    return Promise.reject(error);
  }
);

export const authAPI = {
  signup: (payload) => api.post('/auth/signup', payload),
  login: (payload) => api.post('/auth/login', payload),
  getMe: () => api.get('/auth/me'),
  updateProfile: (payload) => api.patch('/auth/profile', payload),
};

export const postAPI = {
  getPosts: (params) => api.get('/posts', { params }),
  getPostById: (id) => api.get(`/posts/${id}`),
  createPost: (payload) => api.post('/posts', payload),
  updatePost: (id, payload) => api.patch(`/posts/${id}`, payload),
  deletePost: (id) => api.delete(`/posts/${id}`),
  toggleLike: (id) => api.post(`/posts/${id}/like`),
  addComment: (id, text) => api.post(`/posts/${id}/comments`, { text }),
  deleteComment: (postId, commentId) =>
    api.delete(`/posts/${postId}/comments/${commentId}`),
  sharePost: (id) => api.post(`/posts/${id}/share`),
};

export const userAPI = {
  getLeaderboard: (limit = 20) =>
    api.get('/users/leaderboard', { params: { limit } }),
  getProfile: (username) => api.get(`/users/${username}`),
  toggleFollow: (userId) => api.post(`/users/${userId}/follow`),
};

export default api;
