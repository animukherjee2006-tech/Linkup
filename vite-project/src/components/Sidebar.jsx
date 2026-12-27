import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  Search,
  Compass,
  Film,
  MessageCircle,
  Bookmark,
  Sparkles,
  Users,
  PlusSquare,
  User,
  Settings,
} from "lucide-react";

const menuItems = [
  { name: "Home", path: "/mainlayout/home", icon: Home },
  { name: "Search", path: "/mainlayout/search", icon: Search },
  { name: "Explore", path: "/mainlayout/explore", icon: Compass },
  { name: "Reels", path: "/mainlayout/reels", icon: Film },
  { name: "Messages", path: "/mainlayout/chat", icon: MessageCircle },
  { name: "Saved", path: "/mainlayout/saved", icon: Bookmark },
  { name: "Communities", path: "/mainlayout/communities", icon: Users },
  { name: "Linkup AI", path: "/mainlayout/ai-assistant", icon: Sparkles },
  { name: "Create", path: "/mainlayout/create-post", icon: PlusSquare },
  { name: "Profile", path: "/mainlayout/profile", icon: User },
  { name: "Settings", path: "/mainlayout/settings", icon: Settings },
];

const Sidebar = ({ onLinkClick }) => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="flex flex-col w-full h-full bg-white border-r border-zinc-200/80 px-3 py-6 select-none">
      {/* Instagram-style LinkUp Wordmark */}
      <button
        type="button"
        onClick={() => {
          navigate("/mainlayout/home");
          if (onLinkClick) onLinkClick();
        }}
        className="flex items-center gap-3 px-3 mb-7 text-left group"
      >
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
          <span className="text-xl font-extrabold italic tracking-tight">L</span>
        </div>
        <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-zinc-900 to-zinc-700 bg-clip-text text-transparent">
          LinkUp
        </span>
      </button>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            location.pathname === item.path ||
            (item.path === "/mainlayout/home" && location.pathname === "/mainlayout") ||
            (item.path !== "/mainlayout/home" && location.pathname.startsWith(item.path));

          return (
            <Link
              key={item.name}
              to={item.path}
              onClick={() => {
                if (onLinkClick) onLinkClick();
              }}
              className={`flex items-center gap-4 px-3.5 py-3 rounded-xl transition-all duration-150 group ${
                isActive
                  ? "bg-zinc-100 text-zinc-950 font-semibold"
                  : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 font-normal"
              }`}
            >
              <Icon
                size={23}
                strokeWidth={isActive ? 2.4 : 1.8}
                className="transition-transform duration-150 group-hover:scale-110 flex-shrink-0"
              />
              <span className="text-[15px] tracking-[-0.01em]">{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default Sidebar;
