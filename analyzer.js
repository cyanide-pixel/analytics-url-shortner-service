const { getAllIndicators } = require('./indicators');
const config = require('./config');
const stats = require('simple-statistics');

/**
 * Analyze stock and generate recommendation
 */
function analyzeStock(stockData) {
  const { symbol, currentPrice, historicalData } = stockData;
  
  // Get technical indicators
  const indicators = getAllIndicators(historicalData);
  
  // Calculate scores
  const scores = calculateScores(indicators, historicalData);
  
  // Generate recommendation
  const recommendation = generateRecommendation(scores);
  
  // Calculate target price
  const targetPrice = calculateTargetPrice(currentPrice, scores, indicators);
  
  // Determine risk level
  const riskLevel = calculateRiskLevel(indicators, scores);
  
  // Generate reasons
  const reasons = generateReasons(indicators, scores, historicalData);
  
  // Calculate confidence score
  const confidenceScore = calculateConfidenceScore(scores, indicators);
  
  return {
    symbol,
    currentPrice,
    recommendation,
    confidenceScore,
    targetPrice,
    riskLevel,
    scores,
    indicators,
    reasons,
    analyzedAt: new Date().toISOString()
  };
}

/**
 * Calculate individual scores for different aspects
 */
function calculateScores(indicators, historicalData) {
  // Technical score (0-100)
  let technicalScore = 50; // Start neutral
  
  // RSI contribution
  if (indicators.rsi.signal === 'oversold') technicalScore += 15;
  else if (indicators.rsi.signal === 'overbought') technicalScore -= 15;
  
  // MACD contribution
  if (indicators.macd.signal === 'bullish') technicalScore += 10;
  else if (indicators.macd.signal === 'bearish') technicalScore -= 10;
  
  // Moving averages contribution
  if (indicators.movingAverages.signal === 'bullish') technicalScore += 10;
  else if (indicators.movingAverages.signal === 'bearish') technicalScore -= 10;
  
  // Bollinger Bands contribution
  if (indicators.bollingerBands.signal === 'oversold') technicalScore += 10;
  else if (indicators.bollingerBands.signal === 'overbought') technicalScore -= 10;
  
  // Stochastic contribution
  if (indicators.stochastic.signal === 'oversold') technicalScore += 5;
  else if (indicators.stochastic.signal === 'overbought') technicalScore -= 5;
  
  // Momentum score (0-100)
  let momentumScore = 50;
  if (indicators.momentum.signal === 'positive') momentumScore += 30;
  else momentumScore -= 20;
  
  if (indicators.adx.signal === 'strong trend') momentumScore += 20;
  
  // Volume score (0-100)
  let volumeScore = 50;
  if (indicators.volume.trend === 'increasing') {
    volumeScore += Math.min(indicators.volume.ratio * 10, 30);
  } else {
    volumeScore -= 10;
  }
  
  // Trend score (0-100)
  const trendScore = calculateTrendScore(historicalData);
  
  // Normalize scores
  return {
    technical: Math.max(0, Math.min(100, technicalScore)),
    momentum: Math.max(0, Math.min(100, momentumScore)),
    volume: Math.max(0, Math.min(100, volumeScore)),
    trend: trendScore
  };
}

/**
 * Calculate trend score based on price movement
 */
function calculateTrendScore(historicalData) {
  const prices = historicalData.slice(-30).map(p => p.close);
  
  // Linear regression
  const xValues = prices.map((_, i) => i);
  const linearReg = stats.linearRegression([xValues, prices]);
  const slope = linearReg.m;
  
  // Calculate score based on slope
  const percentChange = (slope / prices[0]) * 100 * 30; // 30 days
  
  let score = 50 + (percentChange * 10);
  return Math.max(0, Math.min(100, score));
}

/**
 * Generate recommendation based on scores
 */
function generateRecommendation(scores) {
  const weights = config.WEIGHTS;
  
  const overallScore = 
    (scores.technical * weights.TECHNICAL) +
    (scores.trend * weights.TREND) +
    (scores.momentum * weights.MOMENTUM) +
    (scores.volume * weights.VOLUME);
  
  if (overallScore >= 70) return 'STRONG BUY';
  if (overallScore >= 60) return 'BUY';
  if (overallScore >= 40) return 'HOLD';
  if (overallScore >= 30) return 'SELL';
  return 'STRONG SELL';
}

/**
 * Calculate target price
 */
function calculateTargetPrice(currentPrice, scores, indicators) {
  const overallScore = (
    scores.technical + scores.trend + scores.momentum + scores.volume
  ) / 4;
  
  // Estimate potential gain/loss
  const potentialChange = ((overallScore - 50) / 50) * 0.15; // Max 15% change
  
  const targetPrice = currentPrice * (1 + potentialChange);
  
  return Math.round(targetPrice * 100) / 100;
}

/**
 * Calculate risk level
 */
