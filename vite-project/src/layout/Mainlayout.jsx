import React, { useState } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { Menu, X, Home, Compass, Film, PlusSquare, User } from "lucide-react";
import Sidebar from "../components/Sidebar";
import Topnav from "../components/Topnav";

const mobileBottomNav = [
  { name: "Home", path: "/mainlayout/home", icon: Home },
  { name: "Explore", path: "/mainlayout/explore", icon: Compass },
  { name: "Reels", path: "/mainlayout/reels", icon: Film },
  { name: "Create", path: "/mainlayout/create-post", icon: PlusSquare },
  { name: "Profile", path: "/mainlayout/profile", icon: User },
];

const Mainlayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const isReels = location.pathname.includes("/reels");

  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-50 text-zinc-900">
      {isSidebarOpen && (
        <div
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Desktop & Drawer Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-[250px]
          bg-white transform transition-transform duration-300 ease-out
          ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}
          md:relative md:translate-x-0 md:flex md:flex-shrink-0
        `}
      >
        <div className="relative w-full h-full">
          <button
            type="button"
            onClick={closeSidebar}
            aria-label="Close menu"
            className="absolute right-3 top-4 z-10 w-8 h-8 rounded-lg bg-zinc-100 text-zinc-600 flex items-center justify-center hover:bg-zinc-200 md:hidden"
          >
            <X size={18} />
          </button>
          <Sidebar onLinkClick={closeSidebar} />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0 h-screen">
        <header className="h-[60px] flex-shrink-0 bg-white/95 backdrop-blur-md border-b border-zinc-200/80 sticky top-0 z-30">
          <div className="h-full flex items-center">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open menu"
              className="ml-3 w-9 h-9 rounded-xl text-zinc-700 flex items-center justify-center hover:bg-zinc-100 transition md:hidden"
            >
              <Menu size={21} />
            </button>
            <div className="flex-1 min-w-0 h-full">
              <Topnav />
            </div>
          </div>
        </header>

        <main className={`flex-1 overflow-y-auto scroll-smooth ${isReels ? "bg-black" : ""}`}>
          <div
            className={
              isReels
                ? "h-full w-full"
                : "min-h-full px-3 py-4 pb-24 sm:px-5 sm:py-6 md:pb-8 lg:px-8"
            }
          >
            <div className={isReels ? "h-full w-full" : "max-w-5xl mx-auto"}>
              <Outlet />
            </div>
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-zinc-200/80 flex items-center justify-around h-14 px-2">
          {mobileBottomNav.map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname === item.path ||
              (item.path === "/mainlayout/home" && location.pathname === "/mainlayout");
            return (
              <Link
                key={item.name}
                to={item.path}
                aria-label={item.name}
                className={`flex flex-col items-center justify-center w-12 h-11 rounded-xl transition ${
                  isActive ? "text-zinc-950" : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                <Icon size={23} strokeWidth={isActive ? 2.5 : 1.8} />
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default Mainlayout;
