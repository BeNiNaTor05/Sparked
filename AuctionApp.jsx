import React, { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Gavel, Clock3, Search, Trophy, ShoppingCart, Store,
  Bell, Flame, Package, TrendingUp, CheckCircle, XCircle,
  Pill, Trash2, PencilLine, Plus,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// ─── Data ──────────────────────────────────────────────────────────────────────

const INITIAL_LOTS = [
  { id: 1, brand: "Sparked", name: "Ashwagandha 60ct",      category: "Own Brand",  msrp: 29.99, currentBid: 16, buyNow: 22, endsIn: 730,  inventory: 48, bidders: 13, status: "Hot" },
  { id: 2, brand: "Bucked Up", name: "Pre-Workout Woke AF",  category: "Wholesale",  msrp: 54.99, currentBid: 33, buyNow: 41, endsIn: 1491, inventory: 20, bidders: 9,  status: "Live" },
  { id: 3, brand: "Sparked", name: "Vitamin D3 + K2",        category: "Own Brand",  msrp: 24.99, currentBid: 11, buyNow: 18, endsIn: 344,  inventory: 71, bidders: 22, status: "Ending Soon" },
  { id: 4, brand: "RYSE",    name: "Loaded Protein",          category: "Wholesale",  msrp: 49.99, currentBid: 28, buyNow: 37, endsIn: 2469, inventory: 14, bidders: 6,  status: "Live" },
  { id: 5, brand: "Sparked", name: "Magnesium Glycinate",    category: "Own Brand",  msrp: 27.99, currentBid: 14, buyNow: 20, endsIn: 1053, inventory: 56, bidders: 11, status: "Hot" },
  { id: 6, brand: "RAW",     name: "CBUM Essential Pre",      category: "Wholesale",  msrp: 44.99, currentBid: 25, buyNow: 34, endsIn: 3482, inventory: 18, bidders: 4,  status: "Live" },
];

const ORDERS = [
  { id: "A-1021", item: "Sparked Ashwagandha",     buyer: "FGCUFit23",       amount: 18.00, state: "Paid" },
  { id: "A-1020", item: "RYSE Loaded Protein",      buyer: "CapeCoralLifts",  amount: 37.00, state: "Awaiting Ship" },
  { id: "A-1019", item: "Sparked Vitamin D3 + K2",  buyer: "SunshineSupps",   amount: 17.00, state: "Packed" },
];

// ─── Helpers ───────────────────────────────────────────────────────────────────

function currency(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function formatCountdown(seconds) {
  if (seconds <= 0) return "Ended";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

function savingsPercent(msrp, bid) {
  return Math.round(((msrp - bid) / msrp) * 100);
}

// ─── Status config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  Hot:          { bg: "bg-red-100 text-red-700",    dot: "bg-red-500" },
  "Ending Soon":{ bg: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
  Live:         { bg: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
};

const ORDER_STATE_CONFIG = {
  Paid:            "bg-emerald-100 text-emerald-700",
  "Awaiting Ship": "bg-amber-100 text-amber-700",
  Packed:          "bg-sky-100 text-sky-700",
};

// ─── Sub-components ────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <Card className="rounded-2xl shadow-sm border-0 bg-white/80 backdrop-blur">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-2xl font-semibold mt-1">{value}</p>
            <p className="text-xs text-slate-500 mt-1">{sub}</p>
          </div>
          <div className="rounded-2xl p-3 bg-slate-100">
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] ?? { bg: "bg-slate-100 text-slate-600", dot: "bg-slate-400" };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.bg}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {status}
    </span>
  );
}

