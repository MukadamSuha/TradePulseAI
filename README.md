# TradePulse AI — Real-Time Trade Market Analyzer

An interactive **React + Tailwind CSS** dashboard that analyzes real-time crypto and stock prices using free public APIs and generates deterministic **Buy / Hold / Sell** signals backed by technical indicators (RSI, SMA, MACD).

## Features
- **Live Crypto Data (Zero API Key):** Powered by CoinGecko's free public API.
- **Stock Data Support:** Optional free [Finnhub](https://finnhub.io/) API key via `.env`.
- **Deterministic AI Signal Engine:** Calculates RSI(14), SMA(20/50), and MACD to produce a composite score (`-100` to `+100`) and confidence percentage.
- **Explainable Signals:** Plain-English reasoning for every Buy/Hold/Sell recommendation.

## Run Locally
```bash
npm install
npm run dev
```

## Optional: Enable Live Stock Quotes
1. Rename `.env.example` to `.env`.
2. Add your free API key from Finnhub:
   ```env
   VITE_FINNHUB_API_KEY=your_key_here
   ```

## Deploy for Free (Vercel / Netlify)
1. Push this folder to a new GitHub repository.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → Import your GitHub repo.
3. Click **Deploy** (Vite is auto-detected).

*Disclaimer: For educational and portfolio demonstration purposes only. Not financial advice.*
