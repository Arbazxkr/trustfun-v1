import apiClient from './apiClient.js';

class CommentService {
  // Get comments for a token
  async getComments(tokenAddress, options = {}) {
    try {
      const { sortBy = 'likeCount', sortOrder = 'desc', limit = 50, skip = 0 } = options;
      
      const response = await apiClient.get(`/comments/token/${tokenAddress}`, {
        params: { sortBy, sortOrder, limit, skip }
      });
      
      return response.data;
    } catch (error) {
      console.error('Error fetching comments:', error);
      throw error;
    }
  }

  // Create a new comment
  async createComment(commentData) {
    try {
      const response = await apiClient.post('/comments', commentData);
      return response.data;
    } catch (error) {
      console.error('Error creating comment:', error);
      throw error;
    }
  }

  // Like/unlike a comment
  async toggleLike(commentId) {
    try {
      const response = await apiClient.post(`/comments/${commentId}/like`);
      return response.data;
    } catch (error) {
      console.error('Error toggling like:', error);
      throw error;
    }
  }

  // Get replies for a comment
  async getReplies(commentId, options = {}) {
    try {
      const { limit = 20, skip = 0 } = options;
      
      const response = await apiClient.get(`/comments/${commentId}/replies`, {
        params: { limit, skip }
      });
      
      return response.data;
    } catch (error) {
      console.error('Error fetching replies:', error);
      throw error;
    }
  }

  // Delete a comment
  async deleteComment(commentId) {
    try {
      const response = await apiClient.delete(`/comments/${commentId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting comment:', error);
      throw error;
    }
  }

  // Get comment statistics for a token
  async getCommentStats(tokenAddress) {
    try {
      const response = await apiClient.get(`/comments/token/${tokenAddress}/stats`);
      return response.data;
    } catch (error) {
      console.error('Error fetching comment stats:', error);
      throw error;
    }
  }
}

export default new CommentService(); 