import React, { useEffect, useState, useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  Search,
  Activity,
  Brain,
  AlertTriangle,
  Plus,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  fetchCryptoMarkets,
  fetchStockQuote,
  fetchUsdToInrRate,
  searchAndFetchStock,
  DEFAULT_ASSETS,
} from "./services/marketApi";
import { generateAISignal } from "./utils/indicators";

const formatINR = (val) =>
  `₹${Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function App() {
  const [assets, setAssets] = useState([]);
  const [selectedId, setSelectedId] = useState("bitcoin");
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadData = async () => {
    setLoading(true);
    const [cryptoData, usdToInr] = await Promise.all([
      fetchCryptoMarkets(),
      fetchUsdToInrRate(),
    ]);
    const stockSymbols = DEFAULT_ASSETS.filter((a) => a.type === "stock").map((a) => a.symbol);
    const stockData = await Promise.all(
      stockSymbols.map((sym) => fetchStockQuote(sym, null, usdToInr))
    );

    const combined = [...(cryptoData || []), ...stockData].map((asset) => ({
      ...asset,
      signal: generateAISignal(asset.history || [], asset.changePercent || 0),
    }));

    setAssets((prev) => {
      const defaultIds = new Set(combined.map((a) => a.id));
      const custom = prev.filter((a) => !defaultIds.has(a.id));
      return [...custom, ...combined];
    });
    setLastUpdated(new Date().toLocaleTimeString());
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleSearchStock = async (e) => {
    e.preventDefault();
    const query = search.trim();
    if (!query) return;

    setSearching(true);
    const result = await searchAndFetchStock(query);
    if (result) {
      const analyzed = {
        ...result,
        signal: generateAISignal(result.history || [], result.changePercent || 0),
      };
      setAssets((prev) => {
        const exists = prev.some((a) => a.id === analyzed.id);
        return exists
          ? prev.map((a) => (a.id === analyzed.id ? analyzed : a))
          : [analyzed, ...prev];
      });
      setSelectedId(analyzed.id);
      setSearch("");
    }
    setSearching(false);
  };

  const filteredAssets = useMemo(() => {
    return assets.filter(
      (a) =>
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.symbol.toLowerCase().includes(search.toLowerCase())
    );
  }, [assets, search]);

  const activeAsset = assets.find((a) => a.id === selectedId) || assets[0];

  const getBadgeStyle = (action) => {
    if (action === "BUY") return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    if (action === "SELL") return "bg-rose-500/15 text-rose-400 border-rose-500/30";
    return "bg-amber-500/15 text-amber-400 border-amber-500/30";
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">TradePulse AI (INR ₹)</h1>
              <p className="text-xs text-slate-400">
                Real-Time Market Analyzer & Signal Engine
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="text-xs text-slate-400 hidden sm:inline">
                Updated: {lastUpdated}
              </span>
            )}
            <button
              onClick={loadData}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Watchlist */}
        <aside className="lg:col-span-4 space-y-4">
          <form onSubmit={handleSearchStock} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Type any stock (e.g. Microsoft, MSFT)..."
                className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={searching || !search.trim()}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium flex items-center gap-1 transition disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {searching ? "..." : "Analyze"}
            </button>
          </form>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-2 space-y-1.5">
            {filteredAssets.map((asset) => {
              const isSelected = activeAsset?.id === asset.id;
              const isPos = asset.changePercent >= 0;
              return (
                <button
                  key={asset.id}
                  onClick={() => setSelectedId(asset.id)}
                  className={`w-full text-left p-3 rounded-xl flex items-center justify-between transition border ${
                    isSelected
                      ? "bg-slate-800/90 border-indigo-500/50"
                      : "bg-transparent border-transparent hover:bg-slate-800/40"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{asset.symbol}</span>
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        {asset.type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 truncate max-w-[140px]">
                      {asset.name}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-sm font-semibold">
                      {formatINR(asset.price)}
                    </div>
                    <div className="flex items-center justify-end gap-2 mt-0.5">
                      <span
                        className={`text-xs ${
                          isPos ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {isPos ? "+" : ""}
                        {asset.changePercent.toFixed(2)}%
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${getBadgeStyle(
                          asset.signal.action
                        )}`}
                      >
                        {asset.signal.action}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Analysis Panel */}
        <section className="lg:col-span-8 space-y-6">
          {activeAsset ? (
            <>
              {/* Hero Quote Card */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-2xl font-bold">{activeAsset.name}</h2>
                      <span className="text-slate-400 font-mono">({activeAsset.symbol})</span>
                    </div>
                    <div className="flex items-baseline gap-3 mt-1">
                      <span className="text-3xl font-bold font-mono">
                        {formatINR(activeAsset.price)}
                      </span>
                      <span
                        className={`text-sm font-semibold flex items-center gap-1 ${
                          activeAsset.changePercent >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {activeAsset.changePercent >= 0 ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                        {activeAsset.changePercent >= 0 ? "+" : ""}
                        {activeAsset.changePercent.toFixed(2)}% (24h)
                      </span>
                    </div>
                  </div>

                  <div
                    className={`px-4 py-2.5 rounded-xl border text-center min-w-[140px] ${getBadgeStyle(
                      activeAsset.signal.action
                    )}`}
                  >
                    <div className="text-[11px] uppercase tracking-wider opacity-80">
                      AI Signal
                    </div>
                    <div className="text-xl font-extrabold flex items-center justify-center gap-1">
                      {activeAsset.signal.action === "BUY" && <TrendingUp className="w-5 h-5" />}
                      {activeAsset.signal.action === "SELL" && <TrendingDown className="w-5 h-5" />}
                      {activeAsset.signal.action === "HOLD" && <Minus className="w-5 h-5" />}
                      {activeAsset.signal.action}
                    </div>
                    <div className="text-xs opacity-90">
                      Confidence: {activeAsset.signal.confidence}%
                    </div>
                  </div>
                </div>

                {/* Price Chart */}
                <div className="h-72 mt-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={activeAsset.history}>
                      <defs>
                        <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                          <stop
                            offset="5%"
                            stopColor={
                              activeAsset.signal.action === "SELL" ? "#f43f5e" : "#10b981"
                            }
                            stopOpacity={0.35}
                          />
                          <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="time" hide />
                      <YAxis
                        domain={["auto", "auto"]}
                        tick={{ fill: "#94a3b8", fontSize: 12 }}
                        width={75}
                        tickFormatter={(v) => `₹${v.toLocaleString("en-IN")}`}
                      />
                      <Tooltip
                        formatter={(value) => [formatINR(value), "Price (INR)"]}
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "8px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="price"
                        stroke={
                          activeAsset.signal.action === "SELL" ? "#f43f5e" : "#10b981"
                        }
                        strokeWidth={2}
                        fill="url(#priceFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Technical Indicators Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                  <p className="text-xs text-slate-400">RSI (14)</p>
                  <p className="text-xl font-bold font-mono mt-1">{activeAsset.signal.rsi}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {activeAsset.signal.rsi < 30
                      ? "Oversold"
                      : activeAsset.signal.rsi > 70
                      ? "Overbought"
                      : "Neutral"}
                  </p>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                  <p className="text-xs text-slate-400">SMA (20)</p>
                  <p className="text-xl font-bold font-mono mt-1">
                    {formatINR(activeAsset.signal.sma20)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Short-term trend</p>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                  <p className="text-xs text-slate-400">MACD</p>
                  <p className="text-xl font-bold font-mono mt-1">{activeAsset.signal.macd}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {activeAsset.signal.macd > 0 ? "Bullish" : "Bearish"}
                  </p>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                  <p className="text-xs text-slate-400">Signal Score</p>
                  <p className="text-xl font-bold font-mono mt-1">
                    {activeAsset.signal.score > 0 ? "+" : ""}
                    {activeAsset.signal.score}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Range: -100 to +100</p>
                </div>
              </div>

              {/* AI Reasoning */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-indigo-400 font-semibold">
                  <Brain className="w-5 h-5" />
                  Why did the AI recommend {activeAsset.signal.action}?
                </div>
                <ul className="space-y-2 text-sm text-slate-300 list-disc pl-5">
                  {activeAsset.signal.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
                <div className="pt-3 border-t border-slate-800 flex items-center gap-2 text-xs text-amber-400/90">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Educational portfolio project only — not financial advice. Always do your own research.
                </div>
              </div>
            </>
          ) : (
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
              Loading real-time market data...
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
