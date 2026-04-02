import api from './api';

export const postService = {
  getPosts: async (page = 1, limit = 10) => {
    const response = await api.get(`/posts?page=${page}&limit=${limit}`);
    return response.data;
  },

  getFeed: async () => {
    const response = await api.get('/posts/feed');
    return response.data;
  },

  getPostById: async (postId) => {
    const response = await api.get(`/posts/${postId}`);
    return response.data;
  },

  createPost: async (postData) => {
    const response = await api.post('/posts', postData);
    return response.data;
  },

  toggleLike: async (postId) => {
    const response = await api.put(`/posts/${postId}/like`);
    return response.data;
  },

  deletePost: async (postId) => {
    const response = await api.delete(`/posts/${postId}`);
    return response.data;
  }
};

export const commentService = {
  getComments: async (postId) => {
    const response = await api.get(`/comments/${postId}`);
    return response.data;
  },

  addComment: async (postId, content) => {
    const response = await api.post(`/comments/${postId}`, { content });
    return response.data;
  },

  toggleLikeComment: async (commentId) => {
    const response = await api.put(`/comments/${commentId}/like`);
    return response.data;
  },

  deleteComment: async (commentId) => {
    const response = await api.delete(`/comments/${commentId}`);
    return response.data;
  }
};

export const userService = {
  getUserProfile: async (username) => {
    const response = await api.get(`/users/${username}`);
    return response.data;
  },

  toggleFollow: async (userId) => {
    const response = await api.put(`/users/${userId}/follow`);
    return response.data;
  },

  searchUsers: async (query) => {
    const response = await api.get(`/users/search?q=${query}`);
    return response.data;
  },

  getSuggestedUsers: async () => {
    const response = await api.get('/users/suggestions');
    return response.data;
  }
};

export const notificationService = {
  getNotifications: async () => {
    const response = await api.get('/notifications');
    return response.data;
  },

  getUnreadCount: async () => {
    const response = await api.get('/notifications/unread-count');
    return response.data;
  },

  markAsRead: async (notificationId) => {
    const response = await api.put(`/notifications/${notificationId}/read`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await api.put('/notifications/read-all');
    return response.data;
  }
};

export const messageService = {
  getConversations: async () => {
    const response = await api.get('/messages/conversations');
    return response.data;
  },

  getMessages: async (userId, page = 1, limit = 20) => {
    const response = await api.get(`/messages/${userId}?page=${page}&limit=${limit}`);
    return response.data;
  },

  markMessagesAsRead: async (userId) => {
    const response = await api.put(`/messages/read/${userId}`);
    return response.data;
  }
};
