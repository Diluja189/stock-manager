import React from "react";
import logo from "./assets/logo.png";

type Page = "dashboard" | "products" | "inventory" | "purchases" | "orders" | "parties";

interface SidebarProps {
  page: Page;
  setPage: (page: Page) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  nav: { key: Page; label: string }[];
}

function classNames(...xs: Array<string | false | undefined | null>) {
  return xs.filter(Boolean).join(" ");
}

function Icon({ name, className }: { name: "menu" | "search" | "bell" | "chev" | "plus" | "dots" | "x"; className?: string }) {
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
  }
}

export default function Sidebar({ page, setPage, sidebarOpen, setSidebarOpen, nav }: SidebarProps) {
  return (
    <>
      {/* Mobile sidebar overlay */}
      {sidebarOpen ? <div className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={() => setSidebarOpen(false)} /> : null}

      <aside
        className={classNames(
          "fixed z-50 h-screen w-72 border-r border-slate-200 bg-white p-4 lg:static lg:z-auto lg:block",
          sidebarOpen ? "left-0" : "-left-80 lg:left-0"
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-slate-200/60 transition-all duration-300">
              <img src={logo} alt="IATT Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <div className="text-[15px] font-extrabold leading-tight tracking-tight text-slate-900">Stock Manager</div>
              <div className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">E-commerce Admin</div>
            </div>
          </div>
          <button className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">
            <Icon name="x" />
          </button>
        </div>

        <nav className="mt-8 grid gap-1.5">
          {nav.map((n) => (
            <button
              key={n.key}
              onClick={() => {
                setPage(n.key);
                setSidebarOpen(false);
              }}
              className={classNames(
                "group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200",
                page === n.key 
                  ? "bg-slate-900 text-white shadow-md shadow-slate-900/10" 
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <span>{n.label}</span>
              <Icon name="chev" className={classNames("h-4 w-4 transition-transform duration-200", page === n.key ? "text-white/80" : "text-slate-400 group-hover:translate-x-0.5")} />
            </button>
          ))}
        </nav>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Quick tips</div>
          <div className="mt-2 text-xs leading-relaxed text-slate-600">
            Use <span className="font-semibold text-slate-900">Purchases</span> to add stock, and <span className="font-semibold text-slate-900">Orders</span> to reduce stock automatically.
          </div>
        </div>
      </aside>
    </>
  );
}