function LotCard({ lot, onBid, onBuyNow, hasBid }) {
  const urgency = Math.min(100, Math.round((lot.bidders / 25) * 100));
  const savings = savingsPercent(lot.msrp, lot.currentBid);
  const isEnded = lot.endsIn <= 0;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <Card className="rounded-2xl border-0 shadow-sm overflow-hidden h-full flex flex-col">
        <div className="p-5 bg-gradient-to-br from-slate-50 to-slate-100">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-slate-200 text-slate-600 text-xs px-2.5 py-0.5 mb-3">
                {lot.category}
              </span>
              <h3 className="text-lg font-semibold leading-tight">{lot.name}</h3>
              <p className="text-sm text-slate-500 mt-1">{lot.brand}</p>
            </div>
            <StatusBadge status={lot.status} />
          </div>
        </div>

        <CardContent className="p-5 space-y-4 flex flex-col flex-1">
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-slate-500">Current bid</p>
              <p className="font-semibold">{currency(lot.currentBid)}</p>
            </div>
            <div>
              <p className="text-slate-500">Buy now</p>
              <p className="font-semibold">{currency(lot.buyNow)}</p>
            </div>
            <div>
              <p className="text-slate-500">MSRP</p>
              <p className="font-semibold line-through text-slate-400">{currency(lot.msrp)}</p>
            </div>
          </div>

          {/* Savings callout */}
          <div className="rounded-xl bg-emerald-50 text-emerald-700 text-sm px-3 py-2 flex items-center justify-between">
            <span>{savings}% below MSRP at current bid</span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className={`flex items-center gap-2 ${isEnded ? "text-slate-400" : lot.endsIn < 300 ? "text-red-600 font-medium" : "text-slate-600"}`}>
                <Clock3 className="h-4 w-4" />
                {isEnded ? "Auction ended" : `Ends in ${formatCountdown(lot.endsIn)}`}
              </div>
              <div className="text-slate-600">{lot.bidders} bidders</div>
            </div>
            <Progress value={urgency} className="h-2" />
          </div>

          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Stock: {lot.inventory} units</span>
            <span>You save: {currency(lot.msrp - lot.currentBid)}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-auto">
            <Button
              className="rounded-2xl"
              disabled={isEnded || hasBid}
              onClick={() => onBid(lot.id)}
            >
              {hasBid ? (
                <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4" />Bid placed</span>
              ) : "Place bid"}
            </Button>
            <Button
              variant="outline"
              className="rounded-2xl"
              disabled={isEnded}
              onClick={() => onBuyNow(lot.id)}
            >
              Buy now
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function EmptyState({ query, onClear }) {
  return (
    <div className="col-span-full flex flex-col items-center justify-center py-16 text-slate-400">
      <Search className="h-10 w-10 mb-3 opacity-40" />
      <p className="text-lg font-medium">No lots match &ldquo;{query}&rdquo;</p>
      <button onClick={onClear} className="mt-3 text-sm underline underline-offset-2 hover:text-slate-600">
        Clear search
      </button>
    </div>
  );
}

// ─── Seller form ───────────────────────────────────────────────────────────────

const EMPTY_FORM = { name: "", brand: "", startBid: "", buyNow: "", inventory: "", duration: "", category: "" };

function SellerDashboard() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [launched, setLaunched] = useState(false);

  function set(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function validate() {
    const e = {};
    if (!form.name.trim())      e.name = true;
    if (!form.brand.trim())     e.brand = true;
    if (!form.startBid)         e.startBid = true;
    if (!form.buyNow)           e.buyNow = true;
    if (!form.inventory)        e.inventory = true;
    if (!form.duration)         e.duration = true;
    if (!form.category)         e.category = true;
    return e;
  }

  function handleLaunch() {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setLaunched(true);
    setTimeout(() => { setLaunched(false); setForm(EMPTY_FORM); }, 2500);
  }

  const inputCls = (field) =>
    `rounded-2xl ${errors[field] ? "border-red-400 focus-visible:ring-red-300" : ""}`;

  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <Card className="rounded-2xl border-0 shadow-sm lg:col-span-2">
        <CardHeader>
          <CardTitle>Quick-list a new auction</CardTitle>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Input className={inputCls("name")}    placeholder="Product name *"       value={form.name}      onChange={set("name")} />
            {errors.name    && <p className="text-xs text-red-500 pl-1">Required</p>}
          </div>
          <div className="space-y-1">
            <Input className={inputCls("brand")}   placeholder="Brand *"              value={form.brand}     onChange={set("brand")} />
            {errors.brand   && <p className="text-xs text-red-500 pl-1">Required</p>}
          </div>
          <div className="space-y-1">
            <Input className={inputCls("startBid")} placeholder="Starting bid ($) *"  value={form.startBid}  onChange={set("startBid")} type="number" min="0" />
            {errors.startBid && <p className="text-xs text-red-500 pl-1">Required</p>}
          </div>
          <div className="space-y-1">
            <Input className={inputCls("buyNow")}  placeholder="Buy now price ($) *"  value={form.buyNow}    onChange={set("buyNow")} type="number" min="0" />
            {errors.buyNow  && <p className="text-xs text-red-500 pl-1">Required</p>}
          </div>
          <div className="space-y-1">
            <Input className={inputCls("inventory")} placeholder="Inventory qty *"    value={form.inventory} onChange={set("inventory")} type="number" min="1" />
            {errors.inventory && <p className="text-xs text-red-500 pl-1">Required</p>}
          </div>
          <div className="space-y-1">
            <Select value={form.duration} onValueChange={(v) => setForm((f) => ({ ...f, duration: v }))}>
              <SelectTrigger className={`rounded-2xl ${errors.duration ? "border-red-400" : ""}`}>
                <SelectValue placeholder="Auction duration *" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="15m">15 minutes</SelectItem>
                <SelectItem value="30m">30 minutes</SelectItem>
                <SelectItem value="1h">1 hour</SelectItem>
                <SelectItem value="3h">3 hours</SelectItem>
                <SelectItem value="24h">24 hours</SelectItem>
              </SelectContent>
            </Select>
            {errors.duration && <p className="text-xs text-red-500 pl-1">Required</p>}
          </div>
          <div className="space-y-1 md:col-span-2">
            <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
              <SelectTrigger className={`rounded-2xl ${errors.category ? "border-red-400" : ""}`}>
                <SelectValue placeholder="Category *" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Own Brand">Own Brand (Sparked)</SelectItem>
                <SelectItem value="Wholesale">Wholesale</SelectItem>
              </SelectContent>
            </Select>
            {errors.category && <p className="text-xs text-red-500 pl-1">Required</p>}
          </div>

          <div className="md:col-span-2 flex gap-3 items-center">
            <Button className="rounded-2xl" onClick={handleLaunch} disabled={launched}>
              {launched ? <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4" />Launched!</span> : "Launch auction"}
            </Button>
            <Button variant="outline" className="rounded-2xl" onClick={() => { setForm(EMPTY_FORM); setErrors({}); }}>
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-0 shadow-sm">
        <CardHeader><CardTitle>Seller tools</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-600">
          {[
            [Store,       "Connect wholesale catalogs"],
            [ShoppingCart,"Sync Shopify checkout"],
            [Bell,        "Outbid + ending soon alerts"],
            [Package,     "Track inventory by SKU"],
          ].map(([Icon, label]) => (
            <button
              key={label}
              className="flex items-center gap-2 w-full text-left rounded-xl px-3 py-2 hover:bg-slate-50 transition-colors"
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

// ─── My Supplements ────────────────────────────────────────────────────────────

const SUPP_TYPES = [
  "Pre-workout", "Protein", "Vitamin", "Mineral", "Amino Acid",
  "Fat Burner", "Creatine", "Greens / Superfoods", "Sleep / Recovery", "Other",
];

const EMPTY_SUPP = {
  name: "", brand: "", type: "", servingSize: "", servingsPerContainer: "",
  servingsLeft: "", expiryDate: "", cost: "", notes: "",
};

function ServingsBar({ total, left }) {
  const pct = total > 0 ? Math.min(100, Math.round((left / total) * 100)) : 0;
  const color = pct > 50 ? "bg-emerald-500" : pct > 20 ? "bg-amber-400" : "bg-red-400";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-slate-500">
        <span>{left} / {total} servings left</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function SupplementCard({ supp, onEdit, onDelete }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.2 }}>
      <Card className="rounded-2xl border-0 shadow-sm overflow-hidden h-full flex flex-col">
        <div className="p-4 bg-gradient-to-br from-violet-50 to-slate-100 flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-violet-100 text-violet-700 text-xs px-2.5 py-0.5 mb-2">
              {supp.type || "Supplement"}
            </span>
            <h3 className="font-semibold leading-tight">{supp.name}</h3>
            <p className="text-sm text-slate-500 mt-0.5">{supp.brand}</p>
          </div>
          <div className="flex gap-1 shrink-0">
            <button onClick={() => onEdit(supp)} className="p-1.5 rounded-xl hover:bg-white/70 text-slate-400 hover:text-slate-700 transition-colors">
              <PencilLine className="h-4 w-4" />
            </button>
            <button onClick={() => onDelete(supp.id)} className="p-1.5 rounded-xl hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <CardContent className="p-4 space-y-3 flex flex-col flex-1">
          {supp.servingsPerContainer && supp.servingsLeft !== "" && (
            <ServingsBar total={Number(supp.servingsPerContainer)} left={Number(supp.servingsLeft)} />
          )}

          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {supp.servingSize && (
              <div><p className="text-slate-400 text-xs">Serving size</p><p className="font-medium">{supp.servingSize}</p></div>
            )}
            {supp.cost && (
              <div><p className="text-slate-400 text-xs">Cost paid</p><p className="font-medium">{currency(supp.cost)}</p></div>
            )}
            {supp.expiryDate && (
              <div className="col-span-2">
                <p className="text-slate-400 text-xs">Expires</p>
                <p className="font-medium">{new Date(supp.expiryDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
              </div>
            )}
          </div>

          {supp.notes && (
            <p className="text-sm text-slate-500 border-t pt-3 mt-auto">{supp.notes}</p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function MySupplements() {
  const [supplements, setSupplements] = useState([]);
  const [form, setForm]               = useState(EMPTY_SUPP);
  const [errors, setErrors]           = useState({});
  const [editingId, setEditingId]     = useState(null);
  const [showForm, setShowForm]       = useState(false);
  const formRef                       = useRef(null);

  function field(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function validate() {
    const e = {};
    if (!form.name.trim())  e.name = true;
    if (!form.brand.trim()) e.brand = true;
    return e;
  }

  function openAdd() {
    setForm(EMPTY_SUPP);
    setErrors({});
    setEditingId(null);
    setShowForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  function openEdit(supp) {
    setForm({ ...supp });
    setErrors({});
    setEditingId(supp.id);
    setShowForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  function handleSave() {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    if (editingId !== null) {
      setSupplements((prev) => prev.map((s) => s.id === editingId ? { ...form, id: editingId } : s));
    } else {
      setSupplements((prev) => [...prev, { ...form, id: Date.now() }]);
    }
    setForm(EMPTY_SUPP);
    setErrors({});
    setEditingId(null);
    setShowForm(false);
  }

  function handleDelete(id) {
    setSupplements((prev) => prev.filter((s) => s.id !== id));
    if (editingId === id) { setShowForm(false); setEditingId(null); }
  }

  const inputCls = (key) =>
    `rounded-2xl ${errors[key] ? "border-red-400 focus-visible:ring-red-300" : ""}`;

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">My Supplements</h2>
          <p className="text-sm text-slate-500">{supplements.length} supplement{supplements.length !== 1 ? "s" : ""} tracked</p>
        </div>
        <Button className="rounded-2xl gap-1.5" onClick={openAdd}>
          <Plus className="h-4 w-4" />Add supplement
        </Button>
      </div>

      {/* Add / Edit form */}
      <AnimatePresence>
        {showForm && (
          <motion.div ref={formRef} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
            <Card className="rounded-2xl border-0 shadow-sm">
              <CardHeader>
                <CardTitle>{editingId !== null ? "Edit supplement" : "Add a supplement"}</CardTitle>
              </CardHeader>
              <CardContent className="grid md:grid-cols-2 gap-4">

                {/* Name */}
                <div className="space-y-1">
                  <label className="text-sm font-medium">Product name *</label>
                  <Input className={inputCls("name")} placeholder="e.g. Ashwagandha 60ct" value={form.name} onChange={field("name")} />
                  {errors.name && <p className="text-xs text-red-500">Required</p>}
                </div>

                {/* Brand */}
                <div className="space-y-1">
                  <label className="text-sm font-medium">Brand *</label>
                  <Input className={inputCls("brand")} placeholder="e.g. Sparked" value={form.brand} onChange={field("brand")} />
                  {errors.brand && <p className="text-xs text-red-500">Required</p>}
                </div>

                {/* Type */}
                <div className="space-y-1">
                  <label className="text-sm font-medium">Type</label>
                  <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                    <SelectTrigger className="rounded-2xl"><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>
                      {SUPP_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                {/* Serving size */}
                <div className="space-y-1">
                  <label className="text-sm font-medium">Serving size</label>
                  <Input className="rounded-2xl" placeholder="e.g. 2 capsules / 30g" value={form.servingSize} onChange={field("servingSize")} />
                </div>

                {/* Servings per container */}
                <div className="space-y-1">
                  <label className="text-sm font-medium">Servings per container</label>
                  <Input className="rounded-2xl" type="number" min="1" placeholder="e.g. 60" value={form.servingsPerContainer} onChange={field("servingsPerContainer")} />
                </div>

                {/* Servings left */}
                <div className="space-y-1">
                  <label className="text-sm font-medium">Servings remaining</label>
                  <Input className="rounded-2xl" type="number" min="0" placeholder="e.g. 42" value={form.servingsLeft} onChange={field("servingsLeft")} />
                </div>

                {/* Expiry */}
                <div className="space-y-1">
                  <label className="text-sm font-medium">Expiry date</label>
                  <Input className="rounded-2xl" type="date" value={form.expiryDate} onChange={field("expiryDate")} />
                </div>

                {/* Cost */}
                <div className="space-y-1">
                  <label className="text-sm font-medium">Cost paid ($)</label>
                  <Input className="rounded-2xl" type="number" min="0" step="0.01" placeholder="e.g. 24.99" value={form.cost} onChange={field("cost")} />
                </div>

                {/* Notes */}
                <div className="space-y-1 md:col-span-2">
                  <label className="text-sm font-medium">Notes / goals</label>
                  <Textarea className="rounded-2xl resize-none" rows={3} placeholder="e.g. Taking for sleep quality, 1 at night before bed" value={form.notes} onChange={field("notes")} />
                </div>

                <div className="md:col-span-2 flex gap-3">
                  <Button className="rounded-2xl" onClick={handleSave}>
                    {editingId !== null ? "Save changes" : "Add supplement"}
                  </Button>
                  <Button variant="outline" className="rounded-2xl" onClick={() => { setShowForm(false); setErrors({}); }}>
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cards grid */}
      {supplements.length === 0 && !showForm ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 rounded-2xl border-2 border-dashed border-slate-200">
          <Pill className="h-10 w-10 mb-3 opacity-30" />
          <p className="text-base font-medium">No supplements added yet</p>
          <p className="text-sm mt-1">Click &ldquo;Add supplement&rdquo; to start tracking your stack.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <AnimatePresence>
            {supplements.map((supp) => (
              <SupplementCard key={supp.id} supp={supp} onEdit={openEdit} onDelete={handleDelete} />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

// ─── Main app ──────────────────────────────────────────────────────────────────

export default function SparkedAuctionApp() {
  const [query, setQuery]       = useState("");
  const [tab, setTab]           = useState("market");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortBy, setSortBy]     = useState("ending");
  const [lots, setLots]         = useState(INITIAL_LOTS);
  const [bids, setBids]         = useState(new Set());
  const searchRef               = useRef(null);

  // Tick down all countdowns every second
  useEffect(() => {
    const id = setInterval(() => {
      setLots((prev) =>
        prev.map((lot) => ({
          ...lot,
          endsIn: Math.max(0, lot.endsIn - 1),
          status: lot.endsIn - 1 <= 0 ? "Ended" : lot.endsIn - 1 < 300 ? "Ending Soon" : lot.status === "Ending Soon" ? "Live" : lot.status,
        }))
      );
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // "/" key focuses search
  useEffect(() => {
    function handler(e) {
      if (e.key === "/" && document.activeElement !== searchRef.current) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const handleBid = useCallback((id) => {
    setBids((prev) => new Set(prev).add(id));
    setLots((prev) =>
      prev.map((lot) =>
        lot.id === id ? { ...lot, currentBid: lot.currentBid + 1, bidders: lot.bidders + 1 } : lot
      )
    );
  }, []);

  const handleBuyNow = useCallback((id) => {
    setBids((prev) => new Set(prev).add(id));
  }, []);

  const filteredLots = useMemo(() => {
    let result = lots.filter((lot) => {
      const matchesQuery = `${lot.name} ${lot.brand} ${lot.category}`
        .toLowerCase()
        .includes(query.toLowerCase());
      const matchesCategory = categoryFilter === "All" || lot.category === categoryFilter;
      return matchesQuery && matchesCategory;
    });

    if (sortBy === "ending")    result = [...result].sort((a, b) => a.endsIn - b.endsIn);
    if (sortBy === "bids")      result = [...result].sort((a, b) => b.bidders - a.bidders);
    if (sortBy === "savings")   result = [...result].sort((a, b) => savingsPercent(b.msrp, b.currentBid) - savingsPercent(a.msrp, a.currentBid));

    return result;
  }, [lots, query, categoryFilter, sortBy]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="max-w-7xl mx-auto px-4 py-6 md:px-6 lg:px-8">

        {/* Hero */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <div className="rounded-3xl bg-gradient-to-r from-slate-900 to-slate-700 text-white p-6 md:p-8 shadow-lg">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="rounded-full bg-white/15 text-white text-xs px-3 py-1">Sparked + Super Sells</span>
                  <span className="rounded-full bg-white/15 text-white text-xs px-3 py-1">Live Auction Marketplace</span>
                </div>
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">
                  Move wholesale inventory fast and auction your own supplements live.
                </h1>
                <p className="text-slate-300 mt-3 text-sm md:text-base">
                  A hybrid auction house for Sparked products and top wholesale brands — live bidding, buy now pricing, inventory control, and quick checkout.
                </p>
              </div>

              <div className="w-full lg:w-[360px] rounded-3xl bg-white text-slate-900 p-4 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm text-slate-500">Today's live sales</p>
                    <p className="text-3xl font-semibold">$2,480</p>
                  </div>
                  <div className="rounded-2xl p-3 bg-slate-100"><Gavel className="h-5 w-5" /></div>
                </div>
                <div className="space-y-2 text-sm divide-y divide-slate-100">
                  {[
                    ["Auctions running", "24"],
                    ["Orders ready to ship", "11"],
                    ["Best category", "Pre-workout"],
                  ].map(([label, val]) => (
                    <div key={label} className="flex justify-between pt-2 first:pt-0">
                      <span className="text-slate-500">{label}</span>
                      <span className="font-semibold">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard icon={Flame}      label="Hot auctions"       value="8"     sub="Most bid-on lots right now" />
          <StatCard icon={Package}    label="Inventory loaded"   value="227"   sub="Across wholesale and Sparked SKUs" />
          <StatCard icon={Trophy}     label="Top margin"         value="61%"   sub="Best current savings spread" />
          <StatCard icon={TrendingUp} label="Conversion"         value="12.4%" sub="View to bid rate today" />
        </div>

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab} className="space-y-6">
          <TabsList className="rounded-2xl p-1 h-auto w-full lg:w-auto">
            <TabsTrigger value="market"  className="rounded-xl">Marketplace</TabsTrigger>
            <TabsTrigger value="seller"  className="rounded-xl">Seller dashboard</TabsTrigger>
            <TabsTrigger value="orders"  className="rounded-xl">Orders</TabsTrigger>
            <TabsTrigger value="my-supplements" className="rounded-xl">My Supplements</TabsTrigger>
          </TabsList>

          {/* ── Marketplace ── */}
          <TabsContent value="market" className="space-y-4">
            {/* Filters row */}
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 flex-wrap">
                {["All", "Own Brand", "Wholesale"].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                      categoryFilter === cat
                        ? "bg-slate-900 text-white"
                        : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 items-center">
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="rounded-2xl w-[160px] bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ending">Ending soonest</SelectItem>
                    <SelectItem value="bids">Most bids</SelectItem>
                    <SelectItem value="savings">Best savings</SelectItem>
                  </SelectContent>
                </Select>

                <div className="relative">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    ref={searchRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder='Search… (press "/")'
                    className="pl-9 rounded-2xl bg-white w-[220px]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              <AnimatePresence>
                {filteredLots.length === 0 ? (
                  <EmptyState query={query} onClear={() => { setQuery(""); setCategoryFilter("All"); }} />
                ) : (
                  filteredLots.map((lot) => (
                    <LotCard
                      key={lot.id}
                      lot={lot}
                      hasBid={bids.has(lot.id)}
                      onBid={handleBid}
                      onBuyNow={handleBuyNow}
                    />
                  ))
                )}
              </AnimatePresence>
            </div>
          </TabsContent>

          {/* ── Seller dashboard ── */}
          <TabsContent value="seller">
            <SellerDashboard />
          </TabsContent>

          {/* ── My Supplements ── */}
          <TabsContent value="my-supplements">
            <MySupplements />
          </TabsContent>

          {/* ── Orders ── */}
          <TabsContent value="orders">
            <Card className="rounded-2xl border-0 shadow-sm">
              <CardHeader><CardTitle>Recent auction orders</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {ORDERS.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-2xl border p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                    >
                      <div>
                        <p className="font-medium">{order.item}</p>
                        <p className="text-sm text-slate-500">Order {order.id} · Buyer: {order.buyer}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${ORDER_STATE_CONFIG[order.state] ?? "bg-slate-100 text-slate-600"}`}>
                          {order.state}
                        </span>
                        <p className="font-semibold">{currency(order.amount)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
