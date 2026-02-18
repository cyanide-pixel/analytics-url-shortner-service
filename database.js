const Database = require('better-sqlite3');
const config = require('./config');
const path = require('path');

let db;

/**
 * Initialize database with schema
 */
function initDatabase() {
  try {
    db = new Database(config.DB_PATH);
    
    // Enable WAL mode for better concurrency
    db.pragma('journal_mode = WAL');
    
    // Create tables
    db.exec(`
      CREATE TABLE IF NOT EXISTS stocks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        symbol TEXT UNIQUE NOT NULL,
        name TEXT,
        sector TEXT,
        industry TEXT,
        last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
        current_price REAL,
        previous_close REAL,
        market_cap REAL
      );
      
      CREATE TABLE IF NOT EXISTS stock_prices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        symbol TEXT NOT NULL,
        date DATE NOT NULL,
        open REAL NOT NULL,
        high REAL NOT NULL,
        low REAL NOT NULL,
        close REAL NOT NULL,
        volume INTEGER NOT NULL,
        adjusted_close REAL,
        UNIQUE(symbol, date)
      );
      
      CREATE TABLE IF NOT EXISTS analysis_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        symbol TEXT NOT NULL,
        analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        recommendation TEXT NOT NULL,
        confidence_score REAL NOT NULL,
        target_price REAL,
        risk_level TEXT,
        technical_score REAL,
        momentum_score REAL,
        volume_score REAL,
        trend_score REAL,
        indicators JSON,
        reasons JSON
      );
      
      CREATE TABLE IF NOT EXISTS predictions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        symbol TEXT NOT NULL,
        predicted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        prediction_date DATE NOT NULL,
        predicted_price REAL NOT NULL,
        confidence REAL NOT NULL,
        actual_price REAL,
        accuracy REAL
      );
      
      CREATE TABLE IF NOT EXISTS watchlist (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        symbol TEXT UNIQUE NOT NULL,
        added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        notes TEXT
      );
    `);
    
    // Create indexes
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_stock_prices_symbol ON stock_prices(symbol);
      CREATE INDEX IF NOT EXISTS idx_stock_prices_date ON stock_prices(date);
      CREATE INDEX IF NOT EXISTS idx_analysis_symbol ON analysis_results(symbol);
      CREATE INDEX IF NOT EXISTS idx_analysis_date ON analysis_results(analyzed_at);
      CREATE INDEX IF NOT EXISTS idx_predictions_symbol ON predictions(symbol);
    `);
    
    console.log('✅ Database initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Database initialization error:', error);
    throw error;
  }
}

/**
 * Database operations
 */
const dbOperations = {
  // Stock operations
  addStock: (symbol, data) => {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO stocks (symbol, name, sector, industry, current_price, previous_close, market_cap, last_updated)
      VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    return stmt.run(symbol, data.name, data.sector, data.industry, data.currentPrice, data.previousClose, data.marketCap);
  },
  
  getStock: (symbol) => {
    return db.prepare('SELECT * FROM stocks WHERE symbol = ?').get(symbol);
  },
  
  getAllStocks: () => {
    return db.prepare('SELECT * FROM stocks ORDER BY symbol').all();
  },
  
  // Price data operations
  addPriceData: (symbol, priceData) => {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO stock_prices (symbol, date, open, high, low, close, volume, adjusted_close)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const insert = db.transaction((data) => {
      for (const price of data) {
        stmt.run(symbol, price.date, price.open, price.high, price.low, price.close, price.volume, price.adjustedClose);
      }
    });
    
    return insert(priceData);
  },
  
  getPriceData: (symbol, days = 90) => {
    return db.prepare(`
      SELECT * FROM stock_prices 
      WHERE symbol = ? 
      ORDER BY date DESC 
      LIMIT ?
    `).all(symbol, days);
  },
  
  getLatestPrice: (symbol) => {
    return db.prepare(`
      SELECT * FROM stock_prices 
      WHERE symbol = ? 
      ORDER BY date DESC 
      LIMIT 1
    `).get(symbol);
  },
  
  // Analysis operations
  saveAnalysis: (symbol, analysis) => {
    const stmt = db.prepare(`
      INSERT INTO analysis_results 
      (symbol, recommendation, confidence_score, target_price, risk_level, 
       technical_score, momentum_score, volume_score, trend_score, indicators, reasons)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      symbol,
      analysis.recommendation,
      analysis.confidenceScore,
      analysis.targetPrice,
      analysis.riskLevel,
      analysis.scores.technical,
      analysis.scores.momentum,
      analysis.scores.volume,
      analysis.scores.trend,
      JSON.stringify(analysis.indicators),
      JSON.stringify(analysis.reasons)
    );
  },
  
  getLatestAnalysis: (symbol) => {
    const result = db.prepare(`
      SELECT * FROM analysis_results 
      WHERE symbol = ? 
      ORDER BY analyzed_at DESC 
      LIMIT 1
    `).get(symbol);
    
    if (result) {
      result.indicators = JSON.parse(result.indicators);
      result.reasons = JSON.parse(result.reasons);
    }
    return result;
  },
  
  getAllAnalyses: (limit = 50) => {
    const results = db.prepare(`
      SELECT * FROM analysis_results 
      ORDER BY analyzed_at DESC 
      LIMIT ?
    `).all(limit);
    
    return results.map(r => ({
      ...r,
      indicators: JSON.parse(r.indicators),
      reasons: JSON.parse(r.reasons)
    }));
  },
  
  // Prediction operations
  savePrediction: (symbol, predictions) => {
    const stmt = db.prepare(`
      INSERT INTO predictions (symbol, prediction_date, predicted_price, confidence)
      VALUES (?, ?, ?, ?)
    `);
    
    const insert = db.transaction((data) => {
      for (const pred of data) {
        stmt.run(symbol, pred.date, pred.price, pred.confidence);
      }
    });
    
    return insert(predictions);
  },
  
  getPredictions: (symbol) => {
    return db.prepare(`
      SELECT * FROM predictions 
      WHERE symbol = ? 
      ORDER BY prediction_date ASC
    `).all(symbol);
  },
  
  // Watchlist operations
  addToWatchlist: (symbol, notes = '') => {
    const stmt = db.prepare('INSERT OR IGNORE INTO watchlist (symbol, notes) VALUES (?, ?)');
    return stmt.run(symbol, notes);
  },
  
  removeFromWatchlist: (symbol) => {
    return db.prepare('DELETE FROM watchlist WHERE symbol = ?').run(symbol);
  },
  
  getWatchlist: () => {
    return db.prepare('SELECT * FROM watchlist ORDER BY added_at DESC').all();
  },
  
  // Statistics
  getStats: () => {
    const totalStocks = db.prepare('SELECT COUNT(*) as count FROM stocks').get().count;
    const totalAnalyses = db.prepare('SELECT COUNT(*) as count FROM analysis_results').get().count;
    const buyRecommendations = db.prepare(`
      SELECT COUNT(*) as count FROM analysis_results 
      WHERE recommendation = 'BUY' 
      AND analyzed_at > datetime('now', '-1 day')
    `).get().count;
    
    return {
      totalStocks,
      totalAnalyses,
      buyRecommendations
    };
  }
};

module.exports = {
  initDatabase,
  dbOperations,
  getDb: () => db
};

