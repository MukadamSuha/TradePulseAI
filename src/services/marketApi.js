/**
 * Free real-time market data service in Indian Rupees (INR).
 * - Crypto: CoinGecko Free Public API with vs_currency=inr (no key required)
 * - Stocks: Finnhub Free API converted to INR via live USD->INR exchange rate
 */

const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

export const DEFAULT_ASSETS = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin", type: "crypto" },
  { id: "ethereum", symbol: "ETH", name: "Ethereum", type: "crypto" },
  { id: "solana", symbol: "SOL", name: "Solana", type: "crypto" },
  { id: "AAPL", symbol: "AAPL", name: "Apple Inc.", type: "stock" },
  { id: "NVDA", symbol: "NVDA", name: "NVIDIA Corp.", type: "stock" },
  { id: "TSLA", symbol: "TSLA", name: "Tesla Inc.", type: "stock" },
];

export async function fetchUsdToInrRate() {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!res.ok) throw new Error("FX API error");
    const data = await res.json();
    return data.rates?.INR || 85.5;
  } catch {
    return 85.5; // Fallback USD -> INR rate
  }
}

export async function fetchCryptoMarkets() {
  const ids = DEFAULT_ASSETS.filter((a) => a.type === "crypto")
    .map((a) => a.id)
    .join(",");
  try {
    const res = await fetch(
      `${COINGECKO_BASE}/coins/markets?vs_currency=inr&ids=${ids}&order=market_cap_desc&sparkline=true&price_change_percentage=24h`
    );
    if (!res.ok) throw new Error("CoinGecko rate limit or error");
    const data = await res.json();
    return data.map((coin) => ({
      id: coin.id,
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      type: "crypto",
      price: coin.current_price,
      changePercent: coin.price_change_percentage_24h || 0,
      high24h: coin.high_24h,
      low24h: coin.low_24h,
      volume: coin.total_volume,
      history: (coin.sparkline_in_7d?.price || []).slice(-60).map((p, idx) => ({
        time: `${idx}h`,
        price: Number(p.toFixed(2)),
      })),
    }));
  } catch (err) {
    console.warn("Using fallback crypto data:", err.message);
    return null;
  }
}

export async function fetchStockQuote(symbol, displayName = null, usdToInr = 85.5) {
  const apiKey = import.meta.env.VITE_FINNHUB_API_KEY;
  if (!apiKey || apiKey === "your_finnhub_api_key_here") {
    return generateMockStock(symbol, displayName, usdToInr);
  }
  try {
    const res = await fetch(
      `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${apiKey}`
    );
    if (!res.ok) throw new Error("Finnhub error");
    const q = await res.json();
    if (!q.c) return generateMockStock(symbol, displayName, usdToInr);

    const priceInr = Number((q.c * usdToInr).toFixed(2));
    return {
      id: symbol.toUpperCase(),
      symbol: symbol.toUpperCase(),
      name:
        displayName ||
        DEFAULT_ASSETS.find((a) => a.symbol === symbol.toUpperCase())?.name ||
        symbol.toUpperCase(),
      type: "stock",
      price: priceInr,
      changePercent: q.dp || 0,
      high24h: Number(((q.h || q.c) * usdToInr).toFixed(2)),
      low24h: Number(((q.l || q.c) * usdToInr).toFixed(2)),
      volume: 0,
      history: generatePriceSeries(priceInr, 60, 0.012),
      live: true,
    };
  } catch {
    return generateMockStock(symbol, displayName, usdToInr);
  }
}

export async function searchAndFetchStock(query) {
  const cleanQuery = query.trim();
  if (!cleanQuery) return null;

  const usdToInr = await fetchUsdToInrRate();
  const apiKey = import.meta.env.VITE_FINNHUB_API_KEY;
  if (!apiKey || apiKey === "your_finnhub_api_key_here") {
    const sym = cleanQuery.toUpperCase().replace(/[^A-Z0-9.]/g, "").slice(0, 6) || "STOCK";
    return generateMockStock(sym, cleanQuery, usdToInr);
  }

  try {
    const searchRes = await fetch(
      `https://finnhub.io/api/v1/search?q=${encodeURIComponent(cleanQuery)}&token=${apiKey}`
    );
    if (!searchRes.ok) throw new Error("Search failed");
    const searchData = await searchRes.json();

    const bestMatch =
      searchData.result?.find((r) => r.type === "Common Stock" && !r.symbol.includes(".")) ||
      searchData.result?.[0];

    const symbol = bestMatch?.symbol || cleanQuery.toUpperCase();
    const name = bestMatch?.description || cleanQuery.toUpperCase();

    return await fetchStockQuote(symbol, name, usdToInr);
  } catch {
    return generateMockStock(cleanQuery.toUpperCase(), cleanQuery, usdToInr);
  }
}

function generatePriceSeries(endPrice, points = 60, volatility = 0.015) {
  const series = [];
  let price = endPrice * (1 - (Math.random() - 0.5) * 0.08);
  for (let i = 0; i < points; i++) {
    const change = (Math.random() - 0.48) * volatility;
    price = price * (1 + change);
    series.push({
      time: `T-${points - i}`,
      price: Number(price.toFixed(2)),
    });
  }
  series[series.length - 1].price = Number(endPrice.toFixed(2));
  return series;
}

function generateMockStock(symbol, customName = null, usdToInr = 85.5) {
  const basePricesUsd = { AAPL: 232.5, NVDA: 138.2, TSLA: 342.8, MSFT: 425.1, GOOGL: 185.4 };
  const upper = symbol.toUpperCase();
  const baseUsd = basePricesUsd[upper] || Number((80 + Math.random() * 250).toFixed(2));
  const baseInr = Number((baseUsd * usdToInr).toFixed(2));
  const changePercent = Number(((Math.random() - 0.48) * 4.5).toFixed(2));
  return {
    id: upper,
    symbol: upper,
    name:
      customName ||
      DEFAULT_ASSETS.find((a) => a.symbol === upper)?.name ||
      upper,
    type: "stock",
    price: baseInr,
    changePercent,
    high24h: Number((baseInr * 1.02).toFixed(2)),
    low24h: Number((baseInr * 0.98).toFixed(2)),
    volume: 0,
    history: generatePriceSeries(baseInr, 60, 0.013),
    live: false,
  };
}
