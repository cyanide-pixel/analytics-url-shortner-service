const yahooFinance = require('yahoo-finance2').default;
const axios = require('axios');

/**
 * Fetch stock data from Yahoo Finance
 */
async function fetchStockData(symbol, period = '3mo') {
  try {
    // Get historical data
    const endDate = new Date();
    const startDate = new Date();
    
    switch(period) {
      case '1mo': startDate.setMonth(startDate.getMonth() - 1); break;
      case '3mo': startDate.setMonth(startDate.getMonth() - 3); break;
      case '6mo': startDate.setMonth(startDate.getMonth() - 6); break;
      case '1y': startDate.setFullYear(startDate.getFullYear() - 1); break;
      default: startDate.setMonth(startDate.getMonth() - 3);
    }
    
    const historicalData = await yahooFinance.historical(symbol, {
      period1: startDate,
      period2: endDate,
      interval: '1d'
    });
    
    // Get quote data
    const quote = await yahooFinance.quote(symbol);
    
    return {
      symbol: symbol.toUpperCase(),
      name: quote.longName || quote.shortName || symbol,
      sector: quote.sector || 'Unknown',
      industry: quote.industry || 'Unknown',
      currentPrice: quote.regularMarketPrice,
      previousClose: quote.regularMarketPreviousClose,
      marketCap: quote.marketCap,
      historicalData: historicalData.map(d => ({
        date: d.date.toISOString().split('T')[0],
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
        volume: d.volume,
        adjustedClose: d.adjClose
      }))
    };
  } catch (error) {
    console.error(`Error fetching data for ${symbol}:`, error.message);
    throw new Error(`Failed to fetch data for ${symbol}`);
  }
}

/**
 * Fetch multiple stocks
 */
async function fetchMultipleStocks(symbols, period = '3mo') {
  const results = [];
  const errors = [];
  
  for (const symbol of symbols) {
    try {
      const data = await fetchStockData(symbol, period);
      results.push(data);
      // Add delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      errors.push({ symbol, error: error.message });
    }
  }
  
  return { results, errors };
}

/**
 * Search for stocks by keyword
 */
async function searchStocks(query) {
  try {
    const searchResults = await yahooFinance.search(query);
    return searchResults.quotes.slice(0, 10).map(q => ({
      symbol: q.symbol,
      name: q.longname || q.shortname,
      type: q.quoteType,
      exchange: q.exchange
    }));
  } catch (error) {
    console.error('Error searching stocks:', error.message);
    return [];
  }
}

module.exports = {
  fetchStockData,
  fetchMultipleStocks,
  searchStocks
};

