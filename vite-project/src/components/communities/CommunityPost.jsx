import React, { useState } from 'react';
import { Heart, MessageCircle, Trash2, Edit3, Check, X } from 'lucide-react';

const CommunityPost = ({
  post,
  currentUserId,
  canModerate,
  canInteract,
  onLike,
  onComment,
  onDelete,
  onEdit,
}) => {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content || '');

  const isAuthor = post.author?._id === currentUserId;
  const isLiked = post.likes?.some((id) => id === currentUserId || id?._id === currentUserId);

  const handleSaveEdit = async () => {
    if (!editContent.trim()) return;
    await onEdit(post._id, editContent);
    setIsEditing(false);
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    await onComment(post._id, commentText);
    setCommentText('');
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center">
            {post.author?.firstname?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">
              {post.author?.firstname} {post.author?.lastname}
            </p>
            <p className="text-xs text-gray-400">
              @{post.author?.username} · {new Date(post.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        {(isAuthor || canModerate) && (
          <div className="flex items-center gap-1">
            {isAuthor && !isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="p-1.5 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-gray-50 transition"
                title="Edit post"
              >
                <Edit3 size={16} />
              </button>
            )}
            <button
              onClick={() => onDelete(post._id)}
              className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
              title="Delete post"
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      {isEditing ? (
        <div className="mb-3">
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-gray-200 p-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
          <div className="flex justify-end gap-2 mt-2">
            <button
              onClick={() => setIsEditing(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 flex items-center gap-1"
            >
              <X size={14} /> Cancel
            </button>
            <button
              onClick={handleSaveEdit}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 flex items-center gap-1"
            >
              <Check size={14} /> Save
            </button>
          </div>
        </div>
      ) : (
        post.content && (
          <p className="text-gray-800 text-sm whitespace-pre-wrap mb-3">{post.content}</p>
        )
      )}

      {/* Images */}
      {post.images?.length > 0 && (
        <div className={`grid gap-2 mb-3 ${post.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {post.images.map((img, idx) => (
            <img
              key={idx}
              src={img}
              alt="Post attachment"
              className="w-full max-h-96 object-cover rounded-xl border border-gray-100"
            />
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-6 pt-3 border-t border-gray-50 text-sm text-gray-500">
        <button
          onClick={() => onLike(post._id)}
          className={`flex items-center gap-1.5 font-medium transition ${
            isLiked ? 'text-rose-600' : 'hover:text-rose-600'
          }`}
        >
          <Heart size={18} fill={isLiked ? 'currentColor' : 'none'} />
          <span>{post.likesCount || 0}</span>
        </button>

        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-1.5 font-medium hover:text-indigo-600 transition"
        >
          <MessageCircle size={18} />
          <span>{post.commentsCount || post.comments?.length || 0}</span>
        </button>
      </div>

      {/* Comments */}
      {showComments && (
        <div className="mt-4 pt-3 border-t border-gray-50 space-y-3">
          {canInteract && (
            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 px-3 py-2 text-sm rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition"
              >
                Post
              </button>
            </form>
          )}

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {post.comments?.length === 0 ? (
              <p className="text-xs text-gray-400">No comments yet.</p>
            ) : (
              post.comments?.map((c, idx) => (
                <div key={c._id || idx} className="bg-gray-50 rounded-xl p-2.5 text-sm">
                  <span className="font-semibold text-gray-800 mr-2">
                    @{c.user?.username || 'user'}
                  </span>
                  <span className="text-gray-700">{c.text}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CommunityPost;
