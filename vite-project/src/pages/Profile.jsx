import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Settings,
  Grid3X3,
  Image as ImageIcon,
  User,
  X,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  UserPlus,
  UserCheck,
  Send,
  Calendar,
  Check,
} from "lucide-react";

const API_BASE = "https://linkup-144b.onrender.com/api";

const formatPostDate = (dateValue) => {
  if (!dateValue) return "";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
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

const normalizePost = (post, currentUserId) => {
  const likesArray = Array.isArray(post.likes) ? post.likes : [];
  const likedFromArray =
    currentUserId && likesArray.some((id) => String(id) === String(currentUserId));
  const isLiked = Boolean(
    post.isLiked ?? post.likedByMe ?? post.hasLiked ?? likedFromArray
  );

  const commentsArray = Array.isArray(post.comments) ? post.comments : [];
  const likesCount =
    typeof post.likesCount === "number"
      ? post.likesCount
      : likesArray.length || 0;
  const commentsCount =
    typeof post.commentsCount === "number"
      ? post.commentsCount
      : commentsArray.length || 0;

  return {
    ...post,
    isLiked,
    likesCount,
    comments: commentsArray,
    commentsCount,
    isSaved: Boolean(post.isSaved ?? post.savedByMe),
  };
};

const ProfileSkeleton = () => (
  <div className="min-h-screen bg-slate-50/80">
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12 animate-pulse">
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 flex flex-col sm:flex-row items-center sm:items-start gap-8 sm:gap-12">
        <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-slate-200 shrink-0" />
        <div className="flex-1 w-full space-y-4">
          <div className="h-7 w-48 bg-slate-200 rounded-lg mx-auto sm:mx-0" />
          <div className="flex justify-center sm:justify-start gap-8">
            <div className="h-5 w-20 bg-slate-200 rounded" />
            <div className="h-5 w-24 bg-slate-200 rounded" />
            <div className="h-5 w-24 bg-slate-200 rounded" />
          </div>
          <div className="h-4 w-36 bg-slate-200 rounded mx-auto sm:mx-0" />
          <div className="h-4 w-full max-w-md bg-slate-200 rounded mx-auto sm:mx-0" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1 sm:gap-3 mt-8">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="aspect-square rounded-xl bg-slate-200/90"
          />
        ))}
      </div>
    </div>
  </div>
);

