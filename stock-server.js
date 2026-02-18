const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const config = require('./config');
const { initDatabase, dbOperations } = require('./database');
const { fetchStockData, fetchMultipleStocks, searchStocks } = require('./stock-data');
const { analyzeStock, generatePredictions } = require('./analyzer');

// Initialize Express app
const app = express();

// Middleware
app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Initialize database
initDatabase().catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});

// Cache for stock data (to avoid hitting API limits)
const cache = new Map();
const CACHE_TTL = config.CACHE_DURATION_MINUTES * 60 * 1000;

function getCachedData(key) {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  return null;
}

function setCachedData(key, data) {
  cache.set(key, { data, timestamp: Date.now() });
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * POST /api/analyze
 * Analyze a stock and generate recommendation
 */
app.post('/api/analyze', async (req, res) => {
  try {
    const { symbol, period = '3mo' } = req.body;
    
    if (!symbol) {
      return res.status(400).json({ success: false, error: 'Stock symbol is required' });
    }
    
    const upperSymbol = symbol.toUpperCase();
    const cacheKey = `${upperSymbol}_${period}`;
    
    // Check cache first
    let stockData = getCachedData(cacheKey);
    
    if (!stockData) {
      // Fetch fresh data
      stockData = await fetchStockData(upperSymbol, period);
      setCachedData(cacheKey, stockData);
      
      // Save to database
      dbOperations.addStock(upperSymbol, stockData);
      dbOperations.addPriceData(upperSymbol, stockData.historicalData);
    }
    
    // Analyze the stock
    const analysis = analyzeStock(stockData);
    
    // Generate predictions
    const predictions = generatePredictions(stockData, config.PREDICTION_DAYS);
    
    // Save analysis to database
    dbOperations.saveAnalysis(upperSymbol, analysis);
    dbOperations.savePrediction(upperSymbol, predictions);
    
    res.json({
      success: true,
      data: {
        ...analysis,
        predictions
      }
    });
    
  } catch (error) {
    console.error('Error analyzing stock:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to analyze stock'
    });
  }
});

/**
 * GET /api/stock/:symbol
 * Get stock information and latest analysis
 */
app.get('/api/stock/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const upperSymbol = symbol.toUpperCase();
    
    // Get from database
    const stock = dbOperations.getStock(upperSymbol);
    const analysis = dbOperations.getLatestAnalysis(upperSymbol);
    const predictions = dbOperations.getPredictions(upperSymbol);
    
    if (!stock) {
      return res.status(404).json({
        success: false,
        error: 'Stock not found. Please analyze it first.'
      });
    }
    
    res.json({
      success: true,
      data: {
        stock,
        analysis,
        predictions
      }
    });
    
  } catch (error) {
    console.error('Error getting stock:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * POST /api/analyze-multiple
 * Analyze multiple stocks
 */
app.post('/api/analyze-multiple', async (req, res) => {
  try {
    const { symbols, period = '3mo' } = req.body;
    
    if (!symbols || !Array.isArray(symbols)) {
      return res.status(400).json({
        success: false,
        error: 'Symbols array is required'
      });
    }
    
    const results = [];
    const errors = [];
    
    for (const symbol of symbols) {
      try {
        const upperSymbol = symbol.toUpperCase();
        const stockData = await fetchStockData(upperSymbol, period);
        const analysis = analyzeStock(stockData);
        
        dbOperations.addStock(upperSymbol, stockData);
        dbOperations.addPriceData(upperSymbol, stockData.historicalData);
        dbOperations.saveAnalysis(upperSymbol, analysis);
        
        results.push({
          symbol: upperSymbol,
          recommendation: analysis.recommendation,
          confidence: analysis.confidenceScore,
          currentPrice: stockData.currentPrice,
          targetPrice: analysis.targetPrice
        });
        
        // Delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        errors.push({ symbol, error: error.message });
      }
    }
    
    res.json({
      success: true,
      data: { results, errors }
    });
    
  } catch (error) {
    console.error('Error analyzing multiple stocks:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * GET /api/search
 * Search for stocks
 */
app.get('/api/search', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ success: false, error: 'Search query is required' });
    }
    
    const results = await searchStocks(q);
    res.json({ success: true, data: results });
    
  } catch (error) {
    console.error('Error searching stocks:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * GET /api/recommendations
 * Get top buy recommendations
 */
app.get('/api/recommendations', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const analyses = dbOperations.getAllAnalyses(100);
    
    // Filter buy recommendations with high confidence
    const buyRecommendations = analyses
      .filter(a => ['BUY', 'STRONG BUY'].includes(a.recommendation))
      .filter(a => a.confidence_score >= config.CONFIDENCE_THRESHOLD)
      .sort((a, b) => b.confidence_score - a.confidence_score)
      .slice(0, limit);
    
    res.json({ success: true, data: buyRecommendations });
    
  } catch (error) {
    console.error('Error getting recommendations:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * GET /api/history
 * Get analysis history
 */
app.get('/api/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const analyses = dbOperations.getAllAnalyses(limit);
    
    res.json({ success: true, data: analyses });
    
  } catch (error) {
    console.error('Error getting history:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * POST /api/watchlist
 * Add stock to watchlist
 */
app.post('/api/watchlist', async (req, res) => {
  try {
    const { symbol, notes = '' } = req.body;
    
    if (!symbol) {
      return res.status(400).json({ success: false, error: 'Symbol is required' });
    }
    
    dbOperations.addToWatchlist(symbol.toUpperCase(), notes);
    res.json({ success: true, message: 'Added to watchlist' });
    
  } catch (error) {
    console.error('Error adding to watchlist:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * DELETE /api/watchlist/:symbol
 * Remove from watchlist
 */
app.delete('/api/watchlist/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    dbOperations.removeFromWatchlist(symbol.toUpperCase());
    res.json({ success: true, message: 'Removed from watchlist' });
    
  } catch (error) {
    console.error('Error removing from watchlist:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * GET /api/watchlist
 * Get watchlist
 */
app.get('/api/watchlist', async (req, res) => {
  try {
    const watchlist = dbOperations.getWatchlist();
    res.json({ success: true, data: watchlist });
    
  } catch (error) {
    console.error('Error getting watchlist:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * GET /api/dashboard
 * Get dashboard statistics
 */
app.get('/api/dashboard', async (req, res) => {
  try {
    const stats = dbOperations.getStats();
    res.json({ success: true, data: stats });
    
  } catch (error) {
    console.error('Error getting dashboard stats:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ success: false, error: 'Endpoint not found' });
});

// Serve index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
const server = app.listen(config.PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║     📈 Stock Predictor Platform Started 🚀           ║
╠═══════════════════════════════════════════════════════╣
║  Server: http://${config.HOST}:${config.PORT}                        ║
║  Environment: ${process.env.NODE_ENV || 'development'}                              ║
║  Database: SQLite (${config.DB_PATH})                    ║
╚═══════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});

module.exports = app;

