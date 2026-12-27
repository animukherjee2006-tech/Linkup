import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, PlusSquare, RefreshCw } from "lucide-react";
import { apiClient } from "../utils/api";
import PostCard from "../components/PostCard";

function Home() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const sentinelRef = useRef(null);

  const fetchFeed = useCallback(async (pageNum = 1, append = false) => {
    try {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);
      setError("");

      const [postsRes, profileRes] = await Promise.all([
        apiClient.get(`/api/posts/seeposts?page=${pageNum}&limit=10`),
        pageNum === 1
          ? apiClient.get("/api/userpost/seeprofile").catch(() => null)
          : Promise.resolve(null),
      ]);

      const incoming = postsRes.data?.postss || [];
      setPosts((prev) => (append ? [...prev, ...incoming] : incoming));
      setHasMore(Boolean(postsRes.data?.hasMore));
      if (profileRes?.data?.userprofile?._id) {
        setCurrentUserId(profileRes.data.userprofile._id);
      }
    } catch {
      setError("Could not load your feed. Please try again.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed(1, false);
  }, [fetchFeed]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          const next = page + 1;
          setPage(next);
          fetchFeed(next, true);
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, page, fetchFeed]);

  if (loading) {
    return (
      <div className="max-w-xl mx-auto space-y-6">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-4 animate-pulse"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-zinc-200" />
              <div className="h-3.5 w-32 bg-zinc-200 rounded" />
            </div>
            <div className="h-72 bg-zinc-200 rounded-xl" />
            <div className="h-3.5 w-48 bg-zinc-200 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-zinc-200 rounded-2xl p-10 text-center">
        <p className="text-zinc-700 font-medium">{error}</p>
        <button
          type="button"
          onClick={() => fetchFeed(1, false)}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800"
        >
          <RefreshCw size={15} /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {posts.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center">
          <PlusSquare size={40} className="mx-auto text-zinc-300 mb-3" />
          <h2 className="text-lg font-semibold text-zinc-900">
            Welcome to LinkUp
          </h2>
          <p className="text-sm text-zinc-500 mt-1">
            Follow people or create your first post to get started.
          </p>
          <button
            type="button"
            onClick={() => navigate("/mainlayout/create-post")}
            className="mt-4 px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800"
          >
            Create Post
          </button>
        </div>
      ) : (
        <>
          {posts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              currentUserId={currentUserId}
              onPostUpdated={(updated) =>
                setPosts((prev) =>
                  prev.map((p) => (p._id === updated._id ? updated : p))
                )
              }
              onPostDeleted={(id) =>
                setPosts((prev) => prev.filter((p) => p._id !== id))
              }
            />
          ))}

          <div ref={sentinelRef} className="py-4 flex justify-center">
            {loadingMore && (
              <Loader2 size={24} className="animate-spin text-zinc-400" />
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Home;
