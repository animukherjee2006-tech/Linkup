import React, { useEffect, useState } from "react";
import { Bookmark, Loader2 } from "lucide-react";
import { apiClient } from "../utils/api";
import PostCard from "../components/PostCard";

const Saved = () => {
  const [posts, setPosts] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [savedRes, profileRes] = await Promise.all([
          apiClient.get("/api/posts/saved"),
          apiClient.get("/api/userpost/seeprofile"),
        ]);
        setPosts(savedRes.data?.posts || []);
        setCurrentUserId(profileRes.data?.userprofile?._id || null);
      } catch {
        setPosts([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 size={28} className="animate-spin text-zinc-400" />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-200">
        <Bookmark size={22} className="text-zinc-900" />
        <h1 className="text-xl font-bold text-zinc-900">Saved Posts</h1>
      </div>

      {posts.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center">
          <Bookmark size={40} className="mx-auto text-zinc-300 mb-3" />
          <p className="font-semibold text-zinc-800">No saved posts yet</p>
          <p className="text-sm text-zinc-500 mt-1">
            Tap the bookmark icon on any post to save it here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              currentUserId={currentUserId}
              onPostDeleted={(id) =>
                setPosts((prev) => prev.filter((p) => p._id !== id))
              }
              onPostUpdated={(updated) =>
                setPosts((prev) =>
                  prev.map((p) => (p._id === updated._id ? updated : p))
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Saved;