const UserProfile = () => {
  const [user, setUser] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Post viewer modal state
  const [selectedPostIndex, setSelectedPostIndex] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [likingPostId, setLikingPostId] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const navigate = useNavigate();

  const authConfig = useMemo(() => {
    const token = localStorage.getItem("token");
    return {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      withCredentials: true,
    };
  }, []);

  const currentUserId = useMemo(() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user") || "null");
      return storedUser?._id || storedUser?.id || localStorage.getItem("userId") || null;
    } catch {
      return localStorage.getItem("userId") || null;
    }
  }, []);

  const isOwnProfile = useMemo(() => {
    if (!user) return true;
    if (typeof user.isOwnProfile === "boolean") return user.isOwnProfile;
    if (!currentUserId || !user._id) return true;
    return String(currentUserId) === String(user._id);
  }, [user, currentUserId]);

  useEffect(() => {
    let isMounted = true;

    const fetchAllData = async () => {
      setLoading(true);
      setErrorMessage("");

      try {
        const [profileRes, postsRes, followRes] = await Promise.all([
          axios.get(`${API_BASE}/userpost/seeprofile`, authConfig),
          axios.get(`${API_BASE}/userpost/seeuserposts`, authConfig),
          axios.get(`${API_BASE}/followroute/seefollow`, authConfig),
        ]);

        if (!isMounted) return;

        const profileData = profileRes.data?.userprofile || null;
        const rawPosts = Array.isArray(postsRes.data?.userposts)
          ? postsRes.data.userposts
          : [];
        const viewerId = profileData?._id || currentUserId;

        setUser(profileData);
        setUserPosts(rawPosts.map((p) => normalizePost(p, viewerId)));
        setFollowersCount(followRes.data?.followersCount ?? 0);
        setFollowingCount(followRes.data?.followingCount ?? 0);
        setIsFollowing(Boolean(followRes.data?.isFollowing));
      } catch (error) {
        if (!isMounted) return;

        if (error.response?.status === 401) {
          localStorage.removeItem("isLoggedIn");
          localStorage.removeItem("token");
          navigate("/login");
          return;
        }

        console.error("Profile fetch error:", error);
        setErrorMessage("We couldn't load your profile right now. Please try again.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchAllData();
    return () => {
      isMounted = false;
    };
  }, [authConfig, currentUserId, navigate]);

  const activePost =
    selectedPostIndex !== null ? userPosts[selectedPostIndex] || null : null;

  const handleCloseModal = useCallback(() => {
    setSelectedPostIndex(null);
    setCommentText("");
    setCopiedLink(false);
  }, []);

  const handleNextPost = useCallback(() => {
    setSelectedPostIndex((prev) =>
      prev !== null && prev < userPosts.length - 1 ? prev + 1 : prev
    );
    setCommentText("");
  }, [userPosts.length]);

  const handlePrevPost = useCallback(() => {
    setSelectedPostIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
    setCommentText("");
  }, []);

  // Keyboard navigation inside modal
  useEffect(() => {
    if (selectedPostIndex === null) return;

    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") {
        if (e.key === "Escape") handleCloseModal();
        return;
      }

      if (e.key === "ArrowRight") handleNextPost();
      else if (e.key === "ArrowLeft") handlePrevPost();
      else if (e.key === "Escape") handleCloseModal();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPostIndex, handleNextPost, handlePrevPost, handleCloseModal]);

  // Follow / Unfollow handler (for non-owner profiles)
  const handleToggleFollow = async () => {
    if (!user?._id || followLoading) return;
    const prevFollowing = isFollowing;
    const prevCount = followersCount;

    setFollowLoading(true);
    setIsFollowing(!prevFollowing);
    setFollowersCount((c) => (prevFollowing ? Math.max(0, c - 1) : c + 1));

    try {
      const res = await axios.post(
        `${API_BASE}/followroute/toggle/${user._id}`,
        {},
        authConfig
      );
      if (typeof res.data?.followersCount === "number") {
        setFollowersCount(res.data.followersCount);
      }
      if (typeof res.data?.isFollowing === "boolean") {
        setIsFollowing(res.data.isFollowing);
      }
    } catch (error) {
      console.error("Follow toggle error:", error);
      setIsFollowing(prevFollowing);
      setFollowersCount(prevCount);
    } finally {
      setFollowLoading(false);
    }
  };

  // Like / Unlike post with optimistic update
  const handleToggleLike = async (postIndex) => {
    const targetPost = userPosts[postIndex];
    if (!targetPost || likingPostId === targetPost._id) return;

    const nextLiked = !targetPost.isLiked;
    const nextCount = nextLiked
      ? targetPost.likesCount + 1
      : Math.max(0, targetPost.likesCount - 1);

    setLikingPostId(targetPost._id);
    setUserPosts((prev) =>
      prev.map((post, idx) =>
        idx === postIndex
          ? { ...post, isLiked: nextLiked, likesCount: nextCount }
          : post
      )
    );

    try {
      const res = await axios.post(
        `${API_BASE}/userpost/like/${targetPost._id}`,
        {},
        authConfig
      );
      if (typeof res.data?.likesCount === "number" || typeof res.data?.isLiked === "boolean") {
        setUserPosts((prev) =>
          prev.map((post, idx) =>
            idx === postIndex
              ? {
                  ...post,
                  isLiked: res.data.isLiked ?? nextLiked,
                  likesCount: res.data.likesCount ?? nextCount,
                }
              : post
          )
        );
      }
    } catch (error) {
      console.error("Like toggle error:", error);
      setUserPosts((prev) =>
        prev.map((post, idx) =>
          idx === postIndex
            ? {
                ...post,
                isLiked: targetPost.isLiked,
                likesCount: targetPost.likesCount,
              }
            : post
        )
      );
    } finally {
      setLikingPostId(null);
    }
  };

  const handleToggleSave = (postIndex) => {
    setUserPosts((prev) =>
      prev.map((post, idx) =>
        idx === postIndex ? { ...post, isSaved: !post.isSaved } : post
      )
    );
  };

  const handleSharePost = async (post) => {
    const shareUrl = `${window.location.origin}/post/${post._id || ""}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 1800);
      }
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || !activePost || selectedPostIndex === null || submittingComment) {
      return;
    }

    const optimisticComment = {
      _id: `temp-${Date.now()}`,
      text: trimmed,
      username: user?.username || "You",
      profilePic: user?.profilePic || "",
      createdAt: new Date().toISOString(),
    };

    const targetIndex = selectedPostIndex;
    setSubmittingComment(true);
    setCommentText("");

    setUserPosts((prev) =>
      prev.map((post, idx) =>
        idx === targetIndex
          ? {
              ...post,
              comments: [...post.comments, optimisticComment],
              commentsCount: post.commentsCount + 1,
            }
          : post
      )
    );

    try {
      const res = await axios.post(
        `${API_BASE}/userpost/comment/${activePost._id}`,
        { text: trimmed },
        authConfig
      );

      const serverComment = res.data?.comment;
      if (serverComment) {
        setUserPosts((prev) =>
          prev.map((post, idx) => {
            if (idx !== targetIndex) return post;
            const replaced = post.comments.map((c) =>
              c._id === optimisticComment._id ? serverComment : c
            );
            return {
              ...post,
              comments: replaced,
              commentsCount: res.data?.commentsCount ?? replaced.length,
            };
          })
        );
      }
    } catch (error) {
      console.error("Comment submit error:", error);
      setUserPosts((prev) =>
        prev.map((post, idx) => {
          if (idx !== targetIndex) return post;
          const reverted = post.comments.filter(
            (c) => c._id !== optimisticComment._id
          );
          return {
            ...post,
            comments: reverted,
            commentsCount: Math.max(0, post.commentsCount - 1),
          };
        })
      );
      setCommentText(trimmed);
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center">
            <User size={30} className="text-blue-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-5">
            Profile unavailable
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            {errorMessage || "We couldn't load your profile right now."}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/90 text-slate-800 selection:bg-blue-600 selection:text-white">
      <div className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-10">
        {/* Profile Header */}
        <header className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-slate-200/80 flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-12">
          {/* Avatar */}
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

          {/* Metadata & Actions */}
          <div className="flex-1 w-full text-center sm:text-left min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                {user.username}
              </h1>

              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                {isOwnProfile ? (
                  <>
                    <button
                      onClick={() => navigate("/settings")}
                      className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200/80 text-slate-800 border border-slate-200 font-semibold text-sm rounded-xl transition active:scale-[0.98]"
                    >
                      Edit profile
                    </button>
                    <button
                      onClick={() => navigate("/settings")}
                      className="p-2 bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-slate-200 rounded-xl transition active:scale-[0.98]"
                      aria-label="Settings"
                    >
                      <Settings size={18} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={handleToggleFollow}
                      disabled={followLoading}
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 font-semibold text-sm rounded-xl transition active:scale-[0.98] ${
                        isFollowing
                          ? "bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200"
                          : "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                      }`}
                    >
                      {isFollowing ? (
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
                      onClick={() => navigate(`/messages/${user._id || user.username}`)}
                      className="px-4 py-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-semibold text-sm rounded-xl transition active:scale-[0.98]"
                    >
                      Message
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Stats */}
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

            {/* Bio */}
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

        {/* Grid Tab */}
        <div className="flex items-center justify-center border-b border-slate-200 mt-6">
          <div className="flex items-center gap-2 py-3.5 px-4 border-b-2 border-blue-600 text-blue-600 text-xs font-bold tracking-widest uppercase">
            <Grid3X3 size={15} />
            <span>Posts</span>
          </div>
        </div>

        {/* Posts Grid */}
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
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full p-3 sm:p-5 flex items-center justify-center text-center bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-100 text-slate-800">
                      <p className="text-xs sm:text-sm font-medium line-clamp-5 leading-snug">
                        {post.caption || "Text Post"}
                      </p>
                    </div>
                  )}

                  {/* Hover Overlay */}
                  <div className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-4 sm:gap-6 text-white font-bold text-xs sm:text-base backdrop-blur-[1px]">
                    <span className="inline-flex items-center gap-1.5">
                      <Heart size={18} className="fill-white" />
                      <span className="tabular-nums">{post.likesCount}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle size={18} className="fill-white" />
                      <span className="tabular-nums">{post.commentsCount}</span>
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
              <p className="text-sm text-slate-500 mt-1.5 max-w-sm mx-auto">
                {isOwnProfile
                  ? "Share your first photo or update to start building your grid."
                  : `${user.username} hasn't shared any posts yet.`}
              </p>
            </div>
          )}
        </main>
      </div>

      {/* Post Viewer Modal */}
      {selectedPostIndex !== null && activePost && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6"
          onClick={handleCloseModal}
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={handleCloseModal}
            className="fixed top-4 right-4 text-white/90 hover:text-white bg-slate-900/70 hover:bg-slate-900 p-2.5 rounded-full z-50 transition"
            aria-label="Close post viewer"
          >
            <X size={22} />
          </button>

          {/* Prev Button */}
          {selectedPostIndex > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrevPost();
              }}
              className="hidden sm:flex fixed left-5 text-slate-800 bg-white/95 hover:bg-white p-2.5 rounded-full z-50 shadow-lg transition active:scale-95"
              aria-label="Previous post"
            >
              <ChevronLeft size={24} />
            </button>
          )}

          {/* Next Button */}
          {selectedPostIndex < userPosts.length - 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNextPost();
              }}
              className="hidden sm:flex fixed right-5 text-slate-800 bg-white/95 hover:bg-white p-2.5 rounded-full z-50 shadow-lg transition active:scale-95"
              aria-label="Next post"
            >
              <ChevronRight size={24} />
            </button>
          )}

          {/* Modal Card */}
          <div
            className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col md:flex-row overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Media Column */}
            <div className="flex-1 bg-slate-950 flex items-center justify-center min-h-[260px] max-h-[48vh] md:max-h-[92vh] relative">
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

            {/* Details & Comments Column */}
            <div className="w-full md:w-[410px] border-t md:border-t-0 md:border-l border-slate-200 flex flex-col bg-white max-h-[44vh] md:max-h-[92vh]">
              {/* Author Header */}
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
                    {formatPostDate(activePost.createdAt) && (
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Calendar size={11} />
                        {formatPostDate(activePost.createdAt)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Mobile prev/next controls */}
                <div className="flex sm:hidden items-center gap-1">
                  <button
                    type="button"
                    disabled={selectedPostIndex === 0}
                    onClick={handlePrevPost}
                    className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-35"
                    aria-label="Previous post"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={selectedPostIndex >= userPosts.length - 1}
                    onClick={handleNextPost}
                    className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-35"
                    aria-label="Next post"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* Scrollable Caption + Comments */}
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
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 mr-2">
                        {user.username}
                      </span>
                      <span className="text-slate-700 leading-relaxed break-words">
                        {activePost.caption}
                      </span>
                    </div>
                  </div>
                )}

                {activePost.comments.length > 0 ? (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    {activePost.comments.map((comment, idx) => {
                      const authorName =
                        comment.username ||
                        comment.user?.username ||
                        comment.author?.username ||
                        "User";
                      const text = comment.text || comment.content || "";
                      return (
                        <div
                          key={comment._id || idx}
                          className="flex items-start gap-2.5"
                        >
                          <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                            {getInitials(authorName)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-slate-700 leading-snug break-words">
                              <span className="font-semibold text-slate-900 mr-1.5">
                                {authorName}
                              </span>
                              {text}
                            </p>
                            {formatPostDate(comment.createdAt) && (
                              <span className="text-[11px] text-slate-400">
                                {formatPostDate(comment.createdAt)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 pt-2">
                    No comments yet. Start the conversation below.
                  </p>
                )}
              </div>

              {/* Actions & Comment Composer */}
              <div className="border-t border-slate-200 p-4 space-y-2.5 bg-slate-50/70 shrink-0">
                <div className="flex items-center justify-between text-slate-800">
                  <div className="flex items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(selectedPostIndex)}
                      disabled={likingPostId === activePost._id}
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
                        document.getElementById("post-comment-input")?.focus()
                      }
                      className="hover:text-blue-600 transition"
                      aria-label="Focus comment input"
                    >
                      <MessageCircle size={23} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSharePost(activePost)}
                      className="hover:text-blue-600 transition inline-flex items-center gap-1"
                      aria-label="Copy post link"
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
                    onClick={() => handleToggleSave(selectedPostIndex)}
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
                  <span className="font-bold text-slate-900 tabular-nums">
                    {activePost.likesCount}{" "}
                    {activePost.likesCount === 1 ? "like" : "likes"}
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {activePost.commentsCount}{" "}
                    {activePost.commentsCount === 1 ? "comment" : "comments"}
                  </span>
                </div>

                <form
                  onSubmit={handleAddComment}
                  className="pt-2 border-t border-slate-200/80 flex items-center gap-2"
                >
                  <input
                    id="post-comment-input"
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add a comment..."
                    className="bg-transparent text-sm text-slate-800 focus:outline-none flex-1 placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={!commentText.trim() || submittingComment}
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
    </div>
  );
};

export default UserProfile;
