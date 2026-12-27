import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  MoreHorizontal,
  Trash2,
  Edit3,
  Check,
  X,
  ZoomIn,
  ZoomOut,
  BadgeCheck,
  Loader2,
} from "lucide-react";
import { apiClient, formatTimeAgo } from "../utils/api";

const PostCard = ({
  post,
  currentUserId,
  onPostUpdated,
  onPostDeleted,
  onFollowToggle,
}) => {
  const navigate = useNavigate();
  const [liked, setLiked] = useState(Boolean(post.isLiked));
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [saved, setSaved] = useState(Boolean(post.isSaved));
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [following, setFollowing] = useState(Boolean(post.isFollowing));

  const [showHeartAnim, setShowHeartAnim] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption || "");
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Comments
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  // Lightbox + Zoom
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [shareToast, setShareToast] = useState(false);

  const lastTapRef = useRef(0);

  const author = post.username || {};
  const authorId = author._id || post.username;
  const isOwner =
    currentUserId && authorId && currentUserId.toString() === authorId.toString();

  const handleLike = async (forceLike = false) => {
    if (forceLike && liked) {
      setShowHeartAnim(true);
      setTimeout(() => setShowHeartAnim(false), 750);
      return;
    }

    const nextLiked = forceLike ? true : !liked;
    setLiked(nextLiked);
    setLikesCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));

    if (nextLiked) {
      setShowHeartAnim(true);
      setTimeout(() => setShowHeartAnim(false), 750);
    }

    try {
      await apiClient.post("/api/likeroute/getlike", { postId: post._id });
    } catch {
      // Revert on failure
      setLiked(!nextLiked);
      setLikesCount((c) => Math.max(0, c + (nextLiked ? -1 : 1)));
    }
  };

  const handleMediaTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      handleLike(true);
    }
    lastTapRef.current = now;
  };

  const handleSave = async () => {
    const nextSaved = !saved;
    setSaved(nextSaved);
    try {
      await apiClient.post(`/api/posts/${post._id}/save`);
    } catch {
      setSaved(!nextSaved);
    }
  };

  const handleShare = async () => {
    try {
      const shareUrl = `${window.location.origin}/mainlayout/home?post=${post._id}`;
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setShareToast(true);
      setTimeout(() => setShareToast(false), 2000);
      await apiClient.post(`/api/posts/${post._id}/share`);
    } catch {
      // ignore
    }
  };

  const toggleComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next && comments.length === 0) {
      setLoadingComments(true);
      try {
        const res = await apiClient.get(`/api/comment/seecomments?postId=${post._id}`);
        setComments(res.data?.comments || []);
      } catch {
        setComments([]);
      } finally {
        setLoadingComments(false);
      }
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text || submittingComment) return;
    setSubmittingComment(true);
    try {
      const res = await apiClient.post("/api/comment/addcomment", {
        postId: post._id,
        comment: text,
      });
      if (res.data?.comment) {
        setComments((prev) => [res.data.comment, ...prev]);
        setCommentsCount((c) => c + 1);
      }
      setCommentText("");
    } catch {
      // ignore
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleSaveEdit = async () => {
    if (savingEdit) return;
    setSavingEdit(true);
    try {
      const res = await apiClient.put(`/api/posts/${post._id}`, {
        caption: editCaption,
      });
      if (res.data?.post && onPostUpdated) {
        onPostUpdated(res.data.post);
      }
      setIsEditing(false);
    } catch {
      // ignore
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/api/posts/${post._id}`);
      if (onPostDeleted) onPostDeleted(post._id);
    } catch {
      setDeleting(false);
    }
  };

  const handleFollow = async () => {
    const next = !following;
    setFollowing(next);
    try {
      await apiClient.post("/api/followroute/follow", { followingId: authorId });
      if (onFollowToggle) onFollowToggle(authorId, next);
    } catch {
      setFollowing(!next);
    }
  };

  return (
    <article className="bg-white border border-zinc-200/90 rounded-2xl overflow-hidden shadow-sm transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() =>
              navigate(
                isOwner
                  ? "/mainlayout/profile"
                  : `/mainlayout/otherprofile/${authorId}`
              )
            }
            className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600 p-[2px] flex-shrink-0"
          >
            <div className="w-full h-full rounded-full bg-white flex items-center justify-center overflow-hidden">
              {author.avatar ? (
                <img
                  src={author.avatar}
                  alt={author.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs font-bold text-zinc-700 uppercase">
                  {(author.username || "U").slice(0, 2)}
                </span>
              )}
            </div>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  navigate(
                    isOwner
                      ? "/mainlayout/profile"
                      : `/mainlayout/otherprofile/${authorId}`
                  )
                }
                className="text-sm font-semibold text-zinc-900 hover:underline truncate"
              >
                {author.username || "user"}
              </button>
              {author.isverified && (
                <BadgeCheck size={15} className="text-sky-500 flex-shrink-0" />
              )}
              <span className="text-xs text-zinc-400">
                • {formatTimeAgo(post.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 relative">
          {!isOwner && authorId && (
            <button
              type="button"
              onClick={handleFollow}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition ${
                following
                  ? "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                  : "text-sky-600 hover:bg-sky-50"
              }`}
            >
              {following ? "Following" : "Follow"}
            </button>
          )}

          {isOwner && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <MoreHorizontal size={20} />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-1 w-40 bg-white border border-zinc-200 rounded-xl shadow-lg py-1 z-20">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setIsEditing(true);
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50 flex items-center gap-2"
                  >
                    <Edit3 size={15} /> Edit caption
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmDelete(true);
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                  >
                    <Trash2 size={15} /> Delete post
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Media */}
      {post.mediaurl && (
        <div
          onClick={handleMediaTap}
          className="relative bg-zinc-950 flex items-center justify-center max-h-[560px] overflow-hidden select-none cursor-pointer"
        >
          {post.mediatype === "video" ? (
            <video
              src={post.mediaurl}
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[560px] object-contain"
            />
          ) : (
            <img
              src={post.mediaurl}
              alt={post.caption || "Post media"}
              loading="lazy"
              onDoubleClick={() => handleLike(true)}
              className="w-full max-h-[560px] object-cover transition-transform duration-300"
            />
          )}

          {post.mediatype !== "video" && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(true);
                setZoomed(false);
              }}
              aria-label="Fullscreen view"
              className="absolute bottom-3 right-3 p-2 rounded-full bg-black/55 text-white hover:bg-black/75 transition"
            >
              <ZoomIn size={17} />
            </button>
          )}

          {showHeartAnim && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Heart
                size={88}
                className="text-white fill-rose-500 drop-shadow-xl animate-ping"
              />
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="px-4 pt-3 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleLike(false)}
              aria-label="Like"
              className="group flex items-center gap-1.5"
            >
              <Heart
                size={23}
                className={`transition-transform active:scale-125 ${
                  liked
                    ? "fill-rose-500 text-rose-500"
                    : "text-zinc-800 group-hover:text-zinc-500"
                }`}
              />
            </button>

            <button
              type="button"
              onClick={toggleComments}
              aria-label="Comments"
              className="text-zinc-800 hover:text-zinc-500 transition"
            >
              <MessageCircle size={23} />
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Share"
              className="text-zinc-800 hover:text-zinc-500 transition relative"
            >
              <Send size={21} />
              {shareToast && (
                <span className="absolute -top-8 left-1/2 -translate-x-1/2 text-[11px] bg-zinc-900 text-white px-2 py-0.5 rounded whitespace-nowrap">
                  Link copied
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={handleSave}
            aria-label="Save post"
            className="text-zinc-800 hover:text-zinc-500 transition"
          >
            <Bookmark
              size={22}
              className={saved ? "fill-zinc-900 text-zinc-900" : ""}
            />
          </button>
        </div>

        {/* Counts */}
        <div className="mt-2 text-sm font-semibold text-zinc-900">
          {likesCount} {likesCount === 1 ? "like" : "likes"}
        </div>

        {/* Caption */}
        {isEditing ? (
          <div className="mt-2 flex items-center gap-2">
            <input
              type="text"
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
              maxLength={500}
              className="flex-1 text-sm border border-zinc-300 rounded-lg px-3 py-1.5 outline-none focus:border-zinc-500"
            />
            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={savingEdit}
              className="p-1.5 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800"
            >
              <Check size={16} />
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="p-1.5 rounded-lg bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          post.caption && (
            <p className="mt-1 text-sm text-zinc-800 leading-relaxed">
              <span className="font-semibold mr-1.5">{author.username}</span>
              {post.caption}
            </p>
          )
        )}

        {/* View comments link */}
        {commentsCount > 0 && !showComments && (
          <button
            type="button"
            onClick={toggleComments}
            className="mt-1.5 text-xs text-zinc-500 hover:text-zinc-800"
          >
            View all {commentsCount} comments
          </button>
        )}

        {/* Comments Drawer */}
        {showComments && (
          <div className="mt-3 pt-3 border-t border-zinc-100 space-y-2.5">
            {loadingComments ? (
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Loader2 size={14} className="animate-spin" /> Loading comments...
              </div>
            ) : comments.length === 0 ? (
              <p className="text-xs text-zinc-400">No comments yet. Be the first!</p>
            ) : (
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                {comments.map((c) => {
                  const isCommentOwner =
                    currentUserId &&
                    (c.user?._id || c.user)?.toString() === currentUserId.toString();
                  return (
                    <div key={c._id} className="text-sm flex items-start gap-2 group">
                      <span className="font-semibold text-zinc-900">
                        {c.user?.username || "user"}
                      </span>
                      <span className="text-zinc-700 flex-1">{c.comment}</span>
                      {isCommentOwner && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await apiClient.delete(`/api/comment/deletecomment/${c._id}`);
                              setComments((prev) => prev.filter((item) => item._id !== c._id));
                              setCommentsCount((cnt) => Math.max(0, cnt - 1));
                            } catch {
                              // ignore
                            }
                          }}
                          aria-label="Delete comment"
                          className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-rose-600 transition"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleAddComment} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 text-sm bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-1.5 outline-none focus:border-zinc-400"
              />
              <button
                type="submit"
                disabled={!commentText.trim() || submittingComment}
                className="text-sm font-semibold text-sky-600 disabled:opacity-40 px-2"
              >
                Post
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl">
            <h3 className="text-base font-semibold text-zinc-900">Delete post?</h3>
            <p className="text-sm text-zinc-500 mt-1">
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 text-sm font-medium rounded-xl bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium rounded-xl bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && post.mediaurl && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
        >
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomed((z) => !z);
              }}
              className="p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              {zoomed ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
            </button>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X size={20} />
            </button>
          </div>

          <img
            src={post.mediaurl}
            alt={post.caption || "Fullscreen"}
            onClick={(e) => {
              e.stopPropagation();
              setZoomed((z) => !z);
            }}
            className={`max-h-[90vh] max-w-[92vw] object-contain transition-transform duration-300 cursor-zoom-in ${
              zoomed ? "scale-150 cursor-zoom-out" : "scale-100"
            }`}
          />
        </div>
      )}
    </article>
  );
};

export default PostCard;
