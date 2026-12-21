import React from 'react';
import { Link } from 'react-router-dom';
import { Users, Lock, Globe, Clock, CheckCircle2 } from 'lucide-react';

const CommunityCard = ({ community, onJoin, onCancel, actionLoading }) => {
  const membership = community.myMembership;
  const status = membership?.status;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col">
      {/* Cover */}
      <div className="h-28 bg-gradient-to-r from-indigo-500 to-purple-500 relative">
        {community.coverImage && (
          <img
            src={community.coverImage}
            alt={community.name}
            className="w-full h-full object-cover"
          />
        )}
        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-medium bg-white/90 text-gray-700 flex items-center gap-1 shadow-sm">
          {community.privacy === 'private' ? <Lock size={12} /> : <Globe size={12} />}
          {community.privacy === 'private' ? 'Private' : 'Public'}
        </span>
      </div>

      {/* Body */}
      <div className="p-4 pt-0 flex-1 flex flex-col">
        <div className="-mt-8 mb-3 flex items-end justify-between">
          <div className="w-16 h-16 rounded-2xl border-4 border-white bg-indigo-100 overflow-hidden shadow-sm flex items-center justify-center text-indigo-600 font-bold text-xl">
            {community.profileImage ? (
              <img
                src={community.profileImage}
                alt={community.name}
                className="w-full h-full object-cover"
              />
            ) : (
              community.name?.charAt(0).toUpperCase()
            )}
          </div>
          <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600">
            {community.category}
          </span>
        </div>

        <Link
          to={`/mainlayout/communities/${community.slug}`}
          className="text-lg font-bold text-gray-900 hover:text-indigo-600 transition line-clamp-1"
        >
          {community.name}
        </Link>
        <p className="text-xs text-gray-400 mb-2">c/{community.slug}</p>
        <p className="text-sm text-gray-600 line-clamp-2 mb-4 flex-1">
          {community.description}
        </p>

        <div className="flex items-center justify-between pt-3 border-t border-gray-50">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
            <Users size={14} className="text-indigo-500" />
            <span>{community.memberCount || 0} members</span>
          </div>

          {status === 'accepted' ? (
            <Link
              to={`/mainlayout/communities/${community.slug}`}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 flex items-center gap-1"
            >
              <CheckCircle2 size={14} /> Joined
            </Link>
          ) : status === 'pending' ? (
            <button
              onClick={() => onCancel && onCancel(community._id)}
              disabled={actionLoading === community._id}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-700 hover:bg-amber-100 flex items-center gap-1 transition"
            >
              <Clock size={14} /> Pending
            </button>
          ) : status === 'banned' ? (
            <span className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-50 text-red-600">
              Banned
            </span>
          ) : (
            <button
              onClick={() => onJoin && onJoin(community._id)}
              disabled={actionLoading === community._id}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition disabled:opacity-50"
            >
              {actionLoading === community._id ? 'Sending...' : 'Request Join'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommunityCard;
