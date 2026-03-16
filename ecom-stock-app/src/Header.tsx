import React, { useState, useRef, useEffect } from "react";

interface HeaderProps {
  page: React.ReactNode;
  setSidebarOpen: (open: boolean) => void;
  onLogout: () => void;
}

function classNames(...xs: Array<string | false | undefined | null>) {
  return xs.filter(Boolean).join(" ");
}

function Icon({ name, className }: { name: "menu" | "search" | "bell" | "chev" | "plus" | "dots" | "x" | "logout" | "user"; className?: string }) {
  const common = { className: classNames("h-5 w-5", className), fill: "none", viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: 2 };
  switch (name) {
    case "menu":
      return (
        <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
      );
    case "search":
      return (
        <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.3-4.3m1.8-5.2a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
      );
    case "bell":
      return (
        <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0a3 3 0 11-6 0"/></svg>
      );
    case "chev":
      return (
        <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
      );
    case "plus":
      return (
        <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14"/></svg>
      );
    case "dots":
      return (
        <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6h.01M12 12h.01M12 18h.01"/></svg>
      );
    case "x":
      return (
        <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18"/></svg>
      );
    case "logout":
      return (
        <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
      );
    case "user":
      return (
        <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
      );
  }
}

export default function Header({ page, setSidebarOpen, onLogout }: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const role = localStorage.getItem("userRole") || "user";
  const userEmail = role === "admin" ? "admin@stockmanager.com" : "user@stockmanager.com";
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);
  const initial = role.charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <button className="rounded-xl p-2 hover:bg-slate-100 lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar">
          <Icon name="menu" />
        </button>

        <div className="hidden sm:block">
          <div className="text-sm font-bold capitalize text-slate-900">{page}</div>
          <div className="text-xs font-medium text-slate-500">Manage products, stock, purchases & orders</div>
        </div>

        <div className="ml-auto flex items-center gap-4">
          <button className="relative rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900">
            <Icon name="search" />
          </button>
          
          <button className="relative rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900">
            <Icon name="bell" />
            <span className="absolute right-2.5 top-2.5 flex h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white"></span>
          </button>

          <div className="h-6 w-px bg-slate-200"></div>

          <div className="relative" ref={dropdownRef}>
            <button 
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2.5 rounded-xl p-1 pr-3 transition-colors hover:bg-slate-100"
            >
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-[11px] font-bold text-white shadow-sm ring-1 ring-slate-900/10">
                {initial}
              </div>
              <div className="hidden text-left md:block">
                <div className="text-xs font-bold leading-none text-slate-900">{roleLabel}</div>
                <div className="mt-1 text-[10px] font-medium leading-none text-slate-500">{role === "admin" ? "Owner" : "Employee"}</div>
              </div>
              <Icon name="chev" className={classNames("h-3.5 w-3.5 text-slate-400 transition-transform duration-200", dropdownOpen ? "rotate-180" : "rotate-90")} />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 origin-top-right overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl ring-1 ring-slate-900/5 focus:outline-none">
                <div className="bg-slate-50/50 px-4 py-3">
                  <p className="text-xs font-medium text-slate-500">Signed in as</p>
                  <p className="truncate text-sm font-bold text-slate-900">{userEmail}</p>
                </div>
                <div className="py-1">
                  <button className="flex w-full items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900">
                    <Icon name="user" className="h-4 w-4" />
                    Profile Settings
                  </button>
                </div>
                <div className="border-t border-slate-100 py-1">
                  <button 
                    onClick={onLogout}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm font-bold text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Icon name="logout" className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
