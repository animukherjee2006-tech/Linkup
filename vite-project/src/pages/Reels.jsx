import React, { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  Volume2,
  VolumeX,
  Play,
  Film,
  Loader2,
  X,
} from "lucide-react";
import { apiClient } from "../utils/api";

const ReelItem = ({ reel, isActive, muted, onToggleMute }) => {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const [liked, setLiked] = useState(Boolean(reel.isLiked));
  const [likesCount, setLikesCount] = useState(reel.likesCount || 0);
  const [saved, setSaved] = useState(Boolean(reel.isSaved));
  const [paused, setPaused] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [commentsCount, setCommentsCount] = useState(reel.commentsCount || 0);

  const author = reel.username || {};
  const authorId = author._id || reel.username;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isActive) {
      vid.play().catch(() => {});
      setPaused(false);
    } else {
      vid.pause();
    }
  }, [isActive]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setPaused(false);
    } else {
      vid.pause();
      setPaused(true);
    }
  };

  const handleLike = async (force = false) => {
    if (force && liked) {
      setShowHeart(true);
      setTimeout(() => setShowHeart(false), 700);
      return;
    }
    const next = force ? true : !liked;
    setLiked(next);
    setLikesCount((c) => Math.max(0, c + (next ? 1 : -1)));
    if (next) {
      setShowHeart(true);
      setTimeout(() => setShowHeart(false), 700);
    }
    try {
      await apiClient.post("/api/likeroute/getlike", { postId: reel._id });
    } catch {
      setLiked(!next);
      setLikesCount((c) => Math.max(0, c + (next ? -1 : 1)));
    }
  };

  const handleSave = async () => {
    const next = !saved;
    setSaved(next);
    try {
      await apiClient.post(`/api/posts/${reel._id}/save`);
    } catch {
      setSaved(!next);
    }
  };

  const openComments = async () => {
    setCommentsOpen(true);
    if (comments.length === 0) {
      try {
        const res = await apiClient.get(`/api/comment/seecomments?postId=${reel._id}`);
        setComments(res.data?.comments || []);
      } catch {
        setComments([]);
      }
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      const res = await apiClient.post("/api/comment/addcomment", {
        postId: reel._id,
        comment: commentText.trim(),
      });
      if (res.data?.comment) {
        setComments((prev) => [res.data.comment, ...prev]);
        setCommentsCount((c) => c + 1);
      }
      setCommentText("");
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative w-full h-full snap-start flex items-center justify-center bg-black">
      <div className="relative w-full max-w-[430px] h-full md:h-[92%] md:rounded-2xl overflow-hidden bg-zinc-950 shadow-2xl">
        <video
          ref={videoRef}
          src={reel.mediaurl}
          loop
          muted={muted}
          playsInline
          onClick={togglePlay}
          onDoubleClick={() => handleLike(true)}
          className="w-full h-full object-cover cursor-pointer"
        />

        {paused && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-black/50 flex items-center justify-center text-white">
              <Play size={32} className="ml-1" />
            </div>
          </div>
        )}

        {showHeart && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Heart size={90} className="text-white fill-rose-500 animate-ping" />
          </div>
        )}

        {/* Mute Button */}
        <button
          type="button"
          onClick={onToggleMute}
          className="absolute top-4 right-4 p-2.5 rounded-full bg-black/45 text-white hover:bg-black/65 transition"
        >
          {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
        </button>

        {/* Bottom-left Creator & Caption */}
        <div className="absolute bottom-5 left-4 right-16 text-white space-y-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => navigate(`/mainlayout/otherprofile/${authorId}`)}
            className="flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-500 to-fuchsia-600 p-[2px]">
              <div className="w-full h-full rounded-full bg-zinc-900 flex items-center justify-center text-xs font-bold uppercase">
                {(author.username || "U").slice(0, 2)}
              </div>
            </div>
            <span className="font-semibold text-sm drop-shadow">
              @{author.username || "user"}
            </span>
          </button>
          {reel.caption && (
            <p className="text-sm text-white/90 line-clamp-2 drop-shadow">
              {reel.caption}
            </p>
          )}
        </div>

        {/* Right-side Actions */}
        <div className="absolute bottom-6 right-3 flex flex-col items-center gap-5 text-white">
          <button
            type="button"
            onClick={() => handleLike(false)}
            className="flex flex-col items-center gap-1"
          >
            <Heart
              size={28}
              className={liked ? "fill-rose-500 text-rose-500" : ""}
            />
            <span className="text-xs font-medium">{likesCount}</span>
          </button>

          <button
            type="button"
            onClick={openComments}
            className="flex flex-col items-center gap-1"
          >
            <MessageCircle size={27} />
            <span className="text-xs font-medium">{commentsCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href);
              }
            }}
            className="flex flex-col items-center gap-1"
          >
            <Send size={25} />
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="flex flex-col items-center gap-1"
          >
            <Bookmark size={26} className={saved ? "fill-white" : ""} />
          </button>
        </div>

        {/* Comments Sheet */}
        {commentsOpen && (
          <div className="absolute inset-x-0 bottom-0 h-[60%] bg-white text-zinc-900 rounded-t-2xl p-4 flex flex-col z-20">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <span className="font-semibold text-sm">Comments</span>
              <button type="button" onClick={() => setCommentsOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
              {comments.length === 0 ? (
                <p className="text-xs text-zinc-400 text-center mt-6">
                  No comments yet.
                </p>
              ) : (
                comments.map((c) => (
                  <div key={c._id} className="text-sm">
                    <span className="font-semibold mr-1.5">
                      {c.user?.username || "user"}
                    </span>
                    <span className="text-zinc-700">{c.comment}</span>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={submitComment} className="flex gap-2 pt-2 border-t">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 text-sm bg-zinc-100 rounded-xl px-3 py-2 outline-none"
              />
              <button
                type="submit"
                className="text-sm font-semibold text-sky-600 px-2"
              >
                Post
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

const Reels = () => {
  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const containerRef = useRef(null);

  const fetchReels = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get("/api/posts/reels?limit=20");
      setReels(res.data?.reels || []);
    } catch {
      setReels([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReels();
  }, [fetchReels]);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex) setActiveIndex(idx);
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-black text-white">
        <Loader2 size={32} className="animate-spin" />
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-black text-white px-6 text-center">
        <Film size={48} className="text-zinc-500 mb-3" />
        <h2 className="text-lg font-semibold">No Reels yet</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Upload a video post to see it appear in Reels.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="h-[calc(100vh-60px)] w-full overflow-y-scroll snap-y snap-mandatory bg-black"
    >
      {reels.map((reel, idx) => (
        <ReelItem
          key={reel._id}
          reel={reel}
          isActive={idx === activeIndex}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
        />
      ))}
    </div>
  );
};

export default Reels;
