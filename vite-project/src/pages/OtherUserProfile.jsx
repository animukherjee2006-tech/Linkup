import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  MoreHorizontal,
  UserPlus,
  UserCheck,
  Grid3X3,
  Image as ImageIcon,
  Loader2,
  Users,
  X,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Trash2,
  Send,
  Calendar,
  Check,
  MessageSquare,
} from "lucide-react";

const API_BASE = "https://linkup-144b.onrender.com/api";

const getAuthConfig = () => {
  const token = localStorage.getItem("token");
  return {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    withCredentials: true,
  };
};

const getCurrentUserIdFromToken = () => {
  try {
    const stored = JSON.parse(localStorage.getItem("user") || "null");
    if (stored?._id || stored?.id) return String(stored._id || stored.id);
  } catch {
    // ignore
  }

  const token = localStorage.getItem("token");
  if (!token || !token.includes(".")) return null;

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload?.id || payload?._id || payload?.userId || null;
  } catch {
    return null;
  }
};

const tryRequests = async (requests) => {
  let lastError;
  for (const run of requests) {
    try {
      return await run();
    } catch (err) {
      lastError = err;
      const status = err?.response?.status;
      if (status === 401 || status === 403) throw err;
    }
  }
  throw lastError;
};

const getInitials = (name) => {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const normalizeComment = (comment) => ({
  _id: comment._id || comment.id || `tmp-${Math.random().toString(36).slice(2)}`,
  text: comment.text || comment.comment || comment.content || "",
  username:
    comment.username ||
    comment.user?.username ||
    comment.author?.username ||
    "User",
  userId: comment.userId || comment.user?._id || comment.author?._id || null,
  profilePic:
    comment.profilePic ||
    comment.user?.profilePic ||
    comment.author?.profilePic ||
    "",
  createdAt: comment.createdAt || null,
});

const ProfileSkeleton = () => (
  <div className="min-h-screen bg-slate-50/80">
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-10 animate-pulse">
      <div className="flex items-center justify-between mb-6">
        <div className="w-10 h-10 rounded-xl bg-slate-200" />
        <div className="w-10 h-10 rounded-xl bg-slate-200" />
      </div>
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-12">
        <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-slate-200 shrink-0" />
        <div className="flex-1 w-full space-y-4">
          <div className="h-7 w-44 bg-slate-200 rounded-lg mx-auto sm:mx-0" />
          <div className="flex justify-center sm:justify-start gap-8">
            <div className="h-5 w-16 bg-slate-200 rounded" />
            <div className="h-5 w-20 bg-slate-200 rounded" />
            <div className="h-5 w-20 bg-slate-200 rounded" />
          </div>
          <div className="h-4 w-32 bg-slate-200 rounded mx-auto sm:mx-0" />
          <div className="h-4 w-full max-w-md bg-slate-200 rounded mx-auto sm:mx-0" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1 sm:gap-3 mt-8">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="aspect-square rounded-xl bg-slate-200" />
        ))}
      </div>
    </div>
  </div>
);

const OtherUserProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [toastError, setToastError] = useState("");

  const [selectedPostIndex, setSelectedPostIndex] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState(null);
  const [likeSubmitting, setLikeSubmitting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [likesModalOpen, setLikesModalOpen] = useState(false);
  const [likedUsers, setLikedUsers] = useState([]);
  const [likesLoading, setLikesLoading] = useState(false);

  const currentUserId = useMemo(() => getCurrentUserIdFromToken(), []);

  const isOwnProfile = useMemo(() => {
    if (!currentUserId || !user?._id) return false;
    return String(currentUserId) === String(user._id);
  }, [currentUserId, user?._id]);

  const showError = useCallback((err, fallback) => {
    const status = err?.response?.status;
    const msg = err?.response?.data?.message || fallback;
    setToastError(status ? `${msg} (${status})` : msg);
    setTimeout(() => setToastError(""), 3500);
  }, []);

  useEffect(() => {
    if (!id) return;
    let mounted = true;

    const fetchAllData = async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        const cfg = getAuthConfig();

        const [profileRes, followRes] = await Promise.all([
          axios.get(`${API_BASE}/userpost/seeanyprofile/${id}`, cfg),
          axios.get(`${API_BASE}/followroute/seefollow`, cfg),
        ]);

        if (!mounted) return;

        const profile = profileRes.data?.user || null;
        const rawPosts = Array.isArray(profileRes.data?.userPosts)
          ? profileRes.data.userPosts
          : [];

        setUser(profile);
        setUserPosts(
          rawPosts.map((post) => ({
            ...post,
            likesCount:
              typeof post.likesCount === "number"
                ? post.likesCount
                : Array.isArray(post.likes)
                ? post.likes.length
                : 0,
            commentsCount:
              typeof post.commentsCount === "number"
                ? post.commentsCount
                : Array.isArray(post.comments)
                ? post.comments.length
                : 0,
            isLiked: Boolean(post.isLiked ?? post.likedByMe ?? false),
            isSaved: Boolean(post.isSaved ?? false),
          }))
        );

        setFollowersCount(followRes.data?.followersCount ?? 0);
        setFollowingCount(followRes.data?.followingCount ?? 0);
        setIsFollowing(
          Array.isArray(followRes.data?.followingIds) && profile?._id
            ? followRes.data.followingIds.some(
                (uid) => String(uid) === String(profile._id)
              )
            : false
        );
      } catch (error) {
        if (!mounted) return;
        setErrorMessage("Could not load this profile right now.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchAllData();
    return () => {
      mounted = false;
    };
  }, [id]);

  const activePost =
    selectedPostIndex !== null ? userPosts[selectedPostIndex] || null : null;

  useEffect(() => {
    if (!activePost?._id) return;
    let mounted = true;
    const cfg = getAuthConfig();

    const loadPostEngagement = async () => {
      setCommentsLoading(true);
      try {
        const [checkLikeRes, commentsRes] = await Promise.allSettled([
          tryRequests([
            () => axios.get(`${API_BASE}/likeroute/checklike`, { ...cfg, params: { postId: activePost._id } }),
            () => axios.get(`${API_BASE}/likeroute/checklike/${activePost._id}`, cfg),
          ]),
          tryRequests([
            () => axios.get(`${API_BASE}/comment/seecomments`, { ...cfg, params: { postId: activePost._id } }),
            () => axios.get(`${API_BASE}/comment/seecomments/${activePost._id}`, cfg),
          ]),
        ]);

        if (!mounted) return;

        if (checkLikeRes.status === "fulfilled") {
          const data = checkLikeRes.value.data || {};
          const liked = Boolean(
            data.isLiked ?? data.liked ?? data.hasLiked ?? false
          );
          const count =
            typeof data.likesCount === "number" ? data.likesCount : undefined;

          setUserPosts((prev) =>
            prev.map((p, idx) =>
              idx === selectedPostIndex
                ? {
                    ...p,
                    isLiked: liked,
                    likesCount: count ?? p.likesCount,
                  }
                : p
            )
          );
        }

        if (commentsRes.status === "fulfilled") {
          const data = commentsRes.value.data || {};
          const list = Array.isArray(data.comments)
            ? data.comments
            : Array.isArray(data)
            ? data
            : [];
          const normalized = list.map(normalizeComment);
          setComments(normalized);

          setUserPosts((prev) =>
            prev.map((p, idx) =>
              idx === selectedPostIndex
                ? { ...p, commentsCount: normalized.length }
                : p
            )
          );
        } else {
          setComments([]);
        }
      } finally {
        if (mounted) setCommentsLoading(false);
      }
    };

    loadPostEngagement();
    return () => {
      mounted = false;
    };
  }, [activePost?._id, selectedPostIndex]);

  const handleFollowToggle = async () => {
    if (!user?._id || followLoading) return;
    setFollowLoading(true);

    try {
      const response = await axios.post(
        `${API_BASE}/followroute/follow`,
        { userId: user._id },
        getAuthConfig()
      );

      const message = response.data?.message?.toLowerCase() || "";
      const nextFollowing =
        typeof response.data?.isFollowing === "boolean"
          ? response.data.isFollowing
          : !message.includes("unfollowed");

      setIsFollowing(nextFollowing);
      if (typeof response.data?.followersCount === "number") {
        setFollowersCount(response.data.followersCount);
      } else {
        setFollowersCount((prev) =>
          nextFollowing ? prev + 1 : Math.max(0, prev - 1)
        );
      }
    } catch (error) {
      showError(error, "Failed to update follow status");
    } finally {
      setFollowLoading(false);
    }
  };

  const handleToggleLike = async () => {
    if (!activePost?._id || selectedPostIndex === null || likeSubmitting) return;

    const prevLiked = activePost.isLiked;
    const prevCount = activePost.likesCount;
    const optimisticLiked = !prevLiked;
    const optimisticCount = optimisticLiked
      ? prevCount + 1
      : Math.max(0, prevCount - 1);
    const cfg = getAuthConfig();

    setLikeSubmitting(true);
    setUserPosts((prev) =>
      prev.map((p, idx) =>
        idx === selectedPostIndex
          ? { ...p, isLiked: optimisticLiked, likesCount: optimisticCount }
          : p
      )
    );

    try {
      const res = await tryRequests([
        () => axios.post(`${API_BASE}/likeroute/getlike`, { postId: activePost._id }, cfg),
        () => axios.post(`${API_BASE}/likeroute/getlike/${activePost._id}`, {}, cfg),
      ]);

      const data = res.data || {};
      const finalLiked =
        typeof data.isLiked === "boolean"
          ? data.isLiked
          : typeof data.liked === "boolean"
          ? data.liked
          : optimisticLiked;
      const finalCount =
        typeof data.likesCount === "number" ? data.likesCount : optimisticCount;

      setUserPosts((prev) =>
        prev.map((p, idx) =>
          idx === selectedPostIndex
            ? { ...p, isLiked: finalLiked, likesCount: finalCount }
            : p
        )
      );
    } catch (error) {
      setUserPosts((prev) =>
        prev.map((p, idx) =>
          idx === selectedPostIndex
            ? { ...p, isLiked: prevLiked, likesCount: prevCount }
            : p
        )
      );
      showError(error, "Failed to update like");
    } finally {
      setLikeSubmitting(false);
    }
  };

  const handleOpenLikesModal = async () => {
    if (!activePost?._id) return;
    setLikesModalOpen(true);
    setLikesLoading(true);
    setLikedUsers([]);
    const cfg = getAuthConfig();

    try {
      const res = await tryRequests([
        () => axios.get(`${API_BASE}/likeroute/seelike`, { ...cfg, params: { postId: activePost._id } }),
        () => axios.get(`${API_BASE}/likeroute/seelike/${activePost._id}`, cfg),
      ]);
      const data = res.data || {};
      const list = Array.isArray(data.likes)
        ? data.likes
        : Array.isArray(data.users)
        ? data.users
        : Array.isArray(data)
        ? data
        : [];
      setLikedUsers(list);
    } catch (error) {
      showError(error, "Failed to load likes");
    } finally {
      setLikesLoading(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    const text = commentInput.trim();
    if (!text || !activePost?._id || selectedPostIndex === null || commentSubmitting) {
      return;
    }

    const tempId = `temp-${Date.now()}`;
    const optimisticComment = normalizeComment({
      _id: tempId,
      text,
      username: "You",
      userId: currentUserId,
      createdAt: new Date().toISOString(),
    });
    const cfg = getAuthConfig();

    setCommentSubmitting(true);
    setCommentInput("");
    setComments((prev) => [...prev, optimisticComment]);
    setUserPosts((prev) =>
      prev.map((p, idx) =>
        idx === selectedPostIndex
          ? { ...p, commentsCount: p.commentsCount + 1 }
          : p
      )
    );

    try {
      const res = await tryRequests([
        () => axios.post(`${API_BASE}/comment/addcomment`, { postId: activePost._id, text }, cfg),
        () => axios.post(`${API_BASE}/comment/addcomment`, { postId: activePost._id, comment: text }, cfg),
        () => axios.post(`${API_BASE}/comment/addcomment/${activePost._id}`, { text }, cfg),
      ]);
      const saved = res.data?.comment ? normalizeComment(res.data.comment) : null;

      if (saved) {
        setComments((prev) =>
          prev.map((c) => (c._id === tempId ? saved : c))
        );
      }
    } catch (error) {
      setComments((prev) => prev.filter((c) => c._id !== tempId));
      setUserPosts((prev) =>
        prev.map((p, idx) =>
          idx === selectedPostIndex
            ? { ...p, commentsCount: Math.max(0, p.commentsCount - 1) }
            : p
        )
      );
      setCommentInput(text);
      showError(error, "Failed to post comment");
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!commentId || selectedPostIndex === null || deletingCommentId) return;

    const prevComments = comments;
    setDeletingCommentId(commentId);
    setComments((prev) => prev.filter((c) => c._id !== commentId));
    setUserPosts((prev) =>
      prev.map((p, idx) =>
        idx === selectedPostIndex
          ? { ...p, commentsCount: Math.max(0, p.commentsCount - 1) }
          : p
      )
    );

    try {
      await axios.delete(
        `${API_BASE}/comment/deletecomment/${commentId}`,
        getAuthConfig()
      );
    } catch (error) {
      setComments(prevComments);
      setUserPosts((prev) =>
        prev.map((p, idx) =>
          idx === selectedPostIndex
            ? { ...p, commentsCount: prevComments.length }
            : p
        )
      );
      showError(error, "Failed to delete comment");
    } finally {
      setDeletingCommentId(null);
    }
  };

  const handleToggleSave = () => {
    if (selectedPostIndex === null) return;
    setUserPosts((prev) =>
      prev.map((p, idx) =>
        idx === selectedPostIndex ? { ...p, isSaved: !p.isSaved } : p
      )
    );
  };

  const handleShare = async () => {
    if (!activePost) return;
    try {
      await navigator.clipboard?.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleNextPost = useCallback(() => {
    setSelectedPostIndex((prev) =>
      prev !== null && prev < userPosts.length - 1 ? prev + 1 : prev
    );
    setCommentInput("");
  }, [userPosts.length]);

  const handlePrevPost = useCallback(() => {
    setSelectedPostIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
    setCommentInput("");
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedPostIndex(null);
    setLikesModalOpen(false);
    setCommentInput("");
    setCopiedLink(false);
  }, []);

  useEffect(() => {
    if (selectedPostIndex === null) return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") {
        if (e.key === "Escape") handleCloseModal();
        return;
      }
      if (e.key === "ArrowRight") handleNextPost();
      else if (e.key === "ArrowLeft") handlePrevPost();
      else if (e.key === "Escape") handleCloseModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedPostIndex, handleNextPost, handlePrevPost, handleCloseModal]);

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center px-5">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 max-w-md w-full text-center shadow-sm">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center">
            <Users size={30} className="text-blue-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-5">
            User not found
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            {errorMessage || "This profile may no longer be available."}
          </p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mt-6 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/90 text-slate-800 selection:bg-blue-600 selection:text-white">
      {toastError && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[70] bg-rose-600 text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg">
          {toastError}
        </div>
      )}

      <div className="max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-9">
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-center text-slate-700 hover:text-blue-600 hover:bg-blue-50 transition"
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>
          <button
            type="button"
            className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-center text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition"
            aria-label="More options"
          >
            <MoreHorizontal size={20} />
          </button>
        </div>

        <header className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-slate-200/80 flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-12">
          <div className="shrink-0">
            <div className="p-[3px] rounded-full bg-gradient-to-tr from-sky-400 via-blue-600 to-indigo-600 shadow-sm">
              <div className="w-24 h-24 sm:w-36 sm:h-36 rounded-full border-4 border-white overflow-hidden bg-blue-50 flex items-center justify-center font-bold text-2xl sm:text-4xl text-blue-600">
                {user.profilePic ? (
                  <img
                    src={user.profilePic}
                    alt={user.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  getInitials(user.fullname || user.username)
                )}
              </div>
            </div>
          </div>

          <div className="flex-1 w-full text-center sm:text-left min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                {user.username}
              </h1>

              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                {isOwnProfile ? (
                  <button
                    type="button"
                    onClick={() => navigate("/settings")}
                    className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold border border-slate-200 transition"
                  >
                    Edit profile
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleFollowToggle}
                      disabled={followLoading}
                      className={`px-5 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition active:scale-[0.98] ${
                        isFollowing
                          ? "bg-slate-100 text-slate-800 border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                          : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-200"
                      }`}
                    >
                      {followLoading ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : isFollowing ? (
                        <>
                          <UserCheck size={16} />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus size={16} />
                          Follow
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/messages/${user._id}`)}
                      className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-sm font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <MessageSquare size={16} />
                      Message
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center sm:justify-start gap-7 sm:gap-10 py-3.5 border-y sm:border-y-0 border-slate-100 my-4 text-sm">
              <div>
                <span className="font-bold text-slate-900 tabular-nums">
                  {userPosts.length}
                </span>{" "}
                <span className="text-slate-500">posts</span>
              </div>
              <div>
                <span className="font-bold text-slate-900 tabular-nums">
                  {followersCount}
                </span>{" "}
                <span className="text-slate-500">followers</span>
              </div>
              <div>
                <span className="font-bold text-slate-900 tabular-nums">
                  {followingCount}
                </span>{" "}
                <span className="text-slate-500">following</span>
              </div>
            </div>

            <div className="text-sm space-y-1">
              <h2 className="font-bold text-slate-900">
                {user.fullname || user.username}
              </h2>
              {user.bio && (
                <p className="text-slate-600 whitespace-pre-line leading-relaxed">
                  {user.bio}
                </p>
              )}
            </div>
          </div>
        </header>

        <div className="flex items-center justify-center border-b border-slate-200 mt-6">
          <div className="flex items-center gap-2 py-3.5 px-4 border-b-2 border-blue-600 text-blue-600 text-xs font-bold tracking-widest uppercase">
            <Grid3X3 size={15} />
            <span>Posts</span>
          </div>
        </div>

        <main className="mt-4 sm:mt-6">
          {userPosts.length > 0 ? (
            <div className="grid grid-cols-3 gap-1 sm:gap-3 md:gap-4">
              {userPosts.map((post, index) => (
                <button
                  key={post._id || index}
                  type="button"
                  onClick={() => setSelectedPostIndex(index)}
                  className="group relative aspect-square bg-white rounded-lg sm:rounded-2xl border border-slate-200/70 overflow-hidden text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {post.mediatype !== "text" && post.mediaurl ? (
                    <img
                      src={post.mediaurl}
                      alt={post.caption || `Post by ${user.username}`}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full p-3 sm:p-5 flex items-center justify-center text-center bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-100 text-slate-800">
                      <p className="text-xs sm:text-sm font-medium line-clamp-5">
                        {post.caption || "Text Post"}
                      </p>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 sm:gap-6 text-white font-bold text-xs sm:text-base">
                    <span className="inline-flex items-center gap-1.5">
                      <Heart size={18} className="fill-white" />
                      <span className="tabular-nums">{post.likesCount || 0}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle size={18} className="fill-white" />
                      <span className="tabular-nums">{post.commentsCount || 0}</span>
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/80 py-20 px-4 text-center shadow-sm">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-500 mb-4">
                <ImageIcon size={30} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">No Posts Yet</h3>
              <p className="text-sm text-slate-500 mt-1">
                {user.username} hasn't shared anything yet.
              </p>
            </div>
          )}
        </main>
      </div>

      {selectedPostIndex !== null && activePost && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6"
          onClick={handleCloseModal}
        >
          <button
            type="button"
            onClick={handleCloseModal}
            className="fixed top-4 right-4 text-white bg-slate-900/75 hover:bg-slate-900 p-2.5 rounded-full z-50 transition"
            aria-label="Close viewer"
          >
            <X size={22} />
          </button>

          {selectedPostIndex > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrevPost();
              }}
              className="hidden sm:flex fixed left-5 text-slate-800 bg-white/95 hover:bg-white p-2.5 rounded-full z-50 shadow-lg transition"
              aria-label="Previous post"
            >
              <ChevronLeft size={24} />
            </button>
          )}

          {selectedPostIndex < userPosts.length - 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNextPost();
              }}
              className="hidden sm:flex fixed right-5 text-slate-800 bg-white/95 hover:bg-white p-2.5 rounded-full z-50 shadow-lg transition"
              aria-label="Next post"
            >
              <ChevronRight size={24} />
            </button>
          )}

          <div
            className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col md:flex-row overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-1 bg-slate-950 flex items-center justify-center min-h-[260px] max-h-[46vh] md:max-h-[92vh]">
              {activePost.mediatype !== "text" && activePost.mediaurl ? (
                <img
                  src={activePost.mediaurl}
                  alt={activePost.caption || "Selected post"}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="p-8 sm:p-12 text-center bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 w-full h-full flex items-center justify-center">
                  <p className="text-lg sm:text-2xl font-medium text-white leading-relaxed max-w-md">
                    {activePost.caption || "Text Post"}
                  </p>
                </div>
              )}
            </div>

            <div className="w-full md:w-[410px] border-t md:border-t-0 md:border-l border-slate-200 flex flex-col bg-white max-h-[46vh] md:max-h-[92vh]">
              <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full border border-blue-100 bg-blue-50 flex items-center justify-center text-xs font-bold text-blue-600 overflow-hidden shrink-0">
                    {user.profilePic ? (
                      <img
                        src={user.profilePic}
                        alt={user.username}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      getInitials(user.fullname || user.username)
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-slate-900 truncate">
                      {user.username}
                    </h4>
                    {formatDate(activePost.createdAt) && (
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Calendar size={11} />
                        {formatDate(activePost.createdAt)}
                      </p>
                    )}
                  </div>
                </div>

                {!isOwnProfile && (
                  <button
                    type="button"
                    onClick={handleFollowToggle}
                    disabled={followLoading}
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg transition ${
                      isFollowing
                        ? "text-slate-700 bg-slate-100 hover:bg-rose-50 hover:text-rose-600"
                        : "text-blue-600 bg-blue-50 hover:bg-blue-100"
                    }`}
                  >
                    {isFollowing ? "Following" : "Follow"}
                  </button>
                )}
              </div>

              <div className="p-4 flex-1 overflow-y-auto text-sm space-y-4">
                {activePost.caption && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 shrink-0 flex items-center justify-center text-xs font-bold text-blue-600 overflow-hidden">
                      {user.profilePic ? (
                        <img
                          src={user.profilePic}
                          alt={user.username}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        getInitials(user.fullname || user.username)
                      )}
                    </div>
                    <p className="text-slate-700 leading-relaxed break-words">
                      <span className="font-bold text-slate-900 mr-2">
                        {user.username}
                      </span>
                      {activePost.caption}
                    </p>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 space-y-3">
                  {commentsLoading ? (
                    <div className="flex items-center gap-2 text-xs text-slate-400 py-2">
                      <Loader2 size={14} className="animate-spin" />
                      <span>Loading comments...</span>
                    </div>
                  ) : comments.length > 0 ? (
                    comments.map((comment) => {
                      const canDelete =
                        currentUserId &&
                        comment.userId &&
                        String(currentUserId) === String(comment.userId);
                      return (
                        <div
                          key={comment._id}
                          className="group flex items-start justify-between gap-2"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                              {getInitials(comment.username)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-slate-700 leading-snug break-words">
                                <span className="font-semibold text-slate-900 mr-1.5">
                                  {comment.username}
                                </span>
                                {comment.text}
                              </p>
                              {formatDate(comment.createdAt) && (
                                <span className="text-[11px] text-slate-400">
                                  {formatDate(comment.createdAt)}
                                </span>
                              )}
                            </div>
                          </div>

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(comment._id)}
                              disabled={deletingCommentId === comment._id}
                              className="text-slate-400 hover:text-rose-600 p-1 rounded transition opacity-80 hover:opacity-100"
                              aria-label="Delete comment"
                            >
                              {deletingCommentId === comment._id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Trash2 size={13} />
                              )}
                            </button>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-xs text-slate-400">
                      No comments yet. Be the first to reply.
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-200 p-4 space-y-2.5 bg-slate-50/70 shrink-0">
                <div className="flex items-center justify-between text-slate-800">
                  <div className="flex items-center gap-3.5">
                    <button
                      type="button"
                      onClick={handleToggleLike}
                      disabled={likeSubmitting}
                      className="hover:scale-105 transition active:scale-95"
                      aria-label={activePost.isLiked ? "Unlike post" : "Like post"}
                    >
                      <Heart
                        size={23}
                        className={
                          activePost.isLiked
                            ? "fill-rose-500 text-rose-500"
                            : "text-slate-800 hover:text-rose-500"
                        }
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        document.getElementById("other-profile-comment")?.focus()
                      }
                      className="hover:text-blue-600 transition"
                      aria-label="Focus comment input"
                    >
                      <MessageCircle size={23} />
                    </button>
                    <button
                      type="button"
                      onClick={handleShare}
                      className="hover:text-blue-600 transition"
                      aria-label="Copy link"
                    >
                      {copiedLink ? (
                        <Check size={22} className="text-emerald-600" />
                      ) : (
                        <Share2 size={22} />
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleSave}
                    className="hover:text-blue-600 transition"
                    aria-label={activePost.isSaved ? "Remove bookmark" : "Save post"}
                  >
                    <Bookmark
                      size={23}
                      className={
                        activePost.isSaved
                          ? "fill-blue-600 text-blue-600"
                          : "text-slate-800"
                      }
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <button
                    type="button"
                    onClick={handleOpenLikesModal}
                    className="font-bold text-slate-900 hover:underline tabular-nums"
                  >
                    {activePost.likesCount || 0}{" "}
                    {activePost.likesCount === 1 ? "like" : "likes"}
                  </button>
                  <span className="text-slate-500 tabular-nums">
                    {activePost.commentsCount || comments.length} comments
                  </span>
                </div>

                <form
                  onSubmit={handleAddComment}
                  className="pt-2 border-t border-slate-200/80 flex items-center gap-2"
                >
                  <input
                    id="other-profile-comment"
                    type="text"
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder="Add a comment..."
                    className="bg-transparent text-sm text-slate-800 focus:outline-none flex-1 placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={!commentInput.trim() || commentSubmitting}
                    className="inline-flex items-center gap-1 text-blue-600 font-bold text-sm hover:text-blue-700 disabled:text-slate-300 transition"
                  >
                    <span>Post</span>
                    <Send size={14} />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {likesModalOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLikesModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-sm overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900">Likes</h3>
              <button
                type="button"
                onClick={() => setLikesModalOpen(false)}
                className="p-1 text-slate-500 hover:text-slate-800 rounded-lg"
                aria-label="Close likes list"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto p-3 space-y-2.5">
              {likesLoading ? (
                <div className="flex items-center justify-center py-8 text-slate-400">
                  <Loader2 size={20} className="animate-spin" />
                </div>
              ) : likedUsers.length > 0 ? (
                likedUsers.map((entry, idx) => {
                  const person = entry.user || entry;
                  const label = person.username || person.fullname || "User";
                  return (
                    <div
                      key={person._id || idx}
                      className="flex items-center gap-3 px-2 py-1.5 rounded-xl hover:bg-slate-50"
                    >
                      <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-600 font-bold text-xs flex items-center justify-center overflow-hidden">
                        {person.profilePic ? (
                          <img
                            src={person.profilePic}
                            alt={label}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          getInitials(label)
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {label}
                        </p>
                        {person.fullname && (
                          <p className="text-xs text-slate-500 truncate">
                            {person.fullname}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-center text-sm text-slate-400 py-8">
                  No likes to show yet.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OtherUserProfile;
