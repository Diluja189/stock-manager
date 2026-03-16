import React from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";

interface UserDashboardProps {
  onLogout: () => void;
}

export default function UserDashboard({ onLogout }: UserDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [page, setPage] = React.useState<"dashboard" | "products" | "inventory" | "purchases" | "orders" | "parties">("dashboard");

  const nav = [
    { key: "dashboard" as const, label: "Dashboard" },
    { key: "products" as const, label: "Products" },
    { key: "orders" as const, label: "My Orders" },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <Sidebar 
        page={page} 
        setPage={(p) => setPage(p)} 
        sidebarOpen={sidebarOpen} 
        setSidebarOpen={setSidebarOpen} 
        nav={nav}
      />
      
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header 
          page={<span className="font-semibold capitalize">{page}</span>} 
          setSidebarOpen={setSidebarOpen} 
          onLogout={onLogout} 
        />

        <main className="flex-1 overflow-y-auto overflow-x-hidden pt-4 pb-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
              <h1 className="text-2xl font-bold text-slate-900 text-center">User Dashboard</h1>
              <p className="mt-2 text-slate-500 text-center">Welcome, User! You have limited access to the Stock Manager.</p>
              
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-6">
                  <h3 className="font-semibold text-slate-900">Browse Products</h3>
                  <p className="mt-1 text-sm text-slate-500">View current stock and catalog.</p>
                  <button onClick={() => setPage("products")} className="mt-4 text-sm font-bold text-slate-900 hover:underline">Go to Products →</button>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-6">
                  <h3 className="font-semibold text-slate-900">Recent Orders</h3>
                  <p className="mt-1 text-sm text-slate-500">Track your order history.</p>
                  <button onClick={() => setPage("orders")} className="mt-4 text-sm font-bold text-slate-900 hover:underline">View Orders →</button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
