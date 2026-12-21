import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Users,
  Lock,
  Globe,
  Shield,
  Settings as SettingsIcon,
  Image as ImageIcon,
  Send,
  Check,
  X,
  Trash2,
} from 'lucide-react';
import communityService, { COMMUNITY_CATEGORIES } from '../../services/communityService';
import { socket } from '../../socket/socket';
import CommunityPost from '../../components/communities/CommunityPost';
import CommunityChat from '../../components/communities/CommunityChat';
import {
  isAcceptedMember,
  isPendingMember,
  isAdminOrOwner,
  isModeratorOrAbove,
  isOwner,
} from '../../utils/communityPermissions';

const CommunityDetails = () => {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [community, setCommunity] = useState(null);
  const [myMembership, setMyMembership] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [activeTab, setActiveTab] = useState('posts');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Posts state
  const [posts, setPosts] = useState([]);
  const [postSort, setPostSort] = useState('latest');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostImages, setNewPostImages] = useState([]);
  const [posting, setPosting] = useState(false);

  // Members & Requests state
  const [members, setMembers] = useState([]);
  const [requests, setRequests] = useState([]);

  // Settings state
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategory, setEditCategory] = useState('Other');
  const [editPrivacy, setEditPrivacy] = useState('public');
  const [savingSettings, setSavingSettings] = useState(false);

  const currentUserId = (() => {
    try {
      const u = JSON.parse(localStorage.getItem('user') || '{}');
      return u._id || u.id || null;
    } catch {
      return null;
    }
  })();

  const fetchDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await communityService.getDetails(slug);
      setCommunity(res.community);
      setMyMembership(res.myMembership);
      setPendingCount(res.pendingRequestsCount || 0);
      setEditName(res.community.name);
      setEditDesc(res.community.description);
      setEditCategory(res.community.category);
      setEditPrivacy(res.community.privacy);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load community');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  const fetchPosts = useCallback(async () => {
    if (!community?._id) return;
    if (community.privacy === 'private' && !isAcceptedMember(myMembership)) return;
    try {
      const res = await communityService.getPosts(community._id, { sort: postSort });
      setPosts(res.posts || []);
    } catch (err) {
      console.error(err);
    }
  }, [community?._id, community?.privacy, myMembership, postSort]);

  const fetchMembers = useCallback(async () => {
    if (!community?._id) return;
    if (community.privacy === 'private' && !isAcceptedMember(myMembership)) return;
    try {
      const res = await communityService.getMembers(community._id);
      setMembers(res.members || []);
    } catch (err) {
      console.error(err);
    }
  }, [community?._id, community?.privacy, myMembership]);

  const fetchRequests = useCallback(async () => {
    if (!community?._id || !isAdminOrOwner(myMembership)) return;
    try {
      const res = await communityService.getRequests(community._id);
      setRequests(res.requests || []);
      setPendingCount(res.requests?.length || 0);
    } catch (err) {
      console.error(err);
    }
  }, [community?._id, myMembership]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  useEffect(() => {
    if (activeTab === 'posts') fetchPosts();
    if (activeTab === 'members') fetchMembers();
    if (activeTab === 'requests') fetchRequests();
  }, [activeTab, fetchPosts, fetchMembers, fetchRequests]);

  useEffect(() => {
    if (!community?._id) return;
    socket.emit('community:join-room', { communityId: community._id, userId: currentUserId });

    const onNewPost = (payload) => {
      if (payload.communityId === community._id) {
        setPosts((prev) => [payload.post, ...prev]);
      }
    };

    socket.on('community:new-post', onNewPost);
    return () => {
      socket.emit('community:leave-room', { communityId: community._id });
      socket.off('community:new-post', onNewPost);
    };
  }, [community?._id, currentUserId]);

  const handleJoin = async () => {
    try {
      await communityService.requestJoin(community._id);
      setMyMembership({ status: 'pending', role: 'member' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send request');
    }
  };

  const handleCancelRequest = async () => {
    try {
      await communityService.cancelRequest(community._id);
      setMyMembership(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel request');
    }
  };

  const handleLeave = async () => {
    try {
      await communityService.leave(community._id);
      setMyMembership(null);
      fetchDetails();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to leave');
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newPostContent.trim() && newPostImages.length === 0) return;
    try {
      setPosting(true);
      const fd = new FormData();
      fd.append('content', newPostContent.trim());
      newPostImages.forEach((f) => fd.append('images', f));
      const res = await communityService.createPost(community._id, fd);
      setPosts((prev) => {
        if (prev.some((p) => p._id === res.post._id)) return prev;
        return [res.post, ...prev];
      });
      setNewPostContent('');
      setNewPostImages([]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish post');
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (postId) => {
    try {
      const res = await communityService.toggleLike(community._id, postId);
      setPosts((prev) =>
        prev.map((p) =>
          p._id === postId
            ? {
                ...p,
                likesCount: res.likesCount,
                likes: res.liked
                  ? [...(p.likes || []), currentUserId]
                  : (p.likes || []).filter((id) => id !== currentUserId && id?._id !== currentUserId),
              }
            : p
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleComment = async (postId, text) => {
    try {
      const res = await communityService.addComment(community._id, postId, text);
      setPosts((prev) =>
        prev.map((p) =>
          p._id === postId
            ? { ...p, comments: res.comments, commentsCount: res.commentsCount }
            : p
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await communityService.deletePost(community._id, postId);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete post');
    }
  };

  const handleEditPost = async (postId, content) => {
    try {
      const res = await communityService.updatePost(community._id, postId, content);
      setPosts((prev) => prev.map((p) => (p._id === postId ? res.post : p)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update post');
    }
  };

  const handleRequestAction = async (userId, action) => {
    try {
      await communityService.handleRequest(community._id, userId, action);
      fetchRequests();
      fetchDetails();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process request');
    }
  };

  const handleRoleChange = async (userId, role) => {
    try {
      await communityService.updateRole(community._id, userId, role);
      fetchMembers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleRemoveMember = async (userId) => {
    try {
      await communityService.removeMember(community._id, userId);
      fetchMembers();
      fetchDetails();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setSavingSettings(true);
      const fd = new FormData();
      fd.append('name', editName);
      fd.append('description', editDesc);
      fd.append('category', editCategory);
      fd.append('privacy', editPrivacy);
      await communityService.update(community._id, fd);
      fetchDetails();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteCommunity = async () => {
    if (!window.confirm('Are you sure you want to delete this community? This cannot be undone.')) {
      return;
    }
    try {
      await communityService.deleteCommunity(community._id);
      navigate('/mainlayout/communities');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete community');
    }
  };

  if (loading) {
    return <div className="h-64 bg-white rounded-2xl animate-pulse border border-gray-100" />;
  }

  if (!community) {
    return (
      <div className="bg-white rounded-2xl p-10 text-center text-gray-500">
        {error || 'Community not found.'}
      </div>
    );
  }

  const canViewPrivate = community.privacy === 'public' || isAcceptedMember(myMembership);

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 text-red-600 text-sm font-medium">{error}</div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="h-44 bg-gradient-to-r from-indigo-600 to-purple-600 relative">
          {community.coverImage && (
            <img src={community.coverImage} alt={community.name} className="w-full h-full object-cover" />
          )}
        </div>

        <div className="p-6 pt-0">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 mb-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-4 border-white bg-indigo-100 text-indigo-600 font-bold text-2xl sm:text-3xl flex items-center justify-center overflow-hidden shadow-md flex-shrink-0">
                {community.profileImage ? (
                  <img src={community.profileImage} alt={community.name} className="w-full h-full object-cover" />
                ) : (
                  community.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="pb-1 min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 truncate">{community.name}</h1>
                <p className="text-xs text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                  <span>c/{community.slug}</span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    {community.privacy === 'private' ? <Lock size={12} /> : <Globe size={12} />}
                    {community.privacy === 'private' ? 'Private' : 'Public'}
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Users size={12} /> {community.memberCount} members
                  </span>
                </p>
              </div>
            </div>

            <div>
              {isAcceptedMember(myMembership) ? (
                !isOwner(myMembership) && (
                  <button
                    onClick={handleLeave}
                    className="px-4 py-2 rounded-xl text-sm font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
                  >
                    Leave Community
                  </button>
                )
              ) : isPendingMember(myMembership) ? (
                <button
                  onClick={handleCancelRequest}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-amber-50 text-amber-700 hover:bg-amber-100 transition"
                >
                  Cancel Request
                </button>
              ) : (
                <button
                  onClick={handleJoin}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition"
                >
                  Request to Join
                </button>
              )}
            </div>
          </div>

          <p className="text-sm text-gray-600 mb-4">{community.description}</p>

          {/* Tabs */}
          <div className="flex gap-2 border-t border-gray-100 pt-3 overflow-x-auto">
            {['posts', 'about', 'members', 'rules'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition ${
                  activeTab === tab ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {tab}
              </button>
            ))}

            {isAcceptedMember(myMembership) && community.chatEnabled !== false && (
              <button
                onClick={() => {
                  setActiveTab('chat');
                  fetchMembers();
                }}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  activeTab === 'chat' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                Chat
              </button>
            )}

            {isAdminOrOwner(myMembership) && (
              <>
                <button
                  onClick={() => setActiveTab('requests')}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
                    activeTab === 'requests' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Shield size={15} /> Requests
                  {pendingCount > 0 && (
                    <span className="px-1.5 py-0.5 text-xs rounded-full bg-rose-500 text-white">
                      {pendingCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab('settings')}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
                    activeTab === 'settings' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <SettingsIcon size={15} /> Settings
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {!canViewPrivate && activeTab !== 'about' ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <Lock size={36} className="mx-auto text-gray-400 mb-3" />
          <h3 className="text-lg font-bold text-gray-800">This is a Private Community</h3>
          <p className="text-sm text-gray-500 mt-1">
            Request to join and get approved by an admin to view posts and members.
          </p>
        </div>
      ) : (
        <>
          {activeTab === 'posts' && (
            <div className="space-y-5">
              {isAcceptedMember(myMembership) && (
                <form
                  onSubmit={handleCreatePost}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3"
                >
                  <textarea
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    rows={3}
                    placeholder={`Share something with ${community.name}...`}
                    className="w-full rounded-xl border border-gray-200 p-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs font-semibold text-gray-600 cursor-pointer hover:text-indigo-600">
                      <ImageIcon size={18} />
                      <span>
                        {newPostImages.length > 0
                          ? `${newPostImages.length} image(s) selected`
                          : 'Add Images'}
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(e) => setNewPostImages(Array.from(e.target.files || []))}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={posting}
                      className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Send size={15} /> {posting ? 'Posting...' : 'Post'}
                    </button>
                  </div>
                </form>
              )}

              <div className="flex justify-end">
                <select
                  value={postSort}
                  onChange={(e) => setPostSort(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-gray-200 text-sm bg-white"
                >
                  <option value="latest">Latest Posts</option>
                  <option value="popular">Popular Posts</option>
                </select>
              </div>

              {posts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-500">
                  No posts yet. Be the first to post!
                </div>
              ) : (
                posts.map((post) => (
                  <CommunityPost
                    key={post._id}
                    post={post}
                    currentUserId={currentUserId}
                    canModerate={isModeratorOrAbove(myMembership)}
                    canInteract={isAcceptedMember(myMembership)}
                    onLike={handleLike}
                    onComment={handleComment}
                    onDelete={handleDeletePost}
                    onEdit={handleEditPost}
                  />
                ))
              )}
            </div>
          )}

          {activeTab === 'chat' && isAcceptedMember(myMembership) && (
            <CommunityChat
              community={community}
              currentUserId={currentUserId}
              canModerate={isModeratorOrAbove(myMembership)}
              members={members}
            />
          )}

          {activeTab === 'about' && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
              <h2 className="text-lg font-bold text-gray-900">About {community.name}</h2>
              <p className="text-sm text-gray-600">{community.description}</p>
              <div className="text-xs text-gray-500 pt-2 space-y-1">
                <p>Category: {community.category}</p>
                <p>Created: {new Date(community.createdAt).toLocaleDateString()}</p>
                <p>Owner: @{community.owner?.username}</p>
              </div>
            </div>
          )}

          {activeTab === 'rules' && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
              <h2 className="text-lg font-bold text-gray-900">Community Rules</h2>
              {community.rules?.length === 0 ? (
                <p className="text-sm text-gray-500">No rules have been added yet.</p>
              ) : (
                community.rules?.map((r, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-gray-50">
                    <p className="font-semibold text-sm text-gray-900">
                      {i + 1}. {r.title}
                    </p>
                    {r.description && <p className="text-xs text-gray-600 mt-1">{r.description}</p>}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'members' && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
              <h2 className="text-lg font-bold text-gray-900">Members ({members.length})</h2>
              {members.map((m) => (
                <div
                  key={m._id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-gray-100"
                >
                  <div>
                    <p className="font-semibold text-sm text-gray-900">
                      {m.user?.firstname} {m.user?.lastname}
                    </p>
                    <p className="text-xs text-gray-500">
                      @{m.user?.username} · <span className="capitalize">{m.role}</span>
                    </p>
                  </div>

                  {isAdminOrOwner(myMembership) && m.role !== 'owner' && (
                    <div className="flex items-center gap-2">
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleChange(m.user._id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg border border-gray-200 text-xs bg-white"
                      >
                        <option value="member">Member</option>
                        <option value="moderator">Moderator</option>
                        {isOwner(myMembership) && <option value="admin">Admin</option>}
                      </select>
                      <button
                        onClick={() => handleRemoveMember(m.user._id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                        title="Remove member"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'requests' && isAdminOrOwner(myMembership) && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
              <h2 className="text-lg font-bold text-gray-900">Pending Join Requests</h2>
              {requests.length === 0 ? (
                <p className="text-sm text-gray-500">No pending requests.</p>
              ) : (
                requests.map((r) => (
                  <div
                    key={r._id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-gray-100"
                  >
                    <div>
                      <p className="font-semibold text-sm text-gray-900">
                        {r.user?.firstname} {r.user?.lastname}
                      </p>
                      <p className="text-xs text-gray-500">@{r.user?.username}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRequestAction(r.user._id, 'accept')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <Check size={14} /> Accept
                      </button>
                      <button
                        onClick={() => handleRequestAction(r.user._id, 'reject')}
                        className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold flex items-center gap-1"
                      >
                        <X size={14} /> Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'settings' && isAdminOrOwner(myMembership) && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
              <form onSubmit={handleSaveSettings} className="space-y-4">
                <h2 className="text-lg font-bold text-gray-900">Community Settings</h2>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    rows={3}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm bg-white"
                    >
                      {COMMUNITY_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Privacy</label>
                    <select
                      value={editPrivacy}
                      onChange={(e) => setEditPrivacy(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm bg-white"
                    >
                      <option value="public">Public</option>
                      <option value="private">Private</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                >
                  {savingSettings ? 'Saving...' : 'Save Changes'}
                </button>
              </form>

              {isOwner(myMembership) && (
                <div className="pt-6 border-t border-gray-100">
                  <h3 className="text-sm font-bold text-red-600 mb-2">Danger Zone</h3>
                  <button
                    onClick={handleDeleteCommunity}
                    className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
                  >
                    Delete Community
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CommunityDetails;
