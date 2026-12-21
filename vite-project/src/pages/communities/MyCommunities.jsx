import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Crown, Shield, Clock, Plus } from 'lucide-react';
import communityService from '../../services/communityService';

const MyCommunities = () => {
  const [data, setData] = useState({ owned: [], managed: [], joined: [], pending: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('joined');
  const [error, setError] = useState('');

  const fetchMyCommunities = async () => {
    try {
      setLoading(true);
      const res = await communityService.getMyCommunities();
      setData({
        owned: res.owned || [],
        managed: res.managed || [],
        joined: res.joined || [],
        pending: res.pending || [],
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your communities');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyCommunities();
  }, []);

  const handleCancelRequest = async (communityId) => {
    try {
      await communityService.cancelRequest(communityId);
      fetchMyCommunities();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel request');
    }
  };

  const handleLeave = async (communityId) => {
    try {
      await communityService.leave(communityId);
      fetchMyCommunities();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to leave community');
    }
  };

  const tabs = [
    { key: 'joined', label: 'Joined', count: data.joined.length, icon: Users },
    { key: 'owned', label: 'Owned', count: data.owned.length, icon: Crown },
    { key: 'managed', label: 'Managed', count: data.managed.length, icon: Shield },
    { key: 'pending', label: 'Pending', count: data.pending.length, icon: Clock },
  ];

  const currentList = data[activeTab] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Communities</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage communities you own, moderate, or have joined.
          </p>
        </div>
        <Link
          to="/mainlayout/communities/create"
          className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition flex items-center gap-2 self-start"
        >
          <Plus size={16} /> Create Community
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition whitespace-nowrap ${
                activeTab === tab.key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-100 hover:bg-gray-50'
              }`}
            >
              <Icon size={16} />
              {tab.label}
              <span
                className={`px-2 py-0.5 rounded-full text-xs ${
                  activeTab === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 text-red-600 text-sm font-medium">{error}</div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-white rounded-2xl animate-pulse border border-gray-100" />
          ))}
        </div>
      ) : currentList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-500">
          No communities in this section yet.
        </div>
      ) : (
        <div className="space-y-3">
          {currentList.map((item) => (
            <div
              key={item._id}
              className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-600 font-bold flex items-center justify-center overflow-hidden">
                  {item.community?.profileImage ? (
                    <img
                      src={item.community.profileImage}
                      alt={item.community.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    item.community?.name?.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <Link
                    to={`/mainlayout/communities/${item.community?.slug}`}
                    className="font-bold text-gray-900 hover:text-indigo-600 transition"
                  >
                    {item.community?.name}
                  </Link>
                  <p className="text-xs text-gray-500">
                    Role: <span className="capitalize font-medium">{item.role}</span> ·{' '}
                    {item.community?.memberCount || 0} members
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={`/mainlayout/communities/${item.community?.slug}`}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition"
                >
                  Open
                </Link>
                {activeTab === 'pending' && (
                  <button
                    onClick={() => handleCancelRequest(item.community._id)}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition"
                  >
                    Cancel Request
                  </button>
                )}
                {activeTab === 'joined' && item.role !== 'owner' && (
                  <button
                    onClick={() => handleLeave(item.community._id)}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
                  >
                    Leave
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyCommunities;
