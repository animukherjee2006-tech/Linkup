import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? "border-b border-slate-200/70 bg-white/75 shadow-sm backdrop-blur-xl"
          : "bg-gradient-to-b from-white/80 via-white/40 to-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
        {/* Brand */}
        <Link to="/" className="group flex items-center gap-2.5 focus:outline-none">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-lg font-bold text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
            L
          </div>
          <span className="text-xl font-black tracking-tight text-slate-950 sm:text-2xl">
            Linkup
          </span>
        </Link>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="rounded-lg border border-slate-200/80 bg-white/60 px-4 py-1.5 text-sm font-semibold text-slate-800 backdrop-blur-md transition hover:bg-white"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm shadow-blue-200 transition hover:bg-blue-700 active:scale-95"
          >
            Join Now
          </Link>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
