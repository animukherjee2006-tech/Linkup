
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import aiAssistantService from '../services/aiAssistantService';

const CreatePost = () => {
  const location = useLocation();
  const [caption, setCaption] = useState(location.state?.aiDraft || '');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const navigate = useNavigate();

  const handleAiAction = async (action) => {
    if (!caption.trim() || aiLoading) return;
    try {
      setAiLoading(true);
      let res;
      if (action === 'improve') {
        res = await aiAssistantService.improveContent(caption);
      } else if (action === 'caption') {
        res = await aiAssistantService.generateCaption(caption);
      } else if (action === 'hashtags') {
        res = await aiAssistantService.generateHashtags(caption);
        setCaption((prev) => `${prev.trim()}\n\n${res.reply}`);
        return;
      }
      if (res?.reply) setCaption(res.reply);
    } catch (err) {
      alert(err.response?.data?.message || 'Linkup AI request failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file && !caption.trim()) {
      alert('Please add at least a caption or an image.');
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append('caption', caption);

    if (file) {
      formData.append('file', file);
    }

    try {
      const token = localStorage.getItem('token');

      const response = await axios.post(
        'https://linkup-144b.onrender.com/api/posts/makepost',
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          withCredentials: true,
        }
      );

      if (response.status === 201 || response.status === 200) {
        alert('Success: Post Created!');
        navigate('/mainlayout/home');
      }
    } catch (err) {
      console.error('Upload failed', err);
      alert(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 bg-white rounded-2xl shadow-sm border border-gray-100 max-w-lg mx-auto mt-10">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">
        Create New Post
      </h2>

      <div className="mb-4 p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-indigo-700 mr-1">🤖 Linkup AI:</span>
        <button
          type="button"
          disabled={aiLoading || !caption.trim()}
          onClick={() => handleAiAction('improve')}
          className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
        >
          Improve Draft
        </button>
        <button
          type="button"
          disabled={aiLoading || !caption.trim()}
          onClick={() => handleAiAction('caption')}
          className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
        >
          Generate Caption
        </button>
        <button
          type="button"
          disabled={aiLoading || !caption.trim()}
          onClick={() => handleAiAction('hashtags')}
          className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
        >
          Suggest Hashtags
        </button>
        {aiLoading && <span className="text-xs text-indigo-500 animate-pulse">Thinking...</span>}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <textarea
          placeholder="What's on your mind?"
          className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-indigo-500 outline-none"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />

        <input
          type="file"
          accept="image/*,video/*"
          onChange={(e) => setFile(e.target.files[0])}
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors disabled:bg-gray-400"
        >
          {loading ? 'Posting to Linkup...' : 'Share Post'}
        </button>
      </form>
    </div>
  );
};

export default CreatePost;
