import React, { useMemo, useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./Login";
import ForgotPassword from "./ForgotPassword";
import ResetPassword from "./ResetPassword";
import Register from "./Register";
import UserDashboard from "./UserDashboard";
import Sidebar from "./Sidebar";
import Header from "./Header";
import axios from "axios";

const API_URL = "http://localhost:5000/api";

type Page = "dashboard" | "products" | "inventory" | "purchases" | "orders" | "parties";
type Status = "Active" | "Inactive";
type MovementType = "IN" | "OUT" | "ADJUST";
type Fulfillment = "Pending" | "Packed" | "Shipped" | "Delivered";
type PurchaseStatus = "Draft" | "Received";
type PartyType = "Customer" | "Supplier";

type Product = {
  id: string;
  sku: string;
  name: string;
  category: string;
  salesRate: number;
  purchaseRate: number;
  gst: number;
  trackInventory: boolean;
  stock: number;
  lowStockAlert: number;
  status: Status;
};

type StockMovement = {
  id: string;
  productId: string;
  type: MovementType;
  qty: number;
  note?: string;
  dateISO: string;
};

type PurchaseLine = { productId: string; qty: number; rate: number };
type Purchase = {
  id: string;
  supplierId: string;
  billNo: string;
  dateISO: string;
  status: PurchaseStatus;
  lines: PurchaseLine[];
};

type OrderLine = { productId: string; qty: number; rate: number };
type Order = {
  id: string;
  customerId: string;
  dateISO: string;
  fulfillment: Fulfillment;
  lines: OrderLine[];
};

type Party = {
  id: string;
  type: PartyType;
  name: string;
  phone?: string;
  creditLimit: number;
  overdueDays: number;
  balance: number;
};

type LedgerTx = {
  id: string;
  partyId: string;
  dateISO: string;
  ref: string;
  note?: string;
  debit: number;  // increases balance
  credit: number; // decreases balance
};

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

function fmtMoney(n: number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "LKR", maximumFractionDigits: 2 }).format(n);
}

function fmtDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
}

function classNames(...xs: Array<string | false | undefined | null>) {
  return xs.filter(Boolean).join(" ");
}

function Pill({ tone, children }: { tone: "gray" | "green" | "amber" | "blue" | "red"; children: React.ReactNode }) {
  const map: Record<string, string> = {
    gray: "bg-slate-100 text-slate-700 ring-slate-200",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amber: "bg-amber-50 text-amber-700 ring-amber-200",
    blue: "bg-sky-50 text-sky-700 ring-sky-200",
    red: "bg-rose-50 text-rose-700 ring-rose-200",
  };
  return (
    <span className={classNames("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1", map[tone])}>
      {children}
    </span>
  );
}

function Icon({ name, className }: { name: "menu" | "search" | "bell" | "chev" | "plus" | "dots" | "x"; className?: string }) {
  // Tiny inline SVG set (no dependency)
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

function Modal({ open, title, children, onClose }: { open: boolean; title: string; children: React.ReactNode; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} />
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-black/5">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="text-base font-semibold">{title}</div>
          <button className="rounded-lg p-2 hover:bg-slate-100" onClick={onClose} aria-label="Close">
            <Icon name="x" />
          </button>
        </div>
        <div className="max-h-[78vh] overflow-auto p-5">{children}</div>
      </div>
    </div>
  );
}

function Drawer({ open, title, children, onClose }: { open: boolean; title: string; children: React.ReactNode; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="absolute right-0 top-0 h-full w-full max-w-lg bg-white shadow-xl ring-1 ring-black/5">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="text-base font-semibold">{title}</div>
          <button className="rounded-lg p-2 hover:bg-slate-100" onClick={onClose} aria-label="Close">
            <Icon name="x" />
          </button>
        </div>
        <div className="h-[calc(100%-57px)] overflow-auto p-5">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <div className="mb-1 text-sm font-medium text-slate-700">{label}</div>
      {children}
      {hint ? <div className="mt-1 text-xs text-slate-500">{hint}</div> : null}
    </label>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={classNames(
        "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none",
        "focus:border-slate-400 focus:ring-4 focus:ring-slate-100",
        props.className
      )}
    />
  );
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={classNames(
        "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none",
        "focus:border-slate-400 focus:ring-4 focus:ring-slate-100",
        props.className
      )}
    />
  );
}

function Button({
  children,
  onClick,
  variant = "primary",
  type = "button",
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const styles =
    variant === "primary"
      ? "bg-slate-900 text-white hover:bg-slate-800"
      : variant === "secondary"
      ? "bg-slate-100 text-slate-900 hover:bg-slate-200"
      : variant === "danger"
      ? "bg-rose-600 text-white hover:bg-rose-700"
      : "bg-transparent text-slate-900 hover:bg-slate-100";
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={classNames(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold",
        "ring-1 ring-inset ring-black/5 shadow-sm",
        "disabled:cursor-not-allowed disabled:opacity-60",
        styles
      )}
    >
      {children}
    </button>
  );
}

function Card({ title, action, children }: { title?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      {title ? (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="text-sm font-semibold text-slate-900">{title}</div>
          {action}
        </div>
      ) : null}
      {children}
    </div>
  );
}

function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
      {children}
    </div>
  );
}

function Table({ head, children }: { head: React.ReactNode; children: React.ReactNode }) {
  return (
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">{head}</thead>
      <tbody className="divide-y divide-slate-200">{children}</tbody>
    </table>
  );
}

function MobileCards({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3">{children}</div>;
}

function MobileCard({ title, right, lines, footer }: { title: string; right?: React.ReactNode; lines: Array<[string, React.ReactNode]>; footer?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">{title}</div>
        </div>
        {right}
      </div>
      <div className="mt-3 grid gap-1">
        {lines.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3 text-sm">
            <div className="text-slate-500">{k}</div>
            <div className="font-medium text-slate-900">{v}</div>
          </div>
        ))}
      </div>
      {footer ? <div className="mt-3">{footer}</div> : null}
    </div>
  );
}

