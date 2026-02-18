require('dotenv').config();

module.exports = {
  // Server
  PORT: process.env.PORT || 4000,
  HOST: process.env.HOST || 'localhost',
  NODE_ENV: process.env.NODE_ENV || 'development',
  
  // Database
  DB_PATH: process.env.DB_PATH || './stock_data.db',
  
  // Analysis
  DEFAULT_ANALYSIS_PERIOD: parseInt(process.env.DEFAULT_ANALYSIS_PERIOD) || 90,
  PREDICTION_DAYS: parseInt(process.env.PREDICTION_DAYS) || 7,
  CONFIDENCE_THRESHOLD: parseFloat(process.env.CONFIDENCE_THRESHOLD) || 0.6,
  
  // Cache
  CACHE_DURATION_MINUTES: parseInt(process.env.CACHE_DURATION_MINUTES) || 15,
  
  // Technical Indicators Settings
  INDICATORS: {
    RSI_PERIOD: 14,
    RSI_OVERSOLD: 30,
    RSI_OVERBOUGHT: 70,
    
    MACD_FAST: 12,
    MACD_SLOW: 26,
    MACD_SIGNAL: 9,
    
    SMA_SHORT: 20,
    SMA_LONG: 50,
    
    EMA_SHORT: 12,
    EMA_LONG: 26,
    
    BOLLINGER_PERIOD: 20,
    BOLLINGER_STD_DEV: 2,
    
    STOCHASTIC_PERIOD: 14,
    STOCHASTIC_K: 3,
    STOCHASTIC_D: 3
  },
  
  // Prediction Weights
  WEIGHTS: {
    TECHNICAL: 0.4,
    TREND: 0.3,
    MOMENTUM: 0.2,
    VOLUME: 0.1
  },
  
  // Risk Levels
  RISK_LEVELS: {
    VERY_LOW: { min: 0, max: 20, label: 'Very Low' },
    LOW: { min: 20, max: 40, label: 'Low' },
    MEDIUM: { min: 40, max: 60, label: 'Medium' },
    HIGH: { min: 60, max: 80, label: 'High' },
    VERY_HIGH: { min: 80, max: 100, label: 'Very High' }
  }
};

