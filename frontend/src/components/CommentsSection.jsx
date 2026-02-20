import React, { useState, useEffect } from 'react';
import { MessageCircle, Heart, TrendingUp, Clock } from 'lucide-react';
import Comment from './Comment';
import commentService from '../services/commentService';
import toast from 'react-hot-toast';

const CommentsSection = ({ tokenAddress, currentUser }) => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sortBy, setSortBy] = useState('likeCount'); // 'likeCount' or 'createdAt'
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' or 'asc'
  const [stats, setStats] = useState({ totalComments: 0, totalLikes: 0, totalReplies: 0 });

  // Fetch comments
  const fetchComments = async () => {
    setLoading(true);
    try {
      const response = await commentService.getComments(tokenAddress, {
        sortBy,
        sortOrder,
        limit: 50
      });
      setComments(response.data || []);
    } catch (error) {
      console.error('Error fetching comments:', error);
      toast.error('Failed to load comments');
    } finally {
      setLoading(false);
    }
  };

  // Fetch comment stats
  const fetchStats = async () => {
    try {
      const response = await commentService.getCommentStats(tokenAddress);
      setStats(response.data || { totalComments: 0, totalLikes: 0, totalReplies: 0 });
    } catch (error) {
      console.error('Error fetching comment stats:', error);
    }
  };

  // Submit new comment
  const handleSubmitComment = async () => {
    if (!currentUser) {
      toast.error('Please connect your wallet to comment');
      return;
    }

    if (!newComment.trim()) {
      toast.error('Please enter a comment');
      return;
    }

    setSubmitting(true);
    try {
      const commentData = {
        tokenAddress,
        content: newComment.trim(),
        userDisplayName: currentUser.slice(0, 6) + '...' + currentUser.slice(-4)
      };

      const result = await commentService.createComment(commentData);
      setComments(prev => [result.data, ...prev]);
      setNewComment('');
      toast.success('Comment posted successfully!');
      
      // Refresh stats
      fetchStats();
    } catch (error) {
      console.error('Error posting comment:', error);
      toast.error('Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle like toggle
  const handleLikeToggle = (commentId, newLikeCount, hasLiked) => {
    setComments(prev => 
      prev.map(comment => 
        comment._id === commentId 
          ? { ...comment, likeCount: newLikeCount, hasLiked }
          : comment
      )
    );
  };

  // Handle reply
  const handleReply = (parentCommentId, newReply) => {
    setComments(prev => 
      prev.map(comment => 
        comment._id === parentCommentId 
          ? { 
              ...comment, 
              replies: [...(comment.replies || []), newReply],
              replyCount: (comment.replyCount || 0) + 1
            }
          : comment
      )
    );
  };

  // Handle delete
  const handleDelete = (commentId) => {
    setComments(prev => prev.filter(comment => comment._id !== commentId));
  };

  // Load comments on mount and when sort changes
  useEffect(() => {
    if (tokenAddress) {
      fetchComments();
      fetchStats();
    }
  }, [tokenAddress, sortBy, sortOrder]);

  return (
    <div className="space-y-4">
      {/* Header with stats and sort options */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4">
          <h3 className="text-lg font-bold text-white flex items-center space-x-2">
            <MessageCircle size={20} className="text-cyan-400" />
            <span>Comments</span>
          </h3>
          
          {/* Stats */}
          <div className="flex items-center space-x-4 text-sm text-gray-400">
            <span className="flex items-center space-x-1">
              <MessageCircle size={14} />
              <span>{stats.totalComments}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Heart size={14} />
              <span>{stats.totalLikes}</span>
            </span>
          </div>
        </div>

        {/* Sort Options */}
        <div className="flex items-center space-x-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1 bg-black/40 border border-cyan-400/30 rounded text-sm text-cyan-400 focus:outline-none focus:border-cyan-400"
          >
            <option value="likeCount">Most Liked</option>
            <option value="createdAt">Newest</option>
          </select>
          
          <button
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
            className="p-1 text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            {sortOrder === 'desc' ? <TrendingUp size={16} /> : <Clock size={16} />}
          </button>
        </div>
      </div>

      {/* Comment Form */}
      <div className="bg-black/40 border border-cyan-400/30 rounded-lg p-4">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Share your thoughts about this token..."
          className="w-full px-3 py-2 bg-black/40 border border-cyan-400/30 rounded-lg text-sm text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400 resize-none"
          rows={3}
          maxLength={500}
        />
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-gray-400">
            {newComment.length}/500
          </span>
          <button
            onClick={handleSubmitComment}
            disabled={submitting || !newComment.trim()}
            className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded text-sm transition-colors"
          >
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </div>
      </div>

      {/* Comments List */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mx-auto"></div>
            <p className="text-gray-400 mt-2">Loading comments...</p>
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center py-8">
            <MessageCircle size={32} className="text-gray-500 mx-auto mb-2" />
            <p className="text-gray-400">No comments yet. Be the first to share your thoughts!</p>
          </div>
        ) : (
          comments.map((comment) => (
            <Comment
              key={comment._id}
              comment={comment}
              onLikeToggle={handleLikeToggle}
              onReply={handleReply}
              onDelete={handleDelete}
              currentUser={currentUser}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default CommentsSection; 