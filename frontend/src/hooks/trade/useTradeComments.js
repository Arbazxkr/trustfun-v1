import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import apiClient from '../../services/apiClient';
import toast from 'react-hot-toast';

export function useTradeComments() {
  const { address } = useParams();
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [sortBy, setSortBy] = useState('likeCount'); // 'likeCount' or 'createdAt'
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' or 'asc'
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyContent, setReplyContent] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  // Fetch comments when token address changes
  useEffect(() => {
    if (!address) return;

    const fetchComments = async () => {
      setLoadingComments(true);
      try {
        const response = await apiClient.get(`/comments/token/${address}`, {
          params: { sortBy, sortOrder }
        });
        
        if (response.success && response.data) {
          setComments(response.data);
        } else {
          console.error('Failed to fetch comments:', response);
          setComments([]);
        }
      } catch (error) {
        console.error('Error fetching comments:', error);
        setComments([]);
        toast.error('Failed to load comments');
      } finally {
        setLoadingComments(false);
      }
    };

    fetchComments();
  }, [address, sortBy, sortOrder]);

  const submitComment = async () => {
    if (!newComment.trim()) {
      toast.error('Please enter a comment');
      return;
    }

    setSubmittingComment(true);
    try {
      const response = await apiClient.post(`/comments`, {
        content: newComment.trim()
      });

      if (response.success && response.data) {
        setComments(prev => [response.data, ...prev]);
        setNewComment('');
        toast.success('Comment posted successfully!');
      } else {
        throw new Error('Failed to post comment');
      }
    } catch (error) {
      console.error('Error posting comment:', error);
      toast.error('Failed to post comment. Please try again.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const submitReply = async (parentCommentId) => {
    if (!replyContent.trim()) {
      toast.error('Please enter a reply');
      return;
    }

    setSubmittingReply(true);
    try {
      const response = await apiClient.post(`/comments`, {
        parentCommentId,
        content: replyContent.trim()
      });

      if (response.success && response.data) {
        // Update the parent comment to include the new reply
        setComments(prev => prev.map(comment => 
          comment._id === parentCommentId 
            ? { ...comment, replies: [...(comment.replies || []), response.data] }
            : comment
        ));
        setReplyContent('');
        setReplyingTo(null);
        toast.success('Reply posted successfully!');
      } else {
        throw new Error('Failed to post reply');
      }
    } catch (error) {
      console.error('Error posting reply:', error);
      toast.error('Failed to post reply. Please try again.');
    } finally {
      setSubmittingReply(false);
    }
  };

  const likeComment = async (commentId) => {
    try {
      const response = await apiClient.post(`/comments/${commentId}/like`);
      
      if (response.success) {
        setComments(prev => prev.map(comment => 
          comment._id === commentId 
            ? { 
                ...comment, 
                likeCount: response.data.likeCount,
                isLiked: response.data.isLiked 
              }
            : comment
        ));
      }
    } catch (error) {
      console.error('Error liking comment:', error);
      toast.error('Failed to like comment');
    }
  };

  const deleteComment = async (commentId) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;

    try {
      const response = await apiClient.delete(`/comments/${commentId}`);
      
      if (response.success) {
        setComments(prev => prev.filter(comment => comment._id !== commentId));
        toast.success('Comment deleted successfully');
      } else {
        throw new Error('Failed to delete comment');
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast.error('Failed to delete comment');
    }
  };

  const formatRelativeTime = (iso) => {
    const now = new Date();
    const commentTime = new Date(iso);
    const diffInSeconds = Math.floor((now - commentTime) / 1000);
    
    if (diffInSeconds < 60) {
      return `${diffInSeconds}s ago`;
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes}m ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours}h ago`;
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days}d ago`;
    }
  };

  return {
    // State
    comments,
    newComment,
    setNewComment,
    loadingComments,
    submittingComment,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    replyingTo,
    setReplyingTo,
    replyContent,
    setReplyContent,
    submittingReply,
    
    // Actions
    submitComment,
    submitReply,
    likeComment,
    deleteComment,
    formatRelativeTime
  };
}