function DashboardView({ onLogout }: { onLogout: () => void }) {
  const [page, setPage] = useState<Page>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ---------- State ----------
  const [products, setProducts] = useState<Product[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [ledger, setLedger] = useState<LedgerTx[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  // ---------- Fetch Data ----------
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [pRes, partyRes, orderRes, moveRes, ledgerRes, purRes] = await Promise.all([
        fetch(`${API_URL}/products`),
        fetch(`${API_URL}/parties`),
        fetch(`${API_URL}/orders`),
        fetch(`${API_URL}/movements`),
        fetch(`${API_URL}/ledger`),
        fetch(`${API_URL}/purchases`)
      ]);
      
      const pData = await pRes.json();
      const partyData = await partyRes.json();
      const orderData = await orderRes.json();
      const moveData = await moveRes.json();
      const ledgerData = await ledgerRes.json();
      const purData = await purRes.json();

      setProducts(pData.map((p: any) => ({
        ...p,
        salesRate: Number(p.sales_rate),
        purchaseRate: Number(p.purchase_rate),
        trackInventory: Boolean(p.track_inventory),
        lowStockAlert: p.low_stock_alert
      })));

      setParties(partyData.map((pt: any) => ({
        ...pt,
        creditLimit: Number(pt.credit_limit),
        overdueDays: pt.overdue_days,
        balance: Number(pt.balance)
      })));

      setOrders(orderData.map((o: any) => ({
        ...o,
        customerId: o.customer_id,
        dateISO: o.date_iso
      })));
      setPurchases(purData.map((pu: any) => ({
        ...pu,
        supplierId: pu.supplier_id,
        billNo: pu.bill_no,
        dateISO: pu.date_iso
      })));
      setMovements(moveData.map((m: any) => ({
        ...m,
        productId: m.product_id,
        dateISO: m.date_iso
      })));
      setLedger(ledgerData.map((t: any) => ({
        ...t,
        partyId: t.party_id,
        dateISO: t.date_iso,
        debit: Number(t.debit),
        credit: Number(t.credit)
      })));
    } catch (err) {
      console.error("Failed to fetch data:", err);
    }
  };

  // ---------- Derived ----------
  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const partyById = useMemo(() => new Map(parties.map((p) => [p.id, p])), [parties]);

  const lowStock = useMemo(
    () => products.filter((p) => p.trackInventory && p.stock <= p.lowStockAlert),
    [products]
  );

  const totalSales = useMemo(() => {
    return orders.reduce((sum, o) => sum + o.lines.reduce((s, l) => s + l.qty * l.rate, 0), 0);
  }, [orders]);

  const totalPurchases = useMemo(() => {
    return purchases.reduce((sum, p) => sum + p.lines.reduce((s, l) => s + l.qty * l.rate, 0), 0);
  }, [purchases]);

  // ---------- UI helpers ----------
  const nav = [
    { key: "dashboard" as const, label: "Dashboard" },
    { key: "products" as const, label: "Products" },
    { key: "inventory" as const, label: "Inventory" },
    { key: "purchases" as const, label: "Purchases" },
    { key: "orders" as const, label: "Orders" },
    { key: "parties" as const, label: "Parties" },
  ];

  // ---------- Products: Add/Edit ----------
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  const [prodForm, setProdForm] = useState({
    sku: "",
    name: "",
    category: "Tiles",
    salesRate: 0,
    purchaseRate: 0,
    gst: 18,
    trackInventory: true,
    openingStock: 0,
    lowStockAlert: 10,
    status: "Active" as Status,
  });

  function openCreateProduct() {
    setEditingProductId(null);
    setProdForm({
      sku: "",
      name: "",
      category: "Tiles",
      salesRate: 0,
      purchaseRate: 0,
      gst: 18,
      trackInventory: true,
      openingStock: 0,
      lowStockAlert: 10,
      status: "Active",
    });
    setProductModalOpen(true);
  }

  function openEditProduct(p: Product) {
    setEditingProductId(p.id);
    setProdForm({
      sku: p.sku,
      name: p.name,
      category: p.category,
      salesRate: p.salesRate,
      purchaseRate: p.purchaseRate,
      gst: p.gst,
      trackInventory: p.trackInventory,
      openingStock: p.stock,
      lowStockAlert: p.lowStockAlert,
      status: p.status,
    });
    setProductModalOpen(true);
  }

  async function saveProduct() {
    const sku = prodForm.sku.trim();
    const name = prodForm.name.trim();
    if (!sku || !name) return;

    const opening = prodForm.trackInventory ? Number(prodForm.openingStock) || 0 : 0;
    const newP = {
      id: editingProductId || uid("p"),
      sku,
      name,
      category: prodForm.category,
      salesRate: Number(prodForm.salesRate) || 0,
      purchaseRate: Number(prodForm.purchaseRate) || 0,
      gst: Number(prodForm.gst) || 0,
      trackInventory: !!prodForm.trackInventory,
      stock: opening,
      lowStockAlert: prodForm.trackInventory ? Number(prodForm.lowStockAlert) || 0 : 0,
      status: prodForm.status,
    };

    try {
      const res = await fetch(`${API_URL}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newP),
      });
      if (res.ok) {
        fetchData();
        setProductModalOpen(false);
        setEditingProductId(null);
      }
    } catch (err) {
      console.error("Failed to save product:", err);
    }
  }

  async function deleteProduct(id: string) {
    try {
      const res = await fetch(`${API_URL}/products/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== id));
        setMovements((prev) => prev.filter((m) => m.productId !== id));
        fetchData(); // Make sure data is completely reloaded after delete
      } else {
        const errorData = await res.json();
        alert("Failed to delete product: " + (errorData.error || "Unknown error"));
      }
    } catch (err) {
      console.error("Failed to delete product:", err);
      alert("Failed to delete product. Check if server is running.");
    }
  }

  // ---------- Inventory: Stock Adjustment ----------
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustForm, setAdjustForm] = useState({ productId: "", qty: 0, note: "" });

  function openAdjust() {
    setAdjustForm({ productId: products.find((p) => p.trackInventory)?.id ?? "", qty: 0, note: "" });
    setAdjustOpen(true);
  }

  async function applyAdjust() {
    const p = productById.get(adjustForm.productId);
    if (!p) return;
    const qty = Number(adjustForm.qty) || 0;
    if (qty === 0) return;

    const newMovement = {
      id: uid("m"),
      productId: p.id,
      type: "ADJUST",
      qty,
      note: adjustForm.note || "Stock adjustment",
      dateISO: new Date().toISOString()
    };

    try {
      const res = await axios.post(`${API_URL}/adjust`, newMovement);
      if (res.status === 201) {
        // Fetch new data to ensure it persists and reflects reality
        fetchData();
        setAdjustOpen(false);
      }
    } catch (err: any) {
      console.error("Failed to apply stock adjustment:", err);
      alert("Failed to save stock adjustment: " + (err.response?.data?.error || err.message));
    }
  }

  // ---------- Purchases: Create ----------
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [purchaseForm, setPurchaseForm] = useState<{
    supplierId: string;
    billNo: string;
    dateISO: string;
    status: PurchaseStatus;
    lines: PurchaseLine[];
  }>({
    supplierId: "s2",
    billNo: "",
    dateISO: new Date().toISOString(),
    status: "Received",
    lines: [{ productId: "p1", qty: 1, rate: 0 }],
  });

  const supplierOptions = useMemo(() => parties.filter((p) => p.type === "Supplier"), [parties]);
  const customerOptions = useMemo(() => parties.filter((p) => p.type === "Customer"), [parties]);

  const purchaseTotal = useMemo(
    () => purchaseForm.lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.rate) || 0), 0),
    [purchaseForm.lines]
  );

  function openCreatePurchase() {
    const defaultSupplier = supplierOptions[0]?.id ?? "";
    const firstInventoryProduct = products.find((p) => p.trackInventory)?.id ?? products[0]?.id ?? "";
    setPurchaseForm({
      supplierId: defaultSupplier,
      billNo: "",
      dateISO: new Date().toISOString(),
      status: "Received",
      lines: [{ productId: firstInventoryProduct, qty: 1, rate: productById.get(firstInventoryProduct)?.purchaseRate ?? 0 }],
    });
    setPurchaseModalOpen(true);
  }

  function addPurchaseLine() {
    const firstInventoryProduct = products.find((p) => p.trackInventory)?.id ?? products[0]?.id ?? "";
    setPurchaseForm((prev) => ({
      ...prev,
      lines: [...prev.lines, { productId: firstInventoryProduct, qty: 1, rate: productById.get(firstInventoryProduct)?.purchaseRate ?? 0 }],
    }));
  }

  function removePurchaseLine(idx: number) {
    setPurchaseForm((prev) => ({ ...prev, lines: prev.lines.filter((_, i) => i !== idx) }));
  }

  async function savePurchase() {
    if (!purchaseForm.supplierId || purchaseForm.lines.length === 0) return;

    const normalizedLines = purchaseForm.lines
      .map((l) => ({ productId: l.productId, qty: Number(l.qty) || 0, rate: Number(l.rate) || 0 }))
      .filter((l) => l.productId && l.qty > 0);

    if (normalizedLines.length === 0) return;

    const newPurchase = {
      id: uid("pu"),
      supplierId: purchaseForm.supplierId,
      billNo: purchaseForm.billNo.trim() || `BILL-${Math.floor(100 + Math.random() * 900)}`,
      dateISO: purchaseForm.dateISO,
      status: purchaseForm.status,
      lines: normalizedLines,
    };

    try {
      const res = await axios.post(`${API_URL}/purchases`, newPurchase);
      if (res.status === 201) {
        fetchData();
        setPurchaseModalOpen(false);
      }
    } catch (err: any) {
      console.error("Failed to save purchase:", err);
      alert("Failed to save purchase: " + (err.response?.data?.error || err.message));
    }
  }

  // ---------- Orders: Create (simple) ----------
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderForm, setOrderForm] = useState<{
    customerId: string;
    dateISO: string;
    fulfillment: Fulfillment;
    lines: OrderLine[];
  }>({
    customerId: "c1",
    dateISO: new Date().toISOString(),
    fulfillment: "Pending",
    lines: [{ productId: "p1", qty: 1, rate: 0 }],
  });

  const orderTotal = useMemo(
    () => orderForm.lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.rate) || 0), 0),
    [orderForm.lines]
  );

  function openCreateOrder() {
    const defaultCustomer = customerOptions[0]?.id ?? "";
    const firstProduct = products[0]?.id ?? "";
    setOrderForm({
      customerId: defaultCustomer,
      dateISO: new Date().toISOString(),
      fulfillment: "Pending",
      lines: [{ productId: firstProduct, qty: 1, rate: productById.get(firstProduct)?.salesRate ?? 0 }],
    });
    setOrderModalOpen(true);
  }

  function addOrderLine() {
    const firstProduct = products[0]?.id ?? "";
    setOrderForm((prev) => ({
      ...prev,
      lines: [...prev.lines, { productId: firstProduct, qty: 1, rate: productById.get(firstProduct)?.salesRate ?? 0 }],
    }));
  }

  function removeOrderLine(idx: number) {
    setOrderForm((prev) => ({ ...prev, lines: prev.lines.filter((_, i) => i !== idx) }));
  }

  async function saveOrder() {
    if (!orderForm.customerId || orderForm.lines.length === 0) return;

    const normalizedLines = orderForm.lines
      .map((l) => ({ productId: l.productId, qty: Number(l.qty) || 0, rate: Number(l.rate) || 0 }))
      .filter((l) => l.productId && l.qty > 0);

    if (normalizedLines.length === 0) return;

    // Check stock for trackInventory items
    const insufficient = normalizedLines.find((l) => {
      const p = productById.get(l.productId);
      return p?.trackInventory ? p.stock < l.qty : false;
    });
    if (insufficient) {
      alert("Insufficient stock for one or more items!");
      return;
    }

    const newOrder = {
      id: uid("ord"),
      customerId: orderForm.customerId,
      dateISO: orderForm.dateISO,
      fulfillment: orderForm.fulfillment,
      lines: normalizedLines,
    };

    try {
      const res = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newOrder),
      });
      if (res.ok) {
        fetchData();
        setOrderModalOpen(false);
      } else {
        const errorData = await res.json();
        alert("Failed to save order: " + (errorData.error || "Unknown error"));
      }
    } catch (err) {
      console.error("Failed to save order:", err);
      alert("Failed to save order. Check if server is running.");
    }
  }

  // ---------- Orders: Update fulfillment ----------
  function updateOrderFulfillment(id: string, fulfillment: Fulfillment) {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, fulfillment } : o)));
  }

  // ---------- Parties: Drawer ----------
  const [partyTab, setPartyTab] = useState<PartyType>("Customer");
  const [partyDrawerOpen, setPartyDrawerOpen] = useState(false);
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);

  const selectedParty = selectedPartyId ? partyById.get(selectedPartyId) : undefined;
  const selectedPartyTx = useMemo(() => ledger.filter((t) => t.partyId === selectedPartyId), [ledger, selectedPartyId]);

  function openPartyDrawer(id: string) {
    setSelectedPartyId(id);
    setPartyDrawerOpen(true);
  }

  // ---------- Search / filters ----------
  const [globalSearch, setGlobalSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [productCategory, setProductCategory] = useState<string>("All");
  const [productStatus, setProductStatus] = useState<string>("All");

  const categories = useMemo(() => Array.from(new Set(products.map((p) => p.category))), [products]);

  const filteredProducts = useMemo(() => {
    const s = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productCategory !== "All" && p.category !== productCategory) return false;
      if (productStatus !== "All" && p.status !== productStatus) return false;
      if (!s) return true;
      return [p.sku, p.name, p.category].some((x) => x.toLowerCase().includes(s));
    });
  }, [products, productSearch, productCategory, productStatus]);

  // ---------- Layout ----------
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar 
        page={page} 
        setPage={setPage} 
        sidebarOpen={sidebarOpen} 
        setSidebarOpen={setSidebarOpen} 
        nav={nav} 
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header 
          page={page} 
          setSidebarOpen={setSidebarOpen} 
          onLogout={onLogout} 
        />

        <main className="flex-1 overflow-y-auto overflow-x-hidden pt-4 pb-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Page Content */}
            {page === "dashboard" ? (
              <Dashboard
                totalSales={totalSales}
                totalPurchases={totalPurchases}
                lowStockCount={lowStock.length}
                pendingOrders={orders.filter((o) => o.fulfillment === "Pending").length}
                recentOrders={orders.slice(0, 5)}
                partyById={partyById}
                productById={productById}
                onCreateOrder={openCreateOrder}
                onCreatePurchase={openCreatePurchase}
              />
            ) : null}

            {page === "products" ? (
              <ProductsPage
                products={filteredProducts}
                categories={categories}
                productSearch={productSearch}
                setProductSearch={setProductSearch}
                productCategory={productCategory}
                setProductCategory={setProductCategory}
                productStatus={productStatus}
                setProductStatus={setProductStatus}
                onCreate={openCreateProduct}
                onEdit={openEditProduct}
                onDelete={deleteProduct}
              />
            ) : null}

            {page === "inventory" ? (
              <InventoryPage products={products} movements={movements} productById={productById} lowStock={lowStock} onAdjust={openAdjust} />
            ) : null}

            {page === "purchases" ? (
              <PurchasesPage purchases={purchases} products={products} suppliers={supplierOptions} productById={productById} partyById={partyById} onCreate={openCreatePurchase} />
            ) : null}

            {page === "orders" ? (
              <OrdersPage
                orders={orders}
                customers={customerOptions}
                productById={productById}
                partyById={partyById}
                onCreate={openCreateOrder}
                onUpdateFulfillment={updateOrderFulfillment}
              />
            ) : null}

            {page === "parties" ? (
              <PartiesPage
                parties={parties}
                partyTab={partyTab}
                setPartyTab={setPartyTab}
                onOpenParty={openPartyDrawer}
              />
            ) : null}
            </div>
          </main>
        </div>

      {/* Product Modal */}
      <Modal
        open={productModalOpen}
        title={editingProductId ? "Edit Product" : "Add Product"}
        onClose={() => setProductModalOpen(false)}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="SKU">
            <Input value={prodForm.sku} onChange={(e) => setProdForm((p) => ({ ...p, sku: e.target.value }))} placeholder="SKU-001" />
          </Field>
          <Field label="Status">
            <Select value={prodForm.status} onChange={(e) => setProdForm((p) => ({ ...p, status: e.target.value as Status }))}>
              <option>Active</option>
              <option>Inactive</option>
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Product Name">
              <Input value={prodForm.name} onChange={(e) => setProdForm((p) => ({ ...p, name: e.target.value }))} placeholder="Premium marble, consulting, etc." />
            </Field>
          </div>
          <Field label="Category">
            <Select value={prodForm.category} onChange={(e) => setProdForm((p) => ({ ...p, category: e.target.value }))}>
              <option>Tiles</option>
              <option>Hardware</option>
              <option>Services</option>
              <option>Accessories</option>
            </Select>
          </Field>
          <Field label="GST %" hint="Used for tax calculations later (demo UI only).">
            <Input type="number" value={prodForm.gst} onChange={(e) => setProdForm((p) => ({ ...p, gst: Number(e.target.value) }))} />
          </Field>
          <Field label="Sales Rate">
            <Input type="number" value={prodForm.salesRate} onChange={(e) => setProdForm((p) => ({ ...p, salesRate: Number(e.target.value) }))} />
          </Field>
          <Field label="Purchase Rate">
            <Input type="number" value={prodForm.purchaseRate} onChange={(e) => setProdForm((p) => ({ ...p, purchaseRate: Number(e.target.value) }))} />
          </Field>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 p-4">
              <div>
                <div className="text-sm font-semibold">Track Inventory</div>
                <div className="text-xs text-slate-500">Enable stock updates for this product.</div>
              </div>
              <button
                className={classNames(
                  "relative h-7 w-12 rounded-full transition",
                  prodForm.trackInventory ? "bg-slate-900" : "bg-slate-200"
                )}
                onClick={() => setProdForm((p) => ({ ...p, trackInventory: !p.trackInventory }))}
                aria-label="Toggle Track Inventory"
                type="button"
              >
                <span
                  className={classNames(
                    "absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition",
                    prodForm.trackInventory ? "left-6" : "left-1"
                  )}
                />
              </button>
            </div>
          </div>

          {prodForm.trackInventory ? (
            <>
              <Field label="Opening Stock">
                <Input type="number" value={prodForm.openingStock} onChange={(e) => setProdForm((p) => ({ ...p, openingStock: Number(e.target.value) }))} />
              </Field>
              <Field label="Low Stock Alert">
                <Input type="number" value={prodForm.lowStockAlert} onChange={(e) => setProdForm((p) => ({ ...p, lowStockAlert: Number(e.target.value) }))} />
              </Field>
            </>
          ) : (
            <div className="sm:col-span-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              Inventory tracking is disabled — stock fields are hidden.
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setProductModalOpen(false)}>Cancel</Button>
          <Button onClick={saveProduct}><Icon name="plus" className="h-4 w-4" /> Save</Button>
        </div>

        {editingProductId ? (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4">
            <div className="text-sm font-semibold text-rose-800">Danger zone</div>
            <div className="mt-1 text-xs text-rose-700">Deleting removes the product and its movements (demo).</div>
            <div className="mt-3">
              <Button variant="danger" onClick={() => { deleteProduct(editingProductId); setProductModalOpen(false); }}>
                Delete Product
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Stock Adjust Modal */}
      <Modal open={adjustOpen} title="Stock Adjustment" onClose={() => setAdjustOpen(false)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product">
            <Select value={adjustForm.productId} onChange={(e) => setAdjustForm((p) => ({ ...p, productId: e.target.value }))}>
              {products.filter((p) => p.trackInventory).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Quantity (+/-)">
            <Input type="number" value={adjustForm.qty} onChange={(e) => setAdjustForm((p) => ({ ...p, qty: Number(e.target.value) }))} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Note">
              <Input value={adjustForm.note} onChange={(e) => setAdjustForm((p) => ({ ...p, note: e.target.value }))} placeholder="Reason for adjustment" />
            </Field>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setAdjustOpen(false)}>Cancel</Button>
          <Button onClick={applyAdjust}>Apply</Button>
        </div>
      </Modal>

      {/* Purchase Modal */}
      <Modal open={purchaseModalOpen} title="Create Purchase" onClose={() => setPurchaseModalOpen(false)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Supplier">
            <Select value={purchaseForm.supplierId} onChange={(e) => setPurchaseForm((p) => ({ ...p, supplierId: e.target.value }))}>
              {supplierOptions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={purchaseForm.status} onChange={(e) => setPurchaseForm((p) => ({ ...p, status: e.target.value as PurchaseStatus }))}>
              <option>Received</option>
              <option>Draft</option>
            </Select>
          </Field>
          <Field label="Bill No">
            <Input value={purchaseForm.billNo} onChange={(e) => setPurchaseForm((p) => ({ ...p, billNo: e.target.value }))} placeholder="BILL-501" />
          </Field>
          <Field label="Date">
            <Input
              type="date"
              value={new Date(purchaseForm.dateISO).toISOString().slice(0, 10)}
              onChange={(e) => setPurchaseForm((p) => ({ ...p, dateISO: new Date(e.target.value).toISOString() }))}
            />
          </Field>
        </div>

        <div className="mt-5">
          <div className="mb-2 text-sm font-semibold">Line Items</div>
          <div className="grid gap-3">
            {purchaseForm.lines.map((l, idx) => {
              const p = productById.get(l.productId);
              return (
                <div key={idx} className="grid gap-3 rounded-2xl border border-slate-200 p-4 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <Field label="Product">
                      <Select
                        value={l.productId}
                        onChange={(e) => {
                          const pid = e.target.value;
                          setPurchaseForm((prev) => ({
                            ...prev,
                            lines: prev.lines.map((x, i) => (i === idx ? { ...x, productId: pid, rate: productById.get(pid)?.purchaseRate ?? 0 } : x)),
                          }));
                        }}
                      >
                        {products.filter((p) => p.trackInventory).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku})
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Qty">
                      <Input
                        type="number"
                        value={l.qty}
                        onChange={(e) =>
                          setPurchaseForm((prev) => ({
                            ...prev,
                            lines: prev.lines.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) } : x)),
                          }))
                        }
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-3">
                    <Field label="Rate">
                      <Input
                        type="number"
                        value={l.rate}
                        onChange={(e) =>
                          setPurchaseForm((prev) => ({
                            ...prev,
                            lines: prev.lines.map((x, i) => (i === idx ? { ...x, rate: Number(e.target.value) } : x)),
                          }))
                        }
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2 flex items-end justify-end">
                    <Button variant="ghost" onClick={() => removePurchaseLine(idx)} disabled={purchaseForm.lines.length === 1}>
                      Remove
                    </Button>
                  </div>
                  <div className="sm:col-span-12 text-xs text-slate-500">
                    Current stock: <span className="font-semibold text-slate-700">{p?.stock ?? 0}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <Button variant="secondary" onClick={addPurchaseLine}><Icon name="plus" className="h-4 w-4" /> Add line</Button>
            <div className="text-sm font-semibold">Total: {fmtMoney(purchaseTotal)}</div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setPurchaseModalOpen(false)}>Cancel</Button>
          <Button onClick={savePurchase}>Save Purchase</Button>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          If status is <span className="font-semibold">Received</span>, stock will increase automatically.
        </div>
      </Modal>

      {/* Order Modal */}
      <Modal open={orderModalOpen} title="Create Order" onClose={() => setOrderModalOpen(false)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer">
            <Select value={orderForm.customerId} onChange={(e) => setOrderForm((p) => ({ ...p, customerId: e.target.value }))}>
              {customerOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Fulfillment">
            <Select value={orderForm.fulfillment} onChange={(e) => setOrderForm((p) => ({ ...p, fulfillment: e.target.value as Fulfillment }))}>
              <option>Pending</option>
              <option>Packed</option>
              <option>Shipped</option>
              <option>Delivered</option>
            </Select>
          </Field>
          <Field label="Date">
            <Input
              type="date"
              value={new Date(orderForm.dateISO).toISOString().slice(0, 10)}
              onChange={(e) => setOrderForm((p) => ({ ...p, dateISO: new Date(e.target.value).toISOString() }))}
            />
          </Field>
          <div className="hidden sm:block" />
        </div>

        <div className="mt-5">
          <div className="mb-2 text-sm font-semibold">Line Items</div>
          <div className="grid gap-3">
            {orderForm.lines.map((l, idx) => {
              const p = productById.get(l.productId);
              const needsStock = p?.trackInventory;
              const notEnough = needsStock ? (p?.stock ?? 0) < (Number(l.qty) || 0) : false;
              return (
                <div key={idx} className="grid gap-3 rounded-2xl border border-slate-200 p-4 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <Field label="Product">
                      <Select
                        value={l.productId}
                        onChange={(e) => {
                          const pid = e.target.value;
                          setOrderForm((prev) => ({
                            ...prev,
                            lines: prev.lines.map((x, i) => (i === idx ? { ...x, productId: pid, rate: productById.get(pid)?.salesRate ?? 0 } : x)),
                          }));
                        }}
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku})
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Qty">
                      <Input
                        type="number"
                        value={l.qty}
                        onChange={(e) =>
                          setOrderForm((prev) => ({
                            ...prev,
                            lines: prev.lines.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) } : x)),
                          }))
                        }
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-3">
                    <Field label="Rate">
                      <Input
                        type="number"
                        value={l.rate}
                        onChange={(e) =>
                          setOrderForm((prev) => ({
                            ...prev,
                            lines: prev.lines.map((x, i) => (i === idx ? { ...x, rate: Number(e.target.value) } : x)),
                          }))
                        }
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2 flex items-end justify-end">
                    <Button variant="ghost" onClick={() => removeOrderLine(idx)} disabled={orderForm.lines.length === 1}>
                      Remove
                    </Button>
                  </div>

                  <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-slate-500">
                      {needsStock ? (
                        <>
                          Stock available: <span className="font-semibold text-slate-700">{p?.stock ?? 0}</span>
                        </>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700 ring-1 ring-slate-200">No stock tracking</span>
                      )}
                    </div>
                    {notEnough ? <Pill tone="red">Insufficient stock</Pill> : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <Button variant="secondary" onClick={addOrderLine}><Icon name="plus" className="h-4 w-4" /> Add line</Button>
            <div className="text-sm font-semibold">Total: {fmtMoney(orderTotal)}</div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setOrderModalOpen(false)}>Cancel</Button>
          <Button onClick={saveOrder}>Save Order</Button>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          Saving an order will reduce stock for inventory products and add a ledger debit for the customer (demo).
        </div>
      </Modal>

      {/* Party Drawer */}
      <Drawer open={partyDrawerOpen} title={selectedParty ? `${selectedParty.name} • ${selectedParty.type}` : "Party"} onClose={() => setPartyDrawerOpen(false)}>
        {selectedParty ? (
          <div className="grid gap-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-sm font-semibold">Summary</div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Balance</div>
                  <div className="font-semibold">{fmtMoney(selectedParty.balance)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Overdue Days</div>
                  <div className="font-semibold">{selectedParty.overdueDays}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Credit Limit</div>
                  <div className="font-semibold">{fmtMoney(selectedParty.creditLimit)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Phone</div>
                  <div className="font-semibold">{selectedParty.phone ?? "-"}</div>
                </div>
              </div>
            </div>

            <Card title="Ledger (Demo)">
              {selectedPartyTx.length === 0 ? (
                <div className="text-sm text-slate-600">No transactions yet.</div>
              ) : (
                <div className="grid gap-3">
                  {selectedPartyTx.map((t) => (
                    <div key={t.id} className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 p-4">
                      <div>
                        <div className="text-sm font-semibold">{t.ref}</div>
                        <div className="text-xs text-slate-500">{fmtDate(t.dateISO)} • {t.note ?? "-"}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold">{fmtMoney(t.debit - t.credit)}</div>
                        <div className="text-xs text-slate-500">Debit {fmtMoney(t.debit)} • Credit {fmtMoney(t.credit)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        ) : (
          <div className="text-sm text-slate-600">No party selected.</div>
        )}
      </Drawer>
    </div>
  );
}

function Dashboard({
  totalSales,
  totalPurchases,
  lowStockCount,
  pendingOrders,
  recentOrders,
  partyById,
  productById,
  onCreateOrder,
  onCreatePurchase,
}: {
  totalSales: number;
  totalPurchases: number;
  lowStockCount: number;
  pendingOrders: number;
  recentOrders: Order[];
  partyById: Map<string, Party>;
  productById: Map<string, Product>;
  onCreateOrder: () => void;
  onCreatePurchase: () => void;
}) {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xl font-semibold">Dashboard</div>
          <div className="text-sm text-slate-600">Overview of sales, purchases, stock alerts and recent activity.</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={onCreatePurchase}>
            <Icon name="plus" className="h-4 w-4" /> Create Purchase
          </Button>
          <Button onClick={onCreateOrder}>
            <Icon name="plus" className="h-4 w-4" /> Create Order
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi title="Total Sales" value={fmtMoney(totalSales)} sub="From orders (demo)" />
        <Kpi title="Total Purchases" value={fmtMoney(totalPurchases)} sub="From received purchases" />
        <Kpi title="Low Stock Items" value={`${lowStockCount}`} sub="Needs reorder" tone={lowStockCount > 0 ? "amber" : "green"} />
        <Kpi title="Pending Orders" value={`${pendingOrders}`} sub="To process" tone={pendingOrders > 0 ? "blue" : "gray"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Sales (Placeholder chart)">
          <div className="h-44 rounded-2xl bg-slate-50 ring-1 ring-slate-200" />
          <div className="mt-2 text-xs text-slate-500">Connect to real analytics later.</div>
        </Card>
        <Card title="Purchases (Placeholder chart)">
          <div className="h-44 rounded-2xl bg-slate-50 ring-1 ring-slate-200" />
          <div className="mt-2 text-xs text-slate-500">Compare monthly purchases.</div>
        </Card>
        <Card title="Stock Alerts">
          <div className="grid gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Low stock items</span>
              <Pill tone={lowStockCount > 0 ? "amber" : "green"}>{lowStockCount}</Pill>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600 ring-1 ring-slate-200">
              Keep your fast-moving items always available to avoid missed sales.
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold">Recent Orders</div>
        </div>

        <div className="hidden md:block">
          <TableShell>
            <Table
              head={
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              }
            >
              {recentOrders.map((o) => {
                const total = o.lines.reduce((s, l) => s + l.qty * l.rate, 0);
                const customer = partyById.get(o.customerId)?.name ?? "-";
                const tone: any =
                  o.fulfillment === "Delivered" ? "green" : o.fulfillment === "Shipped" ? "blue" : o.fulfillment === "Packed" ? "amber" : "gray";
                return (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-semibold">{o.id.toUpperCase().slice(-8)}</td>
                    <td className="px-5 py-4">{customer}</td>
                    <td className="px-5 py-4 text-slate-600">{fmtDate(o.dateISO)}</td>
                    <td className="px-5 py-4 font-semibold">{fmtMoney(total)}</td>
                    <td className="px-5 py-4">
                      <Pill tone={tone}>{o.fulfillment}</Pill>
                    </td>
                  </tr>
                );
              })}
            </Table>
          </TableShell>
        </div>

        <div className="md:hidden">
          <MobileCards>
            {recentOrders.map((o) => {
              const total = o.lines.reduce((s, l) => s + l.qty * l.rate, 0);
              const customer = partyById.get(o.customerId)?.name ?? "-";
              const tone: any =
                o.fulfillment === "Delivered" ? "green" : o.fulfillment === "Shipped" ? "blue" : o.fulfillment === "Packed" ? "amber" : "gray";
              return (
                <MobileCard
                  key={o.id}
                  title={o.id.toUpperCase().slice(-8)}
                  right={<Pill tone={tone}>{o.fulfillment}</Pill>}
                  lines={[
                    ["Customer", customer],
                    ["Date", fmtDate(o.dateISO)],
                    ["Total", fmtMoney(total)],
                  ]}
                />
              );
            })}
          </MobileCards>
        </div>
      </div>
    </div>
  );
}

function Kpi({ title, value, sub, tone = "gray" }: { title: string; value: string; sub: string; tone?: "gray" | "green" | "amber" | "blue" }) {
  const border =
    tone === "green"
      ? "ring-emerald-200"
      : tone === "amber"
      ? "ring-amber-200"
      : tone === "blue"
      ? "ring-sky-200"
      : "ring-slate-200";
  const bg =
    tone === "green"
      ? "bg-emerald-50"
      : tone === "amber"
      ? "bg-amber-50"
      : tone === "blue"
      ? "bg-sky-50"
      : "bg-slate-50";
  return (
    <div className={classNames("rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5")}>
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-semibold text-slate-700">{title}</div>
        <div className={classNames("rounded-xl px-2.5 py-1 text-xs font-semibold ring-1", bg, border)}>{value}</div>
      </div>
      <div className="mt-4 text-2xl font-semibold">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{sub}</div>
    </div>
  );
}

function ProductsPage({
  products,
  categories,
  productSearch,
  setProductSearch,
  productCategory,
  setProductCategory,
  productStatus,
  setProductStatus,
  onCreate,
  onEdit,
  onDelete,
}: {
  products: Product[];
  categories: string[];
  productSearch: string;
  setProductSearch: (v: string) => void;
  productCategory: string;
  setProductCategory: (v: string) => void;
  productStatus: string;
  setProductStatus: (v: string) => void;
  onCreate: () => void;
  onEdit: (p: Product) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xl font-semibold">Products</div>
          <div className="text-sm text-slate-600">Create items, set pricing, and track inventory.</div>
        </div>
        <Button onClick={onCreate}>
          <Icon name="plus" className="h-4 w-4" /> Add Product
        </Button>
      </div>

      <Card title="Search & Filters">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Search">
            <Input value={productSearch} onChange={(e) => setProductSearch(e.target.value)} placeholder="Search by SKU, name, category..." />
          </Field>
          <Field label="Category">
            <Select value={productCategory} onChange={(e) => setProductCategory(e.target.value)}>
              <option value="All">All</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={productStatus} onChange={(e) => setProductStatus(e.target.value)}>
              <option value="All">All</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </Field>
        </div>
      </Card>

      <div className="hidden md:block">
        <TableShell>
          <Table
            head={
              <tr>
                <th className="px-5 py-3">SKU</th>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Stock</th>
                <th className="px-5 py-3">Sales Rate</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            }
          >
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-5 py-4 font-semibold">{p.sku}</td>
                <td className="px-5 py-4">
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.trackInventory ? "Inventory tracked" : "No inventory tracking"}</div>
                </td>
                <td className="px-5 py-4 text-slate-600">{p.category}</td>
                <td className="px-5 py-4 font-semibold">{p.trackInventory ? p.stock : "-"}</td>
                <td className="px-5 py-4 font-semibold">{fmtMoney(p.salesRate)}</td>
                <td className="px-5 py-4">
                  <Pill tone={p.status === "Active" ? "green" : "gray"}>{p.status}</Pill>
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="inline-flex gap-2">
                    <Button variant="secondary" onClick={() => onEdit(p)}>Edit</Button>
                    <Button variant="ghost" onClick={() => onDelete(p.id)}>Delete</Button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        </TableShell>
      </div>

      <div className="md:hidden">
        <MobileCards>
          {products.map((p) => (
            <MobileCard
              key={p.id}
              title={`${p.name}`}
              right={<Pill tone={p.status === "Active" ? "green" : "gray"}>{p.status}</Pill>}
              lines={[
                ["SKU", p.sku],
                ["Category", p.category],
                ["Stock", p.trackInventory ? p.stock : "-"],
                ["Sales", fmtMoney(p.salesRate)],
              ]}
              footer={
                <div className="mt-2 flex gap-2">
                  <Button variant="secondary" onClick={() => onEdit(p)} >Edit</Button>
                  <Button variant="ghost" onClick={() => onDelete(p.id)} >Delete</Button>
                </div>
              }
            />
          ))}
        </MobileCards>
      </div>
    </div>
  );
}

function InventoryPage({
  products,
  movements,
  productById,
  lowStock,
  onAdjust,
}: {
  products: Product[];
  movements: StockMovement[];
  productById: Map<string, Product>;
  lowStock: Product[];
  onAdjust: () => void;
}) {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xl font-semibold">Inventory</div>
          <div className="text-sm text-slate-600">Track stock movements and adjust quantities.</div>
        </div>
        <Button onClick={onAdjust}>
          <Icon name="plus" className="h-4 w-4" /> Stock Adjustment
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Low Stock">
          {lowStock.length === 0 ? (
            <div className="text-sm text-slate-600">All good — no low-stock items.</div>
          ) : (
            <div className="grid gap-2">
              {lowStock.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-2xl border border-slate-200 p-3">
                  <div>
                    <div className="text-sm font-semibold">{p.name}</div>
                    <div className="text-xs text-slate-500">{p.sku} • Alert at {p.lowStockAlert}</div>
                  </div>
                  <Pill tone="amber">{p.stock}</Pill>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Quick Summary">
          <div className="grid gap-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Tracked products</span>
              <span className="font-semibold">{products.filter((p) => p.trackInventory).length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Movements</span>
              <span className="font-semibold">{movements.length}</span>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-600 ring-1 ring-slate-200">
              Purchases add stock (IN). Orders reduce stock (OUT). Adjustments fix mismatches.
            </div>
          </div>
        </Card>

        <Card title="Movement Types">
          <div className="grid gap-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">IN</span>
              <Pill tone="green">Stock added</Pill>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">OUT</span>
              <Pill tone="amber">Stock removed</Pill>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">ADJUST</span>
              <Pill tone="blue">Manual change</Pill>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4">
        <div className="text-sm font-semibold">Recent Movements</div>

        <div className="hidden md:block">
          <TableShell>
            <Table
              head={
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Qty</th>
                  <th className="px-5 py-3">Note</th>
                </tr>
              }
            >
              {movements.slice(0, 15).map((m) => {
                const p = productById.get(m.productId);
                const tone = m.type === "IN" ? "green" : m.type === "OUT" ? "amber" : "blue";
                return (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 text-slate-600">{fmtDate(m.dateISO)}</td>
                    <td className="px-5 py-4">
                      <div className="font-semibold">{p?.name ?? "-"}</div>
                      <div className="text-xs text-slate-500">{p?.sku ?? "-"}</div>
                    </td>
                    <td className="px-5 py-4"><Pill tone={tone as any}>{m.type}</Pill></td>
                    <td className="px-5 py-4 font-semibold">{m.qty}</td>
                    <td className="px-5 py-4 text-slate-600">{m.note ?? "-"}</td>
                  </tr>
                );
              })}
            </Table>
          </TableShell>
        </div>

        <div className="md:hidden">
          <MobileCards>
            {movements.slice(0, 10).map((m) => {
              const p = productById.get(m.productId);
              const tone = m.type === "IN" ? "green" : m.type === "OUT" ? "amber" : "blue";
              return (
                <MobileCard
                  key={m.id}
                  title={p?.name ?? "-"}
                  right={<Pill tone={tone as any}>{m.type}</Pill>}
                  lines={[
                    ["Date", fmtDate(m.dateISO)],
                    ["SKU", p?.sku ?? "-"],
                    ["Qty", m.qty],
                    ["Note", m.note ?? "-"],
                  ]}
                />
              );
            })}
          </MobileCards>
        </div>
      </div>
    </div>
  );
}

function PurchasesPage({
  purchases,
  products,
  suppliers,
  productById,
  partyById,
  onCreate,
}: {
  purchases: Purchase[];
  products: Product[];
  suppliers: Party[];
  productById: Map<string, Product>;
  partyById: Map<string, Party>;
  onCreate: () => void;
}) {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xl font-semibold">Purchases</div>
          <div className="text-sm text-slate-600">Record supplier bills and increase stock.</div>
        </div>
        <Button onClick={onCreate}>
          <Icon name="plus" className="h-4 w-4" /> Create Purchase
        </Button>
      </div>

      <div className="hidden md:block">
        <TableShell>
          <Table
            head={
              <tr>
                <th className="px-5 py-3">Bill No</th>
                <th className="px-5 py-3">Supplier</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            }
          >
            {purchases.map((p) => {
              const total = p.lines.reduce((s, l) => s + l.qty * l.rate, 0);
              const supplier = partyById.get(p.supplierId)?.name ?? "-";
              return (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 font-semibold">{p.billNo}</td>
                  <td className="px-5 py-4">{supplier}</td>
                  <td className="px-5 py-4 text-slate-600">{fmtDate(p.dateISO)}</td>
                  <td className="px-5 py-4 font-semibold">{fmtMoney(total)}</td>
                  <td className="px-5 py-4">
                    <Pill tone={p.status === "Received" ? "green" : "gray"}>{p.status}</Pill>
                  </td>
                </tr>
              );
            })}
          </Table>
        </TableShell>
      </div>

      <div className="md:hidden">
        <MobileCards>
          {purchases.map((p) => {
            const total = p.lines.reduce((s, l) => s + l.qty * l.rate, 0);
            const supplier = partyById.get(p.supplierId)?.name ?? "-";
            return (
              <MobileCard
                key={p.id}
                title={p.billNo}
                right={<Pill tone={p.status === "Received" ? "green" : "gray"}>{p.status}</Pill>}
                lines={[
                  ["Supplier", supplier],
                  ["Date", fmtDate(p.dateISO)],
                  ["Total", fmtMoney(total)],
                ]}
              />
            );
          })}
        </MobileCards>
      </div>

      <Card title="How it works">
        <div className="text-sm text-slate-600 leading-relaxed">
          When a purchase is saved as <span className="font-semibold">Received</span>, the system increases stock for each line item and creates IN movements.
          Draft purchases do not change stock.
        </div>
      </Card>
    </div>
  );
}

function OrdersPage({
  orders,
  customers,
  productById,
  partyById,
  onCreate,
  onUpdateFulfillment,
}: {
  orders: Order[];
  customers: Party[];
  productById: Map<string, Product>;
  partyById: Map<string, Party>;
  onCreate: () => void;
  onUpdateFulfillment: (id: string, f: Fulfillment) => void;
}) {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xl font-semibold">Orders</div>
          <div className="text-sm text-slate-600">E-commerce orders reduce stock automatically.</div>
        </div>
        <Button onClick={onCreate}>
          <Icon name="plus" className="h-4 w-4" /> Create Order
        </Button>
      </div>

      <div className="hidden md:block">
        <TableShell>
          <Table
            head={
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Update</th>
              </tr>
            }
          >
            {orders.map((o) => {
              const total = o.lines.reduce((s, l) => s + l.qty * l.rate, 0);
              const customer = partyById.get(o.customerId)?.name ?? "-";
              const tone: any =
                o.fulfillment === "Delivered" ? "green" : o.fulfillment === "Shipped" ? "blue" : o.fulfillment === "Packed" ? "amber" : "gray";

              return (
                <tr key={o.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 font-semibold">{o.id.toUpperCase().slice(-8)}</td>
                  <td className="px-5 py-4">{customer}</td>
                  <td className="px-5 py-4 text-slate-600">{fmtDate(o.dateISO)}</td>
                  <td className="px-5 py-4 font-semibold">{fmtMoney(total)}</td>
                  <td className="px-5 py-4"><Pill tone={tone}>{o.fulfillment}</Pill></td>
                  <td className="px-5 py-4">
                    <Select value={o.fulfillment} onChange={(e) => onUpdateFulfillment(o.id, e.target.value as Fulfillment)}>
                      <option>Pending</option>
                      <option>Packed</option>
                      <option>Shipped</option>
                      <option>Delivered</option>
                    </Select>
                  </td>
                </tr>
              );
            })}
          </Table>
        </TableShell>
      </div>

      <div className="md:hidden">
        <MobileCards>
          {orders.map((o) => {
            const total = o.lines.reduce((s, l) => s + l.qty * l.rate, 0);
            const customer = partyById.get(o.customerId)?.name ?? "-";
            const tone: any =
              o.fulfillment === "Delivered" ? "green" : o.fulfillment === "Shipped" ? "blue" : o.fulfillment === "Packed" ? "amber" : "gray";
            return (
              <MobileCard
                key={o.id}
                title={o.id.toUpperCase().slice(-8)}
                right={<Pill tone={tone}>{o.fulfillment}</Pill>}
                lines={[
                  ["Customer", customer],
                  ["Date", fmtDate(o.dateISO)],
                  ["Total", fmtMoney(total)],
                ]}
                footer={
                  <div className="mt-2">
                    <Field label="Update status">
                      <Select value={o.fulfillment} onChange={(e) => onUpdateFulfillment(o.id, e.target.value as Fulfillment)}>
                        <option>Pending</option>
                        <option>Packed</option>
                        <option>Shipped</option>
                        <option>Delivered</option>
                      </Select>
                    </Field>
                  </div>
                }
              />
            );
          })}
        </MobileCards>
      </div>

      <Card title="Notes">
        <div className="text-sm text-slate-600 leading-relaxed">
          This demo app reduces stock immediately when an order is saved. In a real system you may reserve stock at checkout,
          then deduct at shipping time.
        </div>
      </Card>
    </div>
  );
}

function PartiesPage({
  parties,
  partyTab,
  setPartyTab,
  onOpenParty,
}: {
  parties: Party[];
  partyTab: PartyType;
  setPartyTab: (t: PartyType) => void;
  onOpenParty: (id: string) => void;
}) {
  const filtered = parties.filter((p) => p.type === partyTab);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xl font-semibold">Parties</div>
          <div className="text-sm text-slate-600">Customers & suppliers with credit limit and ledger view.</div>
        </div>
        <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            className={classNames("rounded-xl px-3 py-2 text-sm font-semibold", partyTab === "Customer" ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100")}
            onClick={() => setPartyTab("Customer")}
          >
            Customers
          </button>
          <button
            className={classNames("rounded-xl px-3 py-2 text-sm font-semibold", partyTab === "Supplier" ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100")}
            onClick={() => setPartyTab("Supplier")}
          >
            Suppliers
          </button>
        </div>
      </div>

      <div className="hidden md:block">
        <TableShell>
          <Table
            head={
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Credit Limit</th>
                <th className="px-5 py-3">Overdue Days</th>
                <th className="px-5 py-3">Balance</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            }
          >
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-5 py-4">
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.type}</div>
                </td>
                <td className="px-5 py-4 text-slate-600">{p.phone ?? "-"}</td>
                <td className="px-5 py-4 font-semibold">{fmtMoney(p.creditLimit)}</td>
                <td className="px-5 py-4">
                  <Pill tone={p.overdueDays > 0 ? "amber" : "green"}>{p.overdueDays}</Pill>
                </td>
                <td className="px-5 py-4 font-semibold">{fmtMoney(p.balance)}</td>
                <td className="px-5 py-4 text-right">
                  <Button variant="secondary" onClick={() => onOpenParty(p.id)}>View</Button>
                </td>
              </tr>
            ))}
          </Table>
        </TableShell>
      </div>

      <div className="md:hidden">
        <MobileCards>
          {filtered.map((p) => (
            <MobileCard
              key={p.id}
              title={p.name}
              right={<Pill tone={p.overdueDays > 0 ? "amber" : "green"}>{p.overdueDays}d</Pill>}
              lines={[
                ["Phone", p.phone ?? "-"],
                ["Credit Limit", fmtMoney(p.creditLimit)],
                ["Balance", fmtMoney(p.balance)],
              ]}
              footer={<Button variant="secondary" onClick={() => onOpenParty(p.id)}>View Ledger</Button>}
            />
          ))}
        </MobileCards>
      </div>
    </div>
  );
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem("isLoggedIn") === "true";
  });

  const [userRole, setUserRole] = useState<"admin" | "user" | null>(() => {
    return localStorage.getItem("userRole") as "admin" | "user" | null;
  });

  const handleLogin = (role: "admin" | "user") => {
    setIsLoggedIn(true);
    setUserRole(role);
    localStorage.setItem("isLoggedIn", "true");
    localStorage.setItem("userRole", role);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserRole(null);
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("userRole");
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route 
          path="/login" 
          element={isLoggedIn ? <Navigate to="/" /> : <Login onLogin={handleLogin} />} 
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/register" element={<Register />} />
        
        <Route 
          path="/" 
          element={
            isLoggedIn ? (
              userRole === "admin" ? (
                <DashboardView onLogout={handleLogout} />
              ) : (
                <UserDashboard onLogout={handleLogout} />
              )
            ) : (
              <Navigate to="/login" />
            )
          } 
        />
        
        {/* Fallback */}
        <Route path="*" element={<Navigate to={isLoggedIn ? "/" : "/login"} />} />
      </Routes>
    </BrowserRouter>
  );
}