function calculateRiskLevel(indicators, scores) {
  let riskScore = 50;
  
  // Volatility impact
  if (indicators.volatility.level === 'high') riskScore += 20;
  else if (indicators.volatility.level === 'low') riskScore -= 15;
  
  // Trend strength impact
  if (indicators.adx.signal === 'weak trend') riskScore += 10;
  
  // Score consistency
  const scoreVariance = stats.standardDeviation(Object.values(scores));
  riskScore += scoreVariance / 2;
  
  // Find matching risk level
  for (const [key, level] of Object.entries(config.RISK_LEVELS)) {
    if (riskScore >= level.min && riskScore < level.max) {
      return level.label;
    }
  }
  
  return 'Medium';
}

/**
 * Generate human-readable reasons
 */
function generateReasons(indicators, scores, historicalData) {
  const reasons = [];
  
  // Technical reasons
  if (indicators.rsi.signal === 'oversold') {
    reasons.push({ type: 'positive', text: `RSI at ${indicators.rsi.value.toFixed(2)} indicates oversold conditions` });
  } else if (indicators.rsi.signal === 'overbought') {
    reasons.push({ type: 'negative', text: `RSI at ${indicators.rsi.value.toFixed(2)} indicates overbought conditions` });
  }
  
  // MACD
  if (indicators.macd.signal === 'bullish') {
    reasons.push({ type: 'positive', text: 'MACD shows bullish crossover' });
  } else if (indicators.macd.signal === 'bearish') {
    reasons.push({ type: 'negative', text: 'MACD shows bearish crossover' });
  }
  
  // Moving averages
  if (indicators.movingAverages.signal === 'bullish') {
    reasons.push({ type: 'positive', text: 'Price above key moving averages (bullish trend)' });
  } else {
    reasons.push({ type: 'negative', text: 'Price below key moving averages (bearish trend)' });
  }
  
  // Volume
  if (indicators.volume.trend === 'increasing') {
    reasons.push({ type: 'positive', text: `Volume ${(indicators.volume.ratio * 100).toFixed(0)}% above average` });
  }
  
  // Momentum
  if (indicators.momentum.signal === 'positive') {
    reasons.push({ type: 'positive', text: 'Positive price momentum detected' });
  } else {
    reasons.push({ type: 'negative', text: 'Negative price momentum detected' });
  }
  
  // Support/Resistance
  const { currentPrice, support, resistance } = indicators.supportResistance;
  const distanceToSupport = ((currentPrice - support) / currentPrice) * 100;
  const distanceToResistance = ((resistance - currentPrice) / currentPrice) * 100;
  
  if (distanceToSupport < 5) {
    reasons.push({ type: 'positive', text: `Price near support level ($${support.toFixed(2)})` });
  }
  if (distanceToResistance < 5) {
    reasons.push({ type: 'negative', text: `Price near resistance level ($${resistance.toFixed(2)})` });
  }
  
  // Volatility
  if (indicators.volatility.level === 'high') {
    reasons.push({ type: 'warning', text: `High volatility (${indicators.volatility.value.toFixed(2)}%)` });
  } else if (indicators.volatility.level === 'low') {
    reasons.push({ type: 'positive', text: `Low volatility (${indicators.volatility.value.toFixed(2)}%)` });
  }
  
  return reasons;
}

/**
 * Calculate overall confidence score
 */
function calculateConfidenceScore(scores, indicators) {
  // Check score consistency
  const scoreValues = Object.values(scores);
  const avgScore = stats.mean(scoreValues);
  const scoreStdDev = stats.standardDeviation(scoreValues);
  
  // Higher consistency = higher confidence
  const consistencyScore = Math.max(0, 100 - (scoreStdDev * 2));
  
  // Trend strength adds to confidence
  const trendConfidence = indicators.adx.signal === 'strong trend' ? 20 : 0;
  
  // Volume confirmation
  const volumeConfidence = indicators.volume.trend === 'increasing' ? 10 : 0;
  
  const confidence = (consistencyScore * 0.7) + (trendConfidence * 0.2) + (volumeConfidence * 0.1);
  
  return Math.min(100, Math.max(0, confidence)) / 100;
}

/**
 * Generate price predictions
 */
function generatePredictions(stockData, days = 7) {
  const { currentPrice, historicalData } = stockData;
  const predictions = [];
  
  // Simple prediction based on trend
  const recentPrices = historicalData.slice(-30).map(p => p.close);
  const xValues = recentPrices.map((_, i) => i);
  const linearReg = stats.linearRegression([xValues, recentPrices]);
  
  const dailyChange = linearReg.m;
  
  for (let i = 1; i <= days; i++) {
    const predictedPrice = currentPrice + (dailyChange * i);
    const confidence = Math.max(0.3, 1 - (i * 0.1)); // Confidence decreases with time
    
    const date = new Date();
    date.setDate(date.getDate() + i);
    
    predictions.push({
      date: date.toISOString().split('T')[0],
      price: Math.round(predictedPrice * 100) / 100,
      confidence: Math.round(confidence * 100) / 100
    });
  }
  
  return predictions;
}

module.exports = {
  analyzeStock,
  generatePredictions,
  calculateScores,
  generateRecommendation
};

