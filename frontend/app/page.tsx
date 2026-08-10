"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { 
  Search, Filter, RotateCcw, Award, ChevronLeft, ChevronRight, 
  CreditCard, CheckCircle, AlertCircle, X, HelpCircle, TrendingUp, DollarSign
} from "lucide-react";
import { 
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend 
} from "recharts";

// --- Types & Interfaces ---
interface Transaction {
  id: string;
  date: string;
  merchant: string;
  amount: number;
  category: string;
  status: string;
  payment_method: string;
  description: string;
}

interface Reward {
  id: string;
  name: string;
  cost: number;
  description: string;
  category: string;
}

interface CategorySpend {
  category: string;
  amount: number;
  percentage: number;
}

interface MonthlyTrend {
  month: string;
  amount: number;
  count: number;
}

const CATEGORY_COLORS = {
  Food: "#f472b6",         // Pink
  Shopping: "#60a5fa",     // Blue
  Travel: "#34d399",       // Green
  Entertainment: "#c084fc", // Purple
  Utilities: "#fb923c",     // Orange
  Bills: "#a78bfa",         // Violet
  Others: "#94a3b8"         // Slate
};

export default function Dashboard() {
  const [mounted, setMounted] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [coinBalance, setCoinBalance] = useState<number | null>(null);
  
  // Analytics States
  const [categoryData, setCategoryData] = useState<CategorySpend[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyTrend[]>([]);
  
  // API States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filter States
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState("desc");
  
  // Pagination States
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [totalPages, setTotalPages] = useState(1);

  // UI Interactive States
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  const [rewardToRedeem, setRewardToRedeem] = useState<Reward | null>(null);
  const [redeemConfirmOpen, setRedeemConfirmOpen] = useState(false);
  const [payBillOpen, setPayBillOpen] = useState(false);
  
  // Toast Notification State
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Bill Simulator States
  const [billAmount, setBillAmount] = useState("");
  const [billMerchant, setBillMerchant] = useState("HDFC Credit Card");
  const [payingBill, setPayingBill] = useState(false);
  const [redeeming, setRedeeming] = useState(false);

  const API_BASE = "https://digital-card-backend-iule.onrender.com/api";

  // Prevent Next.js hydration issues with Recharts
  useEffect(() => {
    setMounted(true);
  }, []);

  // Show customized toasts
  const showToast = useCallback((message: string, type: "success" | "error") => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ message, type });
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Debounce search merchant query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // reset to page 1 on search change
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Build query parameter string
  const buildQueryParams = useCallback(() => {
    const params = new URLSearchParams();
    params.append("page", page.toString());
    params.append("limit", limit.toString());
    params.append("sort_by", sortBy);
    params.append("sort_order", sortOrder);
    
    if (debouncedSearch) params.append("search", debouncedSearch);
    if (selectedStatus) params.append("status", selectedStatus);
    if (minAmount) params.append("min_amount", minAmount);
    if (maxAmount) params.append("max_amount", maxAmount);
    
    if (startDate) {
      // Append ISO string
      params.append("start_date", new Date(startDate).toISOString());
    }
    if (endDate) {
      params.append("end_date", new Date(endDate).toISOString());
    }
    
    // Append multiple categories
    selectedCategories.forEach(cat => params.append("category", cat));
    
    return params.toString();
  }, [page, limit, sortBy, sortOrder, debouncedSearch, selectedStatus, minAmount, maxAmount, startDate, endDate, selectedCategories]);

  // Fetch core data
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qParams = buildQueryParams();
      
      // Fetch transactions, balance, rewards and analytics in parallel
      const [txnsRes, balanceRes, rewardsRes, catRes, trendRes] = await Promise.all([
        fetch(`${API_BASE}/transactions?${qParams}`),
        fetch(`${API_BASE}/balance`),
        fetch(`${API_BASE}/rewards`),
        fetch(`${API_BASE}/analytics/category-spend?${qParams}`),
        fetch(`${API_BASE}/analytics/monthly-trend?${qParams}`)
      ]);

      if (!txnsRes.ok) throw new Error("Failed to load transactions.");
      if (!balanceRes.ok) throw new Error("Failed to load coin balance.");
      if (!rewardsRes.ok) throw new Error("Failed to load rewards.");
      if (!catRes.ok) throw new Error("Failed to load category analytics.");
      if (!trendRes.ok) throw new Error("Failed to load monthly trend analytics.");

      const txnsData = await txnsRes.json();
      const balanceData = await balanceRes.json();
      const rewardsData = await rewardsRes.json();
      const categoryData = await catRes.json();
      const trendData = await trendRes.json();

      setTransactions(txnsData.items);
      setTotalTransactions(txnsData.total);
      setTotalPages(txnsData.pages);
      setCoinBalance(balanceData.coin_balance);
      setRewards(rewardsData);
      setCategoryData(categoryData);
      setMonthlyData(trendData);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred connecting to the backend services.");
      showToast(err.message || "Backend connection failed. Is the FastAPI server running?", "error");
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams, showToast]);

  // Trigger fetch on query change
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle category slice click to filter table (cross-filtering)
  const handleCategoryChartClick = (data: any) => {
    if (data && data.category) {
      if (selectedCategories.includes(data.category)) {
        // Remove filter if already clicked
        setSelectedCategories([]);
      } else {
        setSelectedCategories([data.category]);
        setPage(1);
      }
    }
  };

  // Clear all filters
  const handleClearFilters = () => {
    setSearch("");
    setSelectedCategories([]);
    setStartDate("");
    setEndDate("");
    setMinAmount("");
    setMaxAmount("");
    setSelectedStatus("");
    setSortBy("date");
    setSortOrder("desc");
    setPage(1);
    showToast("All filters reset successfully", "success");
  };

  // Handle Reward Redemption with optimistic UI update and clean error rollback
  const handleConfirmRedeem = async () => {
    if (!rewardToRedeem || coinBalance === null) return;
    
    // Check local balance first
    if (coinBalance < rewardToRedeem.cost) {
      showToast("Insufficient balance for this reward", "error");
      setRedeemConfirmOpen(false);
      return;
    }
    
    setRedeeming(true);
    const previousBalance = coinBalance;
    
    // Optimistic Update
    setCoinBalance(previousBalance - rewardToRedeem.cost);
    setRedeemConfirmOpen(false);
    
    try {
      const response = await fetch(`${API_BASE}/redeem`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reward_id: rewardToRedeem.id })
      });
      
      const resData = await response.json();
      
      if (!response.ok) {
        throw new Error(resData.detail || "Redemption request failed on server.");
      }
      
      showToast(resData.message || `Successfully redeemed ${rewardToRedeem.name}!`, "success");
      // Sync balance with server response
      setCoinBalance(resData.new_balance);
      setRewardToRedeem(null);
    } catch (err: any) {
      // Rollback on failure
      console.error(err);
      setCoinBalance(previousBalance);
      showToast(err.message || "Failed to process redemption. Balance restored.", "error");
    } finally {
      setRedeeming(false);
    }
  };

  // Handle Bill Payment Simulation
  const handlePayBill = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountVal = parseFloat(billAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      showToast("Please enter a valid payment amount", "error");
      return;
    }

    setPayingBill(true);
    try {
      const response = await fetch(`${API_BASE}/pay-bill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountVal,
          merchant: billMerchant
        })
      });

      const resData = await response.json();

      if (!response.ok) {
        throw new Error(resData.detail || "Failed to process bill payment.");
      }

      showToast(`Bill paid! Earned ${resData.coins_earned} reward coins.`, "success");
      setCoinBalance(resData.new_balance);
      setBillAmount("");
      setPayBillOpen(false);
      
      // Reload database values to update table & charts with new transaction
      fetchData();
    } catch (err: any) {
      console.error(err);
      showToast(err.message || "Bill payment failed.", "error");
    } finally {
      setPayingBill(false);
    }
  };

  // Keyboard accessibility listeners (Escape to close modals)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedTxn(null);
        setRedeemConfirmOpen(false);
        setPayBillOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col gap-8">
      
      {/* Toast Banner */}
      {toast && (
        <div 
          role="alert"
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl transition-all duration-300 transform translate-y-0 border glass-card ${
            toast.type === "success" 
              ? "border-emerald-500/30 text-emerald-400 bg-emerald-950/20" 
              : "border-red-500/30 text-red-400 bg-red-950/20"
          }`}
        >
          {toast.type === "success" ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          <span className="text-sm font-semibold">{toast.message}</span>
          <button 
            aria-label="Dismiss toast"
            onClick={() => setToast(null)} 
            className="ml-4 hover:opacity-80 transition-opacity"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* --- DASHBOARD HEADER --- */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-slate-800/60 pb-8">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight">
            Digital Alpha <span className="gradient-text font-black">AlphaCard</span>
          </h1>
          <p className="text-slate-400 mt-2 text-sm sm:text-base">
            Real-time credit card transactions logs, monthly spend analytics, and coin reward redemptions.
          </p>
        </div>
        
        {/* Coin Balance Card & Bill Button */}
        <div className="flex flex-wrap items-center gap-4 bg-slate-900/50 p-3 rounded-2xl border border-slate-800/80">
          <div className="flex items-center gap-3 px-3">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Award size={22} className="animate-pulse" />
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">Rewards Balance</p>
              <h2 className="text-xl font-black text-amber-400 tracking-wide">
                {coinBalance !== null ? coinBalance.toLocaleString() : "Loading..."}
                <span className="text-xs text-amber-400/80 ml-1 font-semibold">Coins</span>
              </h2>
            </div>
          </div>
          
          <button
            onClick={() => setPayBillOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-[#070b13] bg-gradient-to-r from-violet-400 to-indigo-400 hover:from-violet-500 hover:to-indigo-500 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-lg shadow-indigo-500/15"
          >
            <CreditCard size={16} />
            Pay Card Bill
          </button>
        </div>
      </header>

      {/* --- SPEND ANALYTICS (Charts) --- */}
      <section aria-labelledby="analytics-title" className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <h2 id="analytics-title" className="sr-only">Spend Analytics</h2>
        
        {/* Category Breakdown (Pie Chart) */}
        <div className="glass-card p-6 flex flex-col gap-4">
          <div className="flex justify-between items-center border-b border-slate-800/40 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-200">Category Spend Breakdown</h3>
              <p className="text-xs text-slate-400 mt-0.5">Click a slice to filter transactions by category.</p>
            </div>
            <div className="px-3 py-1 bg-violet-500/10 text-violet-400 text-xs font-semibold rounded-full border border-violet-500/20">
              Interactive
            </div>
          </div>
          <div className="h-64 sm:h-72 w-full flex items-center justify-center">
            {mounted ? (
              categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius="80%"
                      innerRadius="50%"
                      paddingAngle={3}
                      onClick={handleCategoryChartClick}
                      className="cursor-pointer"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={CATEGORY_COLORS[entry.category as keyof typeof CATEGORY_COLORS] || "#94a3b8"}
                          stroke="rgba(7,11,19,0.8)"
                          strokeWidth={2}
                          className="hover:opacity-85 transition-opacity duration-200 focus:outline-none"
                        />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px" }}
                      itemStyle={{ color: "#f8fafc" }}
                      formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, "Spend"]}
                    />
                    <Legend 
                      verticalAlign="bottom" 
                      height={36} 
                      iconType="circle"
                      formatter={(value) => <span className="text-xs text-slate-300 font-semibold">{value}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-slate-400 text-sm flex flex-col items-center gap-2">
                  <TrendingUp size={24} className="opacity-40" />
                  <span>No data matching active filters</span>
                </div>
              )
            ) : (
              <div className="w-8 h-8 border-2 border-slate-700 border-t-indigo-400 rounded-full animate-spin"></div>
            )}
          </div>
        </div>

        {/* Monthly Trend (Bar Chart) */}
        <div className="glass-card p-6 flex flex-col gap-4">
          <div className="flex justify-between items-center border-b border-slate-800/40 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-200">Monthly Spending Trend</h3>
              <p className="text-xs text-slate-400 mt-0.5">Historical spend total by billing month.</p>
            </div>
            <div className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-xs font-semibold rounded-full border border-indigo-500/20">
              Spend (₹)
            </div>
          </div>
          <div className="h-64 sm:h-72 w-full flex items-center justify-center">
            {mounted ? (
              monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <XAxis 
                      dataKey="month" 
                      stroke="#64748b" 
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="#64748b" 
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `₹${value >= 1000 ? (value / 1000).toFixed(0) + "k" : value}`}
                    />
                    <Tooltip 
                      contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px" }}
                      itemStyle={{ color: "#818cf8" }}
                      formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, "Spend"]}
                    />
                    <Bar 
                      dataKey="amount" 
                      fill="url(#colorSpend)" 
                      radius={[4, 4, 0, 0]}
                    >
                      <defs>
                        <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#818cf8" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.1}/>
                        </linearGradient>
                      </defs>
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-slate-400 text-sm flex flex-col items-center gap-2">
                  <TrendingUp size={24} className="opacity-40" />
                  <span>No data matching active filters</span>
                </div>
              )
            ) : (
              <div className="w-8 h-8 border-2 border-slate-700 border-t-indigo-400 rounded-full animate-spin"></div>
            )}
          </div>
        </div>
      </section>

      {/* --- REWARDS CATALOGUE --- */}
      <section aria-labelledby="rewards-title" className="glass-card p-6 flex flex-col gap-6">
        <div className="border-b border-slate-800/40 pb-4">
          <h3 id="rewards-title" className="text-lg font-bold text-slate-200">Redeem Rewards Catalogue</h3>
          <p className="text-xs text-slate-400 mt-0.5">Use your accumulated coins to claim cashbacks and merchant vouchers.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {rewards.map((reward) => {
            const unaffordable = coinBalance !== null && coinBalance < reward.cost;
            return (
              <div 
                key={reward.id} 
                className={`flex flex-col justify-between p-4 rounded-xl border transition-all duration-300 ${
                  unaffordable 
                    ? "bg-slate-950/20 border-slate-900/50 opacity-65" 
                    : "bg-slate-900/30 border-slate-800/70 hover:border-slate-700/80 hover:bg-slate-900/40"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded bg-slate-800/60 text-slate-400 border border-slate-850">
                      {reward.category}
                    </span>
                    <div className="flex items-center gap-0.5 text-xs font-black text-amber-400">
                      <Award size={12} />
                      <span>{reward.cost}</span>
                    </div>
                  </div>
                  <h4 className="font-bold text-sm text-slate-100 mt-3">{reward.name}</h4>
                  <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">{reward.description}</p>
                </div>

                <button
                  disabled={unaffordable || redeeming}
                  onClick={() => {
                    setRewardToRedeem(reward);
                    setRedeemConfirmOpen(true);
                  }}
                  className={`w-full mt-4 py-2 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                    unaffordable
                      ? "bg-slate-800/40 text-slate-500 border border-slate-850 cursor-not-allowed"
                      : "bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500 hover:text-[#070b13] hover:border-transparent active:scale-[0.97]"
                  }`}
                >
                  {unaffordable ? "Locked" : "Redeem"}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* --- TRANSACTIONS DASHBOARD --- */}
      <section aria-labelledby="transactions-title" className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 id="transactions-title" className="text-2xl font-extrabold text-slate-100">Credit Card Transactions</h2>
            <p className="text-xs text-slate-400 mt-0.5">Showing {transactions.length} of {totalTransactions.toLocaleString()} items.</p>
          </div>
          
          {/* Active Filter Badges */}
          {(selectedCategories.length > 0 || selectedStatus || startDate || endDate || minAmount || maxAmount || search) && (
            <button
              onClick={handleClearFilters}
              className="flex items-center gap-1.5 text-xs font-bold text-rose-400 hover:text-rose-300 bg-rose-500/10 px-3.5 py-2 rounded-xl border border-rose-500/20 transition-all cursor-pointer"
            >
              <RotateCcw size={13} />
              Clear Filters
            </button>
          )}
        </div>

        {/* --- SEARCH & FILTERS PANEL --- */}
        <div className="glass-card p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          
          {/* Search Input */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="search-merchant" className="text-xs font-bold text-slate-400 uppercase tracking-wider">Search Merchant</label>
            <div className="relative">
              <Search className="absolute left-3.5 top-3 text-slate-500" size={16} />
              <input
                id="search-merchant"
                type="text"
                placeholder="Starbucks, Uber, Amazon..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#0a0f1d] border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-200"
              />
            </div>
          </div>

          {/* Category Selector */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="filter-category" className="text-xs font-bold text-slate-400 uppercase tracking-wider">Category</label>
            <select
              id="filter-category"
              value={selectedCategories[0] || ""}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedCategories(val ? [val] : []);
                setPage(1);
              }}
              className="w-full bg-[#0a0f1d] border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-200"
            >
              <option value="">All Categories</option>
              {Object.keys(CATEGORY_COLORS).map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Date Range Selector */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Date Range</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                aria-label="Start Date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="bg-[#0a0f1d] border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-300"
              />
              <input
                aria-label="End Date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="bg-[#0a0f1d] border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-300"
              />
            </div>
          </div>

          {/* Amount Range Selector */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Amount Range</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                aria-label="Minimum Amount"
                type="number"
                placeholder="Min ₹"
                value={minAmount}
                onChange={(e) => {
                  setMinAmount(e.target.value);
                  setPage(1);
                }}
                className="bg-[#0a0f1d] border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-300"
              />
              <input
                aria-label="Maximum Amount"
                type="number"
                placeholder="Max ₹"
                value={maxAmount}
                onChange={(e) => {
                  setMaxAmount(e.target.value);
                  setPage(1);
                }}
                className="bg-[#0a0f1d] border border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-300"
              />
            </div>
          </div>

          {/* Status Selector */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="filter-status" className="text-xs font-bold text-slate-400 uppercase tracking-wider">Payment Status</label>
            <select
              id="filter-status"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[#0a0f1d] border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-200"
            >
              <option value="">All Statuses</option>
              <option value="success">Success</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>

        </div>

        {/* --- CUSTOM HAND-BUILT TABLE --- */}
        <div className="custom-table-container">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-10 h-10 border-4 border-slate-800 border-t-indigo-400 rounded-full animate-spin"></div>
              <p className="text-sm text-slate-400 font-medium">Fetching dashboard records...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16 gap-4 text-center px-4">
              <div className="p-3 bg-red-500/10 text-red-400 rounded-2xl border border-red-500/20">
                <AlertCircle size={32} />
              </div>
              <div>
                <h4 className="font-bold text-slate-200">Unable to Connect to Backend Services</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-md leading-relaxed">{error}</p>
              </div>
              <button 
                onClick={fetchData} 
                className="px-5 py-2.5 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer"
              >
                Retry Request
              </button>
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <HelpCircle size={40} className="text-slate-500 opacity-40" />
              <div className="text-center">
                <h4 className="font-bold text-slate-300">No Transactions Found</h4>
                <p className="text-xs text-slate-400 mt-1">Try adjusting your filters or search criteria.</p>
              </div>
            </div>
          ) : (
            <table className="custom-table" role="grid">
              <thead>
                <tr>
                  <th scope="col" className="hide-mobile">Transaction ID</th>
                  <th 
                    scope="col"
                    className="cursor-pointer hover:text-slate-100 transition-colors"
                    onClick={() => {
                      setSortBy("date");
                      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                    }}
                  >
                    Date & Time {sortBy === "date" && (sortOrder === "asc" ? "▲" : "▼")}
                  </th>
                  <th scope="col">Merchant</th>
                  <th 
                    scope="col"
                    className="cursor-pointer hover:text-slate-100 transition-colors text-right"
                    onClick={() => {
                      setSortBy("amount");
                      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                    }}
                  >
                    Amount {sortBy === "amount" && (sortOrder === "asc" ? "▲" : "▼")}
                  </th>
                  <th scope="col" className="hide-tablet">Category</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((txn) => (
                  <tr 
                    key={txn.id} 
                    tabIndex={0}
                    onClick={() => setSelectedTxn(txn)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedTxn(txn); }}
                  >
                    <td className="hide-mobile font-mono text-xs text-slate-400">{txn.id}</td>
                    <td className="text-xs text-slate-300">
                      {new Date(txn.date).toLocaleString(undefined, { 
                        dateStyle: "short", 
                        timeStyle: "short" 
                      })}
                    </td>
                    <td className="font-semibold text-slate-100 text-sm">{txn.merchant}</td>
                    <td className="text-right font-black text-slate-100 text-sm">
                      ₹{txn.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="hide-tablet text-xs">
                      <span className="flex items-center gap-1.5">
                        <span 
                          className="w-2.5 h-2.5 rounded-full inline-block"
                          style={{ backgroundColor: CATEGORY_COLORS[txn.category as keyof typeof CATEGORY_COLORS] || "#94a3b8" }}
                        />
                        {txn.category}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${txn.status}`}>
                        {txn.status}
                      </span>
                    </td>
                    <td className="text-center">
                      <button 
                        aria-label={`View details of transaction at ${txn.merchant}`}
                        className="text-xs font-bold text-indigo-400 hover:underline px-2.5 py-1 rounded bg-indigo-500/5 hover:bg-indigo-500/10 border border-indigo-500/10 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTxn(txn);
                        }}
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* --- PAGINATION CONTROLS --- */}
        {!loading && !error && transactions.length > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-950/20 p-4 rounded-xl border border-slate-900">
            {/* Show Range Info */}
            <span className="text-xs text-slate-400 font-medium">
              Showing page <strong className="text-slate-200">{page}</strong> of <strong className="text-slate-200">{totalPages}</strong> pages
            </span>

            {/* Previous/Next Controls */}
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(p - 1, 1))}
                className="p-2 rounded-lg border border-slate-800 bg-[#0a0f1d] hover:bg-slate-900 text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:hover:bg-[#0a0f1d] disabled:cursor-not-allowed cursor-pointer"
                aria-label="Previous Page"
              >
                <ChevronLeft size={16} />
              </button>
              
              <span className="text-xs px-3 py-1 bg-slate-900/60 rounded-md border border-slate-800 text-slate-300 font-bold">
                {page}
              </span>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                className="p-2 rounded-lg border border-slate-800 bg-[#0a0f1d] hover:bg-slate-900 text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:hover:bg-[#0a0f1d] disabled:cursor-not-allowed cursor-pointer"
                aria-label="Next Page"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Page Size limit selector */}
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <span>Rows per page:</span>
              <select
                aria-label="Rows per page limit"
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-[#0a0f1d] border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>
        )}
      </section>

      {/* --- FOOTER --- */}
      <footer className="text-center text-xs text-slate-500 border-t border-slate-900/60 pt-8 mt-auto flex flex-col gap-2">
        <p>© 2026 Digital Alpha Technologies. Candidate Take-Home Project submission.</p>
        <p className="font-mono opacity-80">Frontend: Next.js (TypeScript) | Backend: FastAPI (Python) | DB: PostgreSQL</p>
      </footer>

      {/* ======================================================== */}
      {/* --- MODAL DRAWER: TRANSACTION DETAILS --- */}
      {/* ======================================================== */}
      {selectedTxn && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm transition-opacity"
          onClick={() => setSelectedTxn(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-txn-title"
        >
          <div 
            className="w-full max-w-lg bg-[#0e1320] border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col gap-5 transform scale-100 transition-transform relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-start border-b border-slate-800 pb-4">
              <div>
                <h3 id="modal-txn-title" className="text-xl font-black text-slate-100">Transaction details</h3>
                <span className="font-mono text-xs text-slate-500 mt-1 block">ID: {selectedTxn.id}</span>
              </div>
              <button 
                onClick={() => setSelectedTxn(null)} 
                className="p-1 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-900/60"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            {/* Details List */}
            <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-sm py-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Merchant</span>
                <span className="font-bold text-slate-100 text-base">{selectedTxn.merchant}</span>
              </div>
              <div className="flex flex-col gap-0.5 text-right">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Amount</span>
                <span className="font-black text-slate-100 text-lg">
                  ₹{selectedTxn.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Category</span>
                <span className="font-semibold text-slate-200 flex items-center gap-1.5 mt-0.5">
                  <span 
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: CATEGORY_COLORS[selectedTxn.category as keyof typeof CATEGORY_COLORS] || "#94a3b8" }}
                  />
                  {selectedTxn.category}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 text-right">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Status</span>
                <span className="mt-0.5">
                  <span className={`badge badge-${selectedTxn.status}`}>
                    {selectedTxn.status}
                  </span>
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Date & Time</span>
                <span className="text-slate-200 font-semibold">{new Date(selectedTxn.date).toLocaleString()}</span>
              </div>
              <div className="flex flex-col gap-0.5 text-right">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Payment Method</span>
                <span className="text-slate-200 font-semibold">{selectedTxn.payment_method}</span>
              </div>
              
              {selectedTxn.description && (
                <div className="col-span-2 flex flex-col gap-0.5 border-t border-slate-850 pt-3 mt-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Description</span>
                  <p className="text-slate-300 leading-relaxed text-xs italic">"{selectedTxn.description}"</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-slate-800 pt-4 flex justify-end">
              <button 
                onClick={() => setSelectedTxn(null)} 
                className="px-6 py-2.5 rounded-xl text-xs font-bold text-[#070b13] bg-slate-200 hover:bg-white active:scale-97 cursor-pointer transition-all"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* --- MODAL DIALOG: CONFIRM REDEEM REWARD --- */}
      {/* ======================================================== */}
      {redeemConfirmOpen && rewardToRedeem && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm transition-opacity"
          onClick={() => setRedeemConfirmOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-redeem-title"
        >
          <div 
            className="w-full max-w-md bg-[#0e1320] border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col gap-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2.5 text-amber-400">
                <Award size={24} />
                <h3 id="modal-redeem-title" className="text-lg font-black tracking-tight">Confirm Reward Redemption</h3>
              </div>
              <button 
                onClick={() => setRedeemConfirmOpen(false)} 
                className="p-1 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-900/60"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="text-sm text-slate-300 leading-relaxed">
              <p>Are you sure you want to redeem your reward coins for:</p>
              <div className="bg-slate-950/45 p-4 rounded-xl border border-slate-850 my-3 flex flex-col gap-1">
                <span className="font-bold text-slate-100 text-base">{rewardToRedeem.name}</span>
                <span className="text-xs text-slate-400">{rewardToRedeem.description}</span>
                <span className="text-xs font-black text-amber-400 mt-2 block">Cost: {rewardToRedeem.cost.toLocaleString()} Coins</span>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                This transaction is instantaneous. Coins will be deducted immediately.
              </p>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
              <button 
                disabled={redeeming}
                onClick={() => setRedeemConfirmOpen(false)} 
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button 
                disabled={redeeming}
                onClick={handleConfirmRedeem}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-[#070b13] bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 transition-all disabled:opacity-50 active:scale-97 cursor-pointer"
              >
                {redeeming ? "Processing..." : "Confirm & Deduct"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* --- MODAL DIALOG: BILL PAYMENT SIMULATOR --- */}
      {/* ======================================================== */}
      {payBillOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm transition-opacity"
          onClick={() => setPayBillOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-bill-title"
        >
          <div 
            className="w-full max-w-md bg-[#0e1320] border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col gap-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2.5 text-violet-400">
                <CreditCard size={24} />
                <h3 id="modal-bill-title" className="text-lg font-black tracking-tight">Pay Credit Card Bill</h3>
              </div>
              <button 
                onClick={() => setPayBillOpen(false)} 
                className="p-1 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-900/60"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePayBill} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="bill-amount" className="text-xs font-bold text-slate-400 uppercase">Payment Amount (₹)</label>
                <input
                  id="bill-amount"
                  type="number"
                  placeholder="e.g. 15000"
                  required
                  min="1"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  className="w-full bg-[#0a0f1d] border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-200"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="bill-merchant" className="text-xs font-bold text-slate-400 uppercase">Credit Card Issuer Bank</label>
                <select
                  id="bill-merchant"
                  value={billMerchant}
                  onChange={(e) => setBillMerchant(e.target.value)}
                  className="w-full bg-[#0a0f1d] border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-200"
                >
                  <option value="HDFC Credit Card">HDFC Bank</option>
                  <option value="ICICI Bank Credit Card">ICICI Bank</option>
                  <option value="SBI Card">SBI Card</option>
                  <option value="Amex Payment">American Express</option>
                  <option value="Axis Credit Card">Axis Bank</option>
                </select>
              </div>

              <div className="p-3 bg-slate-950/45 rounded-xl border border-slate-850 text-xs text-slate-400 leading-normal flex flex-col gap-1">
                <span className="font-bold text-slate-200">Rewards Coins Policy:</span>
                <span>• Earn 1 reward coin per ₹100 spent.</span>
                <span>• Maximum coin earnings capped at 1,000 coins per transaction.</span>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-800 pt-4 mt-2">
                <button 
                  type="button"
                  disabled={payingBill}
                  onClick={() => setPayBillOpen(false)} 
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={payingBill}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-[#070b13] bg-gradient-to-r from-violet-400 to-indigo-400 hover:from-violet-500 hover:to-indigo-500 transition-all disabled:opacity-50 active:scale-97 cursor-pointer"
                >
                  {payingBill ? "Paying..." : "Pay Bill & Earn Coins"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
