/**
 * Free real-time market data service.
 * - Crypto: CoinGecko Free Public API (NO API key required!)
 * - Stocks: Finnhub Free API (optional VITE_FINNHUB_API_KEY) with realistic live fallback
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

export async function fetchCryptoMarkets() {
  const ids = DEFAULT_ASSETS.filter((a) => a.type === "crypto")
    .map((a) => a.id)
    .join(",");
  try {
    const res = await fetch(
      `${COINGECKO_BASE}/coins/markets?vs_currency=usd&ids=${ids}&order=market_cap_desc&sparkline=true&price_change_percentage=24h`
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

export async function fetchStockQuote(symbol) {
  const apiKey = import.meta.env.VITE_FINNHUB_API_KEY;
  if (!apiKey || apiKey === "your_finnhub_api_key_here") {
    return generateMockStock(symbol);
  }
  try {
    const res = await fetch(
      `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${apiKey}`
    );
    if (!res.ok) throw new Error("Finnhub error");
    const q = await res.json();
    if (!q.c) return generateMockStock(symbol);

    const history = generatePriceSeries(q.c, 60, 0.012);
    return {
      id: symbol,
      symbol,
      name: DEFAULT_ASSETS.find((a) => a.symbol === symbol)?.name || symbol,
      type: "stock",
      price: q.c,
      changePercent: q.dp || 0,
      high24h: q.h || q.c,
      low24h: q.l || q.c,
      volume: 0,
      history,
      live: true,
    };
  } catch {
    return generateMockStock(symbol);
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

function generateMockStock(symbol) {
  const basePrices = { AAPL: 232.5, NVDA: 138.2, TSLA: 342.8 };
  const base = basePrices[symbol] || 150 + Math.random() * 100;
  const changePercent = Number(((Math.random() - 0.48) * 4.5).toFixed(2));
  return {
    id: symbol,
    symbol,
    name: DEFAULT_ASSETS.find((a) => a.symbol === symbol)?.name || symbol,
    type: "stock",
    price: base,
    changePercent,
    high24h: Number((base * 1.02).toFixed(2)),
    low24h: Number((base * 0.98).toFixed(2)),
    volume: 0,
    history: generatePriceSeries(base, 60, 0.013),
    live: false,
  };
}
