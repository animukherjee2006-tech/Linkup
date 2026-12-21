import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Flame, Users, Search, Tag, Heart, MessageCircle, Check } from 'lucide-react';
import discoveryApi from '../services/discoveryApi';

const Explore = () => {
  const [activeTab, setActiveTab] = useState('for-you');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [timeframe, setTimeframe] = useState('week');

  const [posts, setPosts] = useState([]);
  const [people, setPeople] = useState([]);
  const [interests, setInterests] = useState([]);
  const [suggestedInterests, setSuggestedInterests] = useState([]);
  const [showInterests, setShowInterests] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchMode, setSearchMode] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      if (searchQuery.trim()) setActiveTab('search');
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadInterests = useCallback(async () => {
    try {
      const res = await discoveryApi.getInterests();
      setInterests(res.interests || []);
      setSuggestedInterests(res.suggested || []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const loadTabContent = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      if (activeTab === 'for-you') {
        const res = await discoveryApi.getRecommended({ limit: 15 });
        setPosts(res.posts || []);
      } else if (activeTab === 'trending') {
        const res = await discoveryApi.getTrending({ timeframe, limit: 15 });
        setPosts(res.posts || []);
      } else if (activeTab === 'people') {
        const res = await discoveryApi.discoverPeople({ limit: 15 });
        setPeople(res.people || []);
      } else if (activeTab === 'search') {
        if (!debouncedQuery.trim()) {
          setPosts([]);
          setSearchMode('');
          setLoading(false);
          return;
        }
        const res = await discoveryApi.semanticSearch({ q: debouncedQuery, limit: 15 });
        setPosts(res.posts || []);
        setSearchMode(res.mode || '');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load discovery content');
    } finally {
      setLoading(false);
    }
  }, [activeTab, timeframe, debouncedQuery]);

  useEffect(() => {
    loadInterests();
  }, [loadInterests]);

  useEffect(() => {
    loadTabContent();
  }, [loadTabContent]);

  const toggleInterest = async (item) => {
    const exists = interests.includes(item);
    const updated = exists ? interests.filter((i) => i !== item) : [...interests, item];
    setInterests(updated);
    try {
      await discoveryApi.updateInterests({ interests: updated });
    } catch (err) {
      console.error(err);
    }
  };

  const tabs = [
    { id: 'for-you', label: 'For You', icon: Sparkles },
    { id: 'trending', label: 'Trending', icon: Flame },
    { id: 'people', label: 'People', icon: Users },
    { id: 'search', label: 'AI Search', icon: Search },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Sparkles className="text-indigo-600" size={24} />
              Smart Discovery
            </h1>
            <p className="text-sm text-gray-500">
              AI-powered recommendations, trending discussions, and natural-language search.
            </p>
          </div>
          <button
            onClick={() => setShowInterests(!showInterests)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 flex items-center gap-1.5"
          >
            <Tag size={14} /> Manage Interests ({interests.length})
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Try "Find posts about MERN stack projects" or "AI discussions"...'
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        {/* Interest Selector */}
        {showInterests && (
          <div className="pt-3 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-700 mb-2">
              Select your interests to personalize your For You & People recommendations:
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestedInterests.map((item) => {
                const selected = interests.includes(item);
                return (
                  <button
                    key={item}
                    onClick={() => toggleInterest(item)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1 transition ${
                      selected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {selected && <Check size={12} />} {item}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
                    activeTab === tab.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Icon size={15} /> {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'trending' && (
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold bg-white"
            >
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 text-red-600 text-sm font-medium">{error}</div>
      )}

      {activeTab === 'search' && searchMode && (
        <p className="text-xs text-gray-500">
          Search mode: <span className="font-semibold">{searchMode === 'semantic' ? 'AI Semantic Vector Match' : 'Keyword Match'}</span>
        </p>
      )}

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-44 bg-white rounded-2xl animate-pulse border border-gray-100" />
          ))}
        </div>
      ) : activeTab === 'people' ? (
        people.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center text-gray-500 border border-gray-100">
            No people recommendations available right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {people.map((person) => (
              <div
                key={person._id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center">
                      {person.firstname?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="min-w-0">
                      <Link
                        to={`/mainlayout/otherprofile/${person._id}`}
                        className="font-bold text-gray-900 hover:text-indigo-600 truncate block"
                      >
                        {person.firstname} {person.lastname}
                      </Link>
                      <p className="text-xs text-gray-500">@{person.username}</p>
                    </div>
                  </div>
                  <p className="text-xs text-indigo-600 bg-indigo-50 px-2.5 py-1.5 rounded-lg mb-3">
                    {person.reason}
                  </p>
                  {person.interests?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {person.interests.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-[11px]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to={`/mainlayout/otherprofile/${person._id}`}
                  className="w-full py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold text-center hover:bg-indigo-700 transition"
                >
                  View Profile
                </Link>
              </div>
            ))}
          </div>
        )
      ) : posts.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center text-gray-500 border border-gray-100">
          {activeTab === 'search' && !debouncedQuery.trim()
            ? 'Enter a natural-language query above to search posts.'
            : 'No posts found.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {posts.map((post) => (
            <div
              key={post._id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Link
                    to={`/mainlayout/otherprofile/${post.username?._id}`}
                    className="font-semibold text-sm text-gray-900 hover:text-indigo-600"
                  >
                    @{post.username?.username || 'user'}
                  </Link>
                  <span className="text-xs text-gray-400">
                    {new Date(post.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {post.caption && (
                  <p className="text-sm text-gray-700 line-clamp-3 mb-3">{post.caption}</p>
                )}
                {post.mediaurl && post.mediatype === 'image' && (
                  <img
                    src={post.mediaurl}
                    alt="Post"
                    className="w-full max-h-60 object-cover rounded-xl border border-gray-100"
                  />
                )}
              </div>

              <div className="flex items-center gap-4 pt-2 border-t border-gray-50 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Heart size={14} className="text-rose-500" /> {post.likesCount ?? 0}
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle size={14} className="text-indigo-500" /> {post.commentsCount ?? 0}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Explore;
