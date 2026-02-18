const { 
  RSI, 
  MACD, 
  SMA, 
  EMA, 
  BollingerBands,
  Stochastic,
  ADX
} = require('technicalindicators');
const stats = require('simple-statistics');
const config = require('./config');

/**
 * Calculate RSI (Relative Strength Index)
 */
function calculateRSI(prices, period = config.INDICATORS.RSI_PERIOD) {
  const values = prices.map(p => p.close);
  return RSI.calculate({ values, period });
}

/**
 * Calculate MACD
 */
function calculateMACD(prices) {
  const values = prices.map(p => p.close);
  return MACD.calculate({
    values,
    fastPeriod: config.INDICATORS.MACD_FAST,
    slowPeriod: config.INDICATORS.MACD_SLOW,
    signalPeriod: config.INDICATORS.MACD_SIGNAL,
    SimpleMAOscillator: false,
    SimpleMASignal: false
  });
}

/**
 * Calculate Simple Moving Average
 */
function calculateSMA(prices, period) {
  const values = prices.map(p => p.close);
  return SMA.calculate({ values, period });
}

/**
 * Calculate Exponential Moving Average
 */
function calculateEMA(prices, period) {
  const values = prices.map(p => p.close);
  return EMA.calculate({ values, period });
}

/**
 * Calculate Bollinger Bands
 */
function calculateBollingerBands(prices) {
  const values = prices.map(p => p.close);
  return BollingerBands.calculate({
    values,
    period: config.INDICATORS.BOLLINGER_PERIOD,
    stdDev: config.INDICATORS.BOLLINGER_STD_DEV
  });
}

/**
 * Calculate Stochastic Oscillator
 */
function calculateStochastic(prices) {
  const high = prices.map(p => p.high);
  const low = prices.map(p => p.low);
  const close = prices.map(p => p.close);
  
  return Stochastic.calculate({
    high,
    low,
    close,
    period: config.INDICATORS.STOCHASTIC_PERIOD,
    signalPeriod: config.INDICATORS.STOCHASTIC_K
  });
}

/**
 * Calculate ADX (Average Directional Index) for trend strength
 */
function calculateADX(prices) {
  const high = prices.map(p => p.high);
  const low = prices.map(p => p.low);
  const close = prices.map(p => p.close);
  
  return ADX.calculate({
    high,
    low,
    close,
    period: 14
  });
}

/**
 * Calculate Price Momentum
 */
function calculateMomentum(prices, period = 10) {
  const values = prices.map(p => p.close);
  const momentum = [];
  
  for (let i = period; i < values.length; i++) {
    momentum.push(((values[i] - values[i - period]) / values[i - period]) * 100);
  }
  
  return momentum;
}

/**
 * Calculate Volume Trend
 */
function calculateVolumeTrend(prices, period = 20) {
  const volumes = prices.map(p => p.volume);
  const sma = SMA.calculate({ values: volumes, period });
  
  const currentVolume = volumes[volumes.length - 1];
  const avgVolume = sma[sma.length - 1];
  
  return {
    currentVolume,
    avgVolume,
    ratio: currentVolume / avgVolume,
    trend: currentVolume > avgVolume ? 'increasing' : 'decreasing'
  };
}

/**
 * Calculate Support and Resistance Levels
 */
function calculateSupportResistance(prices, windowSize = 20) {
  const highs = prices.map(p => p.high);
  const lows = prices.map(p => p.low);
  
  const recentHighs = highs.slice(-windowSize);
  const recentLows = lows.slice(-windowSize);
  
  return {
    resistance: Math.max(...recentHighs),
    support: Math.min(...recentLows),
    currentPrice: prices[prices.length - 1].close
  };
}

/**
 * Calculate Volatility (Standard Deviation)
 */
function calculateVolatility(prices, period = 20) {
  const returns = [];
  const closes = prices.map(p => p.close);
  
  for (let i = 1; i < closes.length; i++) {
    returns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
  }
  
  const recentReturns = returns.slice(-period);
  return stats.standardDeviation(recentReturns) * 100;
}

/**
 * Get all technical indicators
 */
function getAllIndicators(prices) {
  // Reverse prices for calculations (oldest first)
  const reversedPrices = [...prices].reverse();
  
  // Calculate all indicators
  const rsi = calculateRSI(reversedPrices);
  const macd = calculateMACD(reversedPrices);
  const smaShort = calculateSMA(reversedPrices, config.INDICATORS.SMA_SHORT);
  const smaLong = calculateSMA(reversedPrices, config.INDICATORS.SMA_LONG);
  const emaShort = calculateEMA(reversedPrices, config.INDICATORS.EMA_SHORT);
  const emaLong = calculateEMA(reversedPrices, config.INDICATORS.EMA_LONG);
  const bollinger = calculateBollingerBands(reversedPrices);
  const stochastic = calculateStochastic(reversedPrices);
  const adx = calculateADX(reversedPrices);
  const momentum = calculateMomentum(reversedPrices);
  const volumeTrend = calculateVolumeTrend(reversedPrices);
  const supportResistance = calculateSupportResistance(reversedPrices);
  const volatility = calculateVolatility(reversedPrices);
  
  // Get latest values
  return {
    rsi: {
      value: rsi[rsi.length - 1],
      signal: rsi[rsi.length - 1] < config.INDICATORS.RSI_OVERSOLD ? 'oversold' :
              rsi[rsi.length - 1] > config.INDICATORS.RSI_OVERBOUGHT ? 'overbought' : 'neutral'
    },
    macd: {
      value: macd[macd.length - 1],
      signal: macd[macd.length - 1]?.MACD > macd[macd.length - 1]?.signal ? 'bullish' : 'bearish'
    },
    movingAverages: {
      sma20: smaShort[smaShort.length - 1],
      sma50: smaLong[smaLong.length - 1],
      ema12: emaShort[emaShort.length - 1],
      ema26: emaLong[emaLong.length - 1],
      signal: smaShort[smaShort.length - 1] > smaLong[smaLong.length - 1] ? 'bullish' : 'bearish'
    },
    bollingerBands: {
      ...bollinger[bollinger.length - 1],
      signal: reversedPrices[reversedPrices.length - 1].close < bollinger[bollinger.length - 1]?.lower ? 'oversold' :
              reversedPrices[reversedPrices.length - 1].close > bollinger[bollinger.length - 1]?.upper ? 'overbought' : 'neutral'
    },
    stochastic: {
      ...stochastic[stochastic.length - 1],
      signal: stochastic[stochastic.length - 1]?.k < 20 ? 'oversold' :
              stochastic[stochastic.length - 1]?.k > 80 ? 'overbought' : 'neutral'
    },
    adx: {
      value: adx[adx.length - 1],
      signal: adx[adx.length - 1]?.adx > 25 ? 'strong trend' : 'weak trend'
    },
    momentum: {
      value: momentum[momentum.length - 1],
      signal: momentum[momentum.length - 1] > 0 ? 'positive' : 'negative'
    },
    volume: volumeTrend,
    supportResistance,
    volatility: {
      value: volatility,
      level: volatility < 1 ? 'low' : volatility < 2 ? 'medium' : 'high'
    }
  };
}

module.exports = {
  calculateRSI,
  calculateMACD,
  calculateSMA,
  calculateEMA,
  calculateBollingerBands,
  calculateStochastic,
  calculateADX,
  calculateMomentum,
  calculateVolumeTrend,
  calculateSupportResistance,
  calculateVolatility,
  getAllIndicators
};

