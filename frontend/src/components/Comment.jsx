import React, { useState } from 'react';
import { Heart, MessageCircle, Trash2, Reply } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import commentService from '../services/commentService';
import toast from 'react-hot-toast';

const Comment = ({ 
  comment, 
  onLikeToggle, 
  onReply, 
  onDelete, 
  currentUser,
  showReplies = true,
  depth = 0 
}) => {
  const [isLiking, setIsLiking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  const handleLike = async () => {
    if (!currentUser) {
      toast.error('Please connect your wallet to like comments');
      return;
    }

    setIsLiking(true);
    try {
      const result = await commentService.toggleLike(comment._id);
      onLikeToggle(comment._id, result.data.likeCount, result.data.hasLiked);
      toast.success(result.data.hasLiked ? 'Comment liked!' : 'Like removed');
    } catch (error) {
      console.error('Error toggling like:', error);
      toast.error('Failed to like comment');
    } finally {
      setIsLiking(false);
    }
  };

  const handleDelete = async () => {
    if (!currentUser) {
      toast.error('Please connect your wallet to delete comments');
      return;
    }

    setIsDeleting(true);
    try {
      await commentService.deleteComment(comment._id);
      onDelete(comment._id);
      toast.success('Comment deleted successfully');
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast.error('Failed to delete comment');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleReply = async () => {
    if (!currentUser) {
      toast.error('Please connect your wallet to reply');
      return;
    }

    if (!replyContent.trim()) {
      toast.error('Please enter a reply');
      return;
    }

    setIsSubmittingReply(true);
    try {
      const replyData = {
        tokenAddress: comment.tokenAddress,
        content: replyContent.trim(),
        parentCommentId: comment._id,
        userDisplayName: currentUser.slice(0, 6) + '...' + currentUser.slice(-4)
      };

      const result = await commentService.createComment(replyData);
      onReply(comment._id, result.data);
      setReplyContent('');
      setShowReplyForm(false);
      toast.success('Reply posted successfully!');
    } catch (error) {
      console.error('Error posting reply:', error);
      toast.error('Failed to post reply');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const hasLiked = comment.likes?.some(like => like.userAddress === currentUser);
  const canDelete = currentUser === comment.userAddress;
  const maxDepth = 3; // Limit reply depth to prevent infinite nesting

  return (
    <div className={`comment ${depth > 0 ? 'ml-6 border-l-2 border-cyan-400/30 pl-4' : ''}`}>
      <div className="flex items-start space-x-3 p-3 bg-black/40 border border-cyan-400/20 rounded-lg">
        {/* User Avatar */}
        <div className="flex-shrink-0">
          <div className="w-8 h-8 bg-gradient-to-r from-cyan-400 to-purple-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
            {comment.userDisplayName ? comment.userDisplayName.charAt(0).toUpperCase() : 'U'}
          </div>
        </div>

        {/* Comment Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-1">
            <span className="text-sm font-medium text-white">
              {comment.userDisplayName || `${comment.userAddress.slice(0, 6)}...${comment.userAddress.slice(-4)}`}
            </span>
            <span className="text-xs text-gray-400">
              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
            </span>
          </div>
          
          <p className="text-sm text-gray-300 mb-2">
            {comment.content}
          </p>

          {/* Action Buttons */}
          <div className="flex items-center space-x-4">
            {/* Like Button */}
            <button
              onClick={handleLike}
              disabled={isLiking}
              className={`flex items-center space-x-1 text-xs transition-colors ${
                hasLiked 
                  ? 'text-red-400 hover:text-red-300' 
                  : 'text-gray-400 hover:text-red-400'
              }`}
            >
              <Heart 
                size={14} 
                className={hasLiked ? 'fill-current' : ''}
              />
              <span>{comment.likeCount || 0}</span>
            </button>

            {/* Reply Button */}
            {showReplies && depth < maxDepth && (
              <button
                onClick={() => setShowReplyForm(!showReplyForm)}
                className="flex items-center space-x-1 text-xs text-gray-400 hover:text-cyan-400 transition-colors"
              >
                <Reply size={14} />
                <span>Reply</span>
              </button>
            )}

            {/* Delete Button */}
            {canDelete && (
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex items-center space-x-1 text-xs text-gray-400 hover:text-red-400 transition-colors"
              >
                <Trash2 size={14} />
                <span>Delete</span>
              </button>
            )}
          </div>

          {/* Reply Form */}
          {showReplyForm && depth < maxDepth && (
            <div className="mt-3 space-y-2">
              <textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="Write a reply..."
                className="w-full px-3 py-2 bg-black/40 border border-cyan-400/30 rounded-lg text-sm text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400 resize-none"
                rows={2}
                maxLength={500}
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">
                  {replyContent.length}/500
                </span>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setShowReplyForm(false)}
                    className="px-3 py-1 text-xs text-gray-400 hover:text-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReply}
                    disabled={isSubmittingReply || !replyContent.trim()}
                    className="px-3 py-1 text-xs bg-cyan-500 hover:bg-cyan-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded transition-colors"
                  >
                    {isSubmittingReply ? 'Posting...' : 'Reply'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Replies */}
      {showReplies && comment.replies && comment.replies.length > 0 && (
        <div className="mt-3 space-y-2">
          {comment.replies.map((reply) => (
            <Comment
              key={reply._id}
              comment={reply}
              onLikeToggle={onLikeToggle}
              onReply={onReply}
              onDelete={onDelete}
              currentUser={currentUser}
              showReplies={showReplies}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Comment; 