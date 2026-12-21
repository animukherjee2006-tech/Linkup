import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Send, Copy, Check, RefreshCw, Trash2, Sparkles, ArrowRight } from 'lucide-react';
import aiAssistantService from '../services/aiAssistantService';

const QUICK_ACTIONS = [
  { label: 'Create a post', prompt: 'Help me write an engaging Linkup post about my latest project.' },
  { label: 'Generate a caption', prompt: 'Generate 3 creative captions for a developer workspace photo.' },
  { label: 'Suggest hashtags', prompt: 'Suggest relevant hashtags for a post about building a MERN stack app.' },
  { label: 'Improve my writing', prompt: 'Improve my draft: "Just finished my new app using React and Node, check it out!"' },
  { label: 'Generate post ideas', prompt: 'Give me 5 post ideas about AI and web development for Linkup.' },
  { label: 'Improve my bio', prompt: 'Help me write a clean, engaging Linkup profile bio as a full-stack developer.' },
];

const LinkupAI = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg = { role: 'user', content: trimmed };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setError('');

    try {
      setLoading(true);
      const res = await aiAssistantService.chat(trimmed, messages);
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to get response from Linkup AI');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      sendMessage(lastUser.content);
    }
  };

  const handleInsertIntoPost = (text) => {
    navigate('/mainlayout/create-post', { state: { aiDraft: text } });
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-[calc(100vh-140px)] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-indigo-50/40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
            <Bot size={22} />
          </div>
          <div>
            <h1 className="font-bold text-gray-900 text-base sm:text-lg flex items-center gap-1.5">
              Linkup AI <Sparkles size={15} className="text-indigo-600" />
            </h1>
            <p className="text-xs text-gray-500">
              Your Linkup social media co-pilot for posts, captions, hashtags & more
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-600 hover:text-red-600 hover:bg-red-50 flex items-center gap-1 transition"
          >
            <Trash2 size={14} /> Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="max-w-2xl mx-auto py-8 text-center space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
              <Bot size={28} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">How can I help with your Linkup content?</h2>
              <p className="text-sm text-gray-500 mt-1">
                Ask me to draft posts, generate captions, suggest hashtags, improve your writing, or explain Linkup features.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.label}
                  onClick={() => sendMessage(action.prompt)}
                  className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/70 hover:bg-indigo-50 hover:border-indigo-200 transition text-sm font-medium text-gray-700"
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-50 text-gray-800 border border-gray-100'
                }`}
              >
                <p>{msg.content}</p>
                {msg.role === 'assistant' && (
                  <div className="flex flex-wrap items-center gap-2 mt-3 pt-2 border-t border-gray-200/70 text-xs">
                    <button
                      onClick={() => handleCopy(msg.content, idx)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-gray-600 hover:text-indigo-600 flex items-center gap-1"
                    >
                      {copiedIdx === idx ? <Check size={12} /> : <Copy size={12} />}
                      {copiedIdx === idx ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      onClick={() => handleInsertIntoPost(msg.content)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 flex items-center gap-1"
                    >
                      Use in Post <ArrowRight size={12} />
                    </button>
                    {idx === messages.length - 1 && (
                      <button
                        onClick={handleRegenerate}
                        className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-gray-600 hover:text-indigo-600 flex items-center gap-1"
                      >
                        <RefreshCw size={12} /> Regenerate
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 text-sm text-gray-500 animate-pulse">
              Linkup AI is thinking...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="px-5 py-2 bg-red-50 text-red-600 text-xs font-medium">{error}</div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-4 border-t border-gray-100 flex items-center gap-2 bg-white"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Linkup AI to draft a post, caption, hashtags..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 flex items-center gap-1.5 disabled:opacity-50"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

export default LinkupAI;
