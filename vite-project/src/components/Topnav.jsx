import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, PlusSquare, MessageCircle, Sparkles } from "lucide-react";

const TopNav = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/mainlayout/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/mainlayout/search");
    }
  };

  return (
    <div className="h-full w-full flex items-center justify-between gap-3 px-4 md:px-6">
      {/* Mobile Brand */}
      <button
        type="button"
        onClick={() => navigate("/mainlayout/home")}
        className="flex items-center gap-2 md:hidden"
      >
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600 text-white flex items-center justify-center shadow-sm">
          <span className="text-base font-extrabold italic">L</span>
        </div>
        <span className="text-lg font-bold tracking-tight text-zinc-900">LinkUp</span>
      </button>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="hidden sm:flex relative flex-1 max-w-md">
        <Search
          size={17}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search people, posts, tags..."
          className="w-full pl-10 pr-4 py-2 text-sm bg-zinc-100/90 border border-transparent focus:border-zinc-300 focus:bg-white rounded-xl outline-none transition"
        />
      </form>

      {/* Quick Actions */}
      <div className="flex items-center gap-2 ml-auto">
        <button
          type="button"
          onClick={() => navigate("/mainlayout/search")}
          aria-label="Search"
          className="sm:hidden p-2 rounded-xl text-zinc-700 hover:bg-zinc-100 transition"
        >
          <Search size={21} />
        </button>

        <button
          type="button"
          onClick={() => navigate("/mainlayout/ai-assistant")}
          aria-label="Linkup AI"
          className="p-2 rounded-xl text-zinc-700 hover:bg-zinc-100 transition md:hidden"
        >
          <Sparkles size={21} />
        </button>

        <button
          type="button"
          onClick={() => navigate("/mainlayout/chat")}
          aria-label="Messages"
          className="p-2 rounded-xl text-zinc-700 hover:bg-zinc-100 transition md:hidden"
        >
          <MessageCircle size={21} />
        </button>

        <button
          type="button"
          onClick={() => navigate("/mainlayout/create-post")}
          className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 active:scale-95 transition"
        >
          <PlusSquare size={17} />
          <span>Create</span>
        </button>
      </div>
    </div>
  );
};

export default TopNav;
