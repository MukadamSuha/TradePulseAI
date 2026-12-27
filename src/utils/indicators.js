/**
 * Deterministic technical analysis indicators used to generate
 * Buy / Hold / Sell composite signals.
 */

export function calculateSMA(prices, period) {
  if (prices.length < period) return null;
  const slice = prices.slice(prices.length - period);
  const sum = slice.reduce((acc, val) => acc + val, 0);
  return sum / period;
}

export function calculateEMA(prices, period) {
  if (prices.length < period) return null;
  const k = 2 / (period + 1);
  let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < prices.length; i++) {
    ema = prices[i] * k + ema * (1 - k);
  }
  return ema;
}

export function calculateRSI(prices, period = 14) {
  if (prices.length <= period) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    const gain = diff >= 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function generateAISignal(priceHistory, changePercent = 0) {
  const prices = priceHistory.map((p) => p.price);
  const currentPrice = prices[prices.length - 1] || 0;
  const rsi = calculateRSI(prices, 14);
  const sma20 = calculateSMA(prices, 20) || currentPrice;
  const sma50 = calculateSMA(prices, Math.min(50, prices.length)) || currentPrice;
  const ema12 = calculateEMA(prices, 12) || currentPrice;
  const ema26 = calculateEMA(prices, Math.min(26, prices.length)) || currentPrice;
  const macd = ema12 - ema26;

  let score = 0;
  const reasons = [];

  // 1. RSI scoring
  if (rsi < 30) {
    score += 35;
    reasons.push(`RSI is ${rsi.toFixed(1)} (oversold zone), indicating potential upward bounce.`);
  } else if (rsi < 45) {
    score += 15;
    reasons.push(`RSI is ${rsi.toFixed(1)}, leaning toward undervalued territory.`);
  } else if (rsi > 70) {
    score -= 35;
    reasons.push(`RSI is ${rsi.toFixed(1)} (overbought zone), signaling pullback risk.`);
  } else if (rsi > 58) {
    score -= 10;
    reasons.push(`RSI is ${rsi.toFixed(1)}, approaching upper momentum threshold.`);
  } else {
    reasons.push(`RSI is ${rsi.toFixed(1)} (neutral momentum).`);
  }

  // 2. Trend (SMA crossover) scoring
  if (sma20 > sma50) {
    score += 25;
    reasons.push(`Short-term SMA(20) is above SMA(50), confirming an uptrend.`);
  } else if (sma20 < sma50) {
    score -= 25;
    reasons.push(`Short-term SMA(20) is below SMA(50), indicating downward pressure.`);
  }

  // 3. MACD scoring
  if (macd > 0) {
    score += 20;
    reasons.push(`MACD (${macd.toFixed(2)}) is positive, showing bullish momentum.`);
  } else {
    score -= 20;
    reasons.push(`MACD (${macd.toFixed(2)}) is negative, showing bearish momentum.`);
  }

  // 4. Recent price momentum
  if (changePercent > 1.5) {
    score += 10;
    reasons.push(`Strong positive 24h momentum (+${changePercent.toFixed(2)}%).`);
  } else if (changePercent < -1.5) {
    score -= 10;
    reasons.push(`Weak 24h price action (${changePercent.toFixed(2)}%).`);
  }

  const clampedScore = Math.max(-100, Math.min(100, Math.round(score)));
  const confidence = Math.min(95, Math.max(52, Math.abs(clampedScore) + 42));

  let action = "HOLD";
  if (clampedScore >= 25) action = "BUY";
  else if (clampedScore <= -25) action = "SELL";

  return {
    action,
    score: clampedScore,
    confidence,
    rsi: Number(rsi.toFixed(1)),
    sma20: Number(sma20.toFixed(2)),
    sma50: Number(sma50.toFixed(2)),
    macd: Number(macd.toFixed(2)),
    reasons,
  };
}
