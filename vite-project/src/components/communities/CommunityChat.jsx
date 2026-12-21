import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Send,
  Image as ImageIcon,
  Pin,
  Reply,
  Trash2,
  Edit3,
  X,
  Check,
  Users,
  Smile,
} from 'lucide-react';
import communityChatService from '../../services/communityChatService';
import { socket } from '../../socket/socket';

const QUICK_EMOJIS = ['❤️', '😂', '👍', '🔥', '😮'];

const CommunityChat = ({ community, currentUserId, canModerate, members = [] }) => {
  const [messages, setMessages] = useState([]);
  const [pinnedMessages, setPinnedMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [replyTo, setReplyTo] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [typingUsers, setTypingUsers] = useState({});
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [showMembers, setShowMembers] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const loadInitial = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [msgRes, pinRes] = await Promise.all([
        communityChatService.getMessages(community._id, { limit: 30 }),
        communityChatService.getPinnedMessages(community._id),
      ]);
      setMessages(msgRes.messages || []);
      setHasMore(Boolean(msgRes.hasMore));
      setPinnedMessages(pinRes.pinnedMessages || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load chat');
    } finally {
      setLoading(false);
    }
  }, [community._id]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    socket.emit('community:chat:join', { communityId: community._id });

    const onNew = (msg) => {
      if (msg.community === community._id || msg.community?._id === community._id) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
    };

    const onUpdated = (msg) => {
      setMessages((prev) => prev.map((m) => (m._id === msg._id ? msg : m)));
    };

    const onDeleted = ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
      setPinnedMessages((prev) => prev.filter((m) => m._id !== messageId));
    };

    const onReaction = ({ messageId, reactions }) => {
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, reactions } : m)));
    };

    const onPinned = (msg) => {
      setMessages((prev) => prev.map((m) => (m._id === msg._id ? msg : m)));
      setPinnedMessages((prev) => {
        if (msg.pinned) {
          return prev.some((p) => p._id === msg._id) ? prev : [msg, ...prev];
        }
        return prev.filter((p) => p._id !== msg._id);
      });
    };

    const onTyping = ({ userId, username, isTyping }) => {
      if (userId === currentUserId) return;
      setTypingUsers((prev) => {
        const next = { ...prev };
        if (isTyping) next[userId] = username || 'Someone';
        else delete next[userId];
        return next;
      });
    };

    const onOnline = ({ userId }) => {
      setOnlineUsers((prev) => new Set(prev).add(userId));
    };

    const onOffline = ({ userId }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    };

    socket.on('community:message:new', onNew);
    socket.on('community:message:updated', onUpdated);
    socket.on('community:message:deleted', onDeleted);
    socket.on('community:message:reaction', onReaction);
    socket.on('community:message:pinned', onPinned);
    socket.on('community:typing', onTyping);
    socket.on('community:member:online', onOnline);
    socket.on('community:member:offline', onOffline);

    return () => {
      socket.emit('community:chat:leave', { communityId: community._id });
      socket.off('community:message:new', onNew);
      socket.off('community:message:updated', onUpdated);
      socket.off('community:message:deleted', onDeleted);
      socket.off('community:message:reaction', onReaction);
      socket.off('community:message:pinned', onPinned);
      socket.off('community:typing', onTyping);
      socket.off('community:member:online', onOnline);
      socket.off('community:member:offline', onOffline);
    };
  }, [community._id, currentUserId]);

  const handleLoadOlder = async () => {
    if (!messages.length) return;
    try {
      const res = await communityChatService.getMessages(community._id, {
        before: messages[0]._id,
        limit: 30,
      });
      setMessages((prev) => [...(res.messages || []), ...prev]);
      setHasMore(Boolean(res.hasMore));
    } catch (err) {
      console.error(err);
    }
  };

  const handleTypingChange = (val) => {
    setText(val);
    socket.emit('community:typing:start', { communityId: community._id, username: 'Member' });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('community:typing:stop', { communityId: community._id });
    }, 1500);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() && attachments.length === 0) return;
    try {
      setSending(true);
      const fd = new FormData();
      fd.append('content', text.trim());
      if (replyTo) fd.append('replyTo', replyTo._id);
      attachments.forEach((f) => fd.append('attachments', f));

      const res = await communityChatService.sendMessage(community._id, fd);
      setMessages((prev) => (prev.some((m) => m._id === res.message._id) ? prev : [...prev, res.message]));
      setText('');
      setAttachments([]);
      setReplyTo(null);
      socket.emit('community:typing:stop', { communityId: community._id });
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleSaveEdit = async (messageId) => {
    if (!editText.trim()) return;
    try {
      await communityChatService.editMessage(community._id, messageId, editText);
      setEditingId(null);
      setEditText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to edit message');
    }
  };

  const handleDelete = async (messageId) => {
    if (!window.confirm('Delete this message?')) return;
    try {
      await communityChatService.deleteMessage(community._id, messageId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete message');
    }
  };

  const handleReact = async (messageId, emoji) => {
    try {
      await communityChatService.toggleReaction(community._id, messageId, emoji);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePin = async (messageId) => {
    try {
      await communityChatService.togglePin(community._id, messageId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to pin message');
    }
  };

  const typingList = Object.values(typingUsers);
  const filteredMembers = members.filter((m) =>
    m.user?.username?.toLowerCase().includes(memberSearch.toLowerCase())
  );

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-[640px]">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/60">
        <div>
          <h3 className="font-bold text-gray-900 text-sm sm:text-base">
            {community.name} Group Chat
          </h3>
          <p className="text-xs text-gray-500">
            {onlineUsers.size > 0 ? `${onlineUsers.size} online` : `${community.memberCount} members`}
          </p>
        </div>
        <button
          onClick={() => setShowMembers(!showMembers)}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
        >
          <Users size={14} /> Members
        </button>
      </div>

      {/* Pinned Messages */}
      {pinnedMessages.length > 0 && (
        <div className="px-4 py-2 bg-amber-50/80 border-b border-amber-100 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 truncate">
            <Pin size={14} className="text-amber-600 flex-shrink-0" />
            <span className="font-semibold text-amber-800">Pinned:</span>
            <span className="text-amber-900 truncate">{pinnedMessages[0].content || 'Image'}</span>
          </div>
        </div>
      )}

      {error && (
        <div className="px-4 py-2 bg-red-50 text-red-600 text-xs font-medium">{error}</div>
      )}

      {/* Main Body */}
      <div className="flex-1 flex min-h-0">
        {/* Messages */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {hasMore && (
              <div className="text-center">
                <button
                  onClick={handleLoadOlder}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Load older messages
                </button>
              </div>
            )}

            {loading ? (
              <div className="text-center text-sm text-gray-400 py-10">Loading chat...</div>
            ) : messages.length === 0 ? (
              <div className="text-center text-sm text-gray-400 py-10">
                No messages yet. Start the conversation!
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = msg.sender?._id === currentUserId;
                const reactionCounts = (msg.reactions || []).reduce((acc, r) => {
                  acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                  return acc;
                }, {});

                return (
                  <div key={msg._id} className="group flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
                      {msg.sender?.username?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-gray-900">
                          @{msg.sender?.username || 'user'}
                        </span>
                        <span className="text-[11px] text-gray-400">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {msg.editedAt && (
                          <span className="text-[10px] text-gray-400 italic">(edited)</span>
                        )}
                      </div>

                      {msg.replyTo && (
                        <div className="mt-1 mb-1 pl-2 border-l-2 border-indigo-300 text-xs text-gray-500 truncate">
                          Replying to @{msg.replyTo.sender?.username}: {msg.replyTo.content || 'Image'}
                        </div>
                      )}

                      {editingId === msg._id ? (
                        <div className="flex gap-2 mt-1">
                          <input
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="flex-1 px-2.5 py-1 text-sm border rounded-lg"
                          />
                          <button
                            onClick={() => handleSaveEdit(msg._id)}
                            className="p-1 text-emerald-600"
                          >
                            <Check size={16} />
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="p-1 text-gray-400"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        msg.content && (
                          <p className="text-sm text-gray-800 whitespace-pre-wrap break-words mt-0.5">
                            {msg.content}
                          </p>
                        )
                      )}

                      {msg.attachments?.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {msg.attachments.map((url, idx) => (
                            <img
                              key={idx}
                              src={url}
                              alt="attachment"
                              className="max-h-48 rounded-xl border border-gray-100 object-cover"
                            />
                          ))}
                        </div>
                      )}

                      {/* Reactions */}
                      {Object.keys(reactionCounts).length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {Object.entries(reactionCounts).map(([emoji, count]) => (
                            <button
                              key={emoji}
                              onClick={() => handleReact(msg._id, emoji)}
                              className="px-2 py-0.5 rounded-full bg-gray-100 hover:bg-indigo-50 text-xs flex items-center gap-1"
                            >
                              <span>{emoji}</span>
                              <span className="text-gray-600 font-medium">{count}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Hover Actions */}
                      <div className="flex items-center gap-2 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {QUICK_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() => handleReact(msg._id, emoji)}
                            className="text-xs hover:scale-125 transition"
                          >
                            {emoji}
                          </button>
                        ))}
                        <button
                          onClick={() => setReplyTo(msg)}
                          className="text-gray-400 hover:text-indigo-600 p-0.5"
                          title="Reply"
                        >
                          <Reply size={14} />
                        </button>
                        {isMine && (
                          <button
                            onClick={() => {
                              setEditingId(msg._id);
                              setEditText(msg.content || '');
                            }}
                            className="text-gray-400 hover:text-indigo-600 p-0.5"
                            title="Edit"
                          >
                            <Edit3 size={14} />
                          </button>
                        )}
                        {canModerate && (
                          <button
                            onClick={() => handlePin(msg._id)}
                            className={`p-0.5 ${
                              msg.pinned ? 'text-amber-600' : 'text-gray-400 hover:text-amber-600'
                            }`}
                            title={msg.pinned ? 'Unpin' : 'Pin'}
                          >
                            <Pin size={14} />
                          </button>
                        )}
                        {(isMine || canModerate) && (
                          <button
                            onClick={() => handleDelete(msg._id)}
                            className="text-gray-400 hover:text-red-600 p-0.5"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Typing Indicator */}
          {typingList.length > 0 && (
            <div className="px-4 py-1 text-xs text-gray-400 italic">
              {typingList.join(', ')} {typingList.length === 1 ? 'is' : 'are'} typing...
            </div>
          )}

          {/* Reply Banner */}
          {replyTo && (
            <div className="px-4 py-2 bg-indigo-50 border-t border-indigo-100 flex items-center justify-between text-xs">
              <span className="text-indigo-700 truncate">
                Replying to @{replyTo.sender?.username}: {replyTo.content || 'Image'}
              </span>
              <button onClick={() => setReplyTo(null)} className="text-indigo-500">
                <X size={14} />
              </button>
            </div>
          )}

          {/* Composer */}
          <form onSubmit={handleSend} className="p-3 border-t border-gray-100 flex items-center gap-2">
            <label className="p-2 text-gray-500 hover:text-indigo-600 cursor-pointer rounded-xl hover:bg-gray-50">
              <ImageIcon size={18} />
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => setAttachments(Array.from(e.target.files || []))}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => handleTypingChange(e.target.value)}
              placeholder={
                attachments.length > 0
                  ? `${attachments.length} image(s) attached — add a caption...`
                  : 'Type a message... (use @username to mention)'
              }
              className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send size={15} />
            </button>
          </form>
        </div>

        {/* Members Side Panel */}
        {showMembers && (
          <div className="w-60 border-l border-gray-100 bg-gray-50/50 p-3 flex flex-col">
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Search members..."
              className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs bg-white mb-3"
            />
            <div className="flex-1 overflow-y-auto space-y-2">
              {filteredMembers.map((m) => {
                const isOnline = onlineUsers.has(m.user?._id);
                return (
                  <button
                    key={m._id}
                    type="button"
                    onClick={() => setText((prev) => `${prev}@${m.user?.username} `)}
                    className="w-full flex items-center justify-between p-1.5 rounded-lg hover:bg-white text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full flex-shrink-0 ${
                          isOnline ? 'bg-emerald-500' : 'bg-gray-300'
                        }`}
                      />
                      <span className="text-xs font-medium text-gray-800 truncate">
                        @{m.user?.username}
                      </span>
                    </div>
                    <span className="text-[10px] text-gray-400 capitalize">{m.role}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CommunityChat;
