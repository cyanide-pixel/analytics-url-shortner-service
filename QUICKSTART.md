# 🚀 Quick Start Guide

Get your Stock Predictor Platform running in 3 minutes!

## Step 1: Install Dependencies (1 minute)

```bash
npm install
```

This installs:
- Express.js (web server)
- Yahoo Finance 2 (stock data)
- Technical indicators library
- SQLite database
- And more...

## Step 2: Start the Server (10 seconds)

```bash
npm start
```

You should see:
```
╔═══════════════════════════════════════════════════════╗
║     📈 Stock Predictor Platform Started 🚀           ║
╠═══════════════════════════════════════════════════════╣
║  Server: http://localhost:4000                        ║
║  Environment: development                             ║
║  Database: SQLite (./stock_data.db)                   ║
╚═══════════════════════════════════════════════════════╝
```

## Step 3: Open in Browser (5 seconds)

Visit: **http://localhost:4000**

## Your First Analysis (30 seconds)

1. **Enter a stock symbol**: Type `AAPL` (Apple Inc.)
2. **Select period**: Choose `3 Months`
3. **Click Analyze**: Wait 2-3 seconds
4. **View results**: See recommendation, confidence, and reasons!

## Example Stocks to Try

- **AAPL** - Apple Inc.
- **TSLA** - Tesla
- **MSFT** - Microsoft
- **GOOGL** - Alphabet (Google)
- **AMZN** - Amazon
- **NVDA** - NVIDIA
- **META** - Meta (Facebook)
- **NFLX** - Netflix

## What You'll See

✅ **BUY/SELL Recommendation** - Clear action signal  
✅ **Confidence Score** - How sure the algorithm is  
✅ **Target Price** - Predicted future price  
✅ **Risk Level** - Volatility assessment  
✅ **Technical Scores** - Individual factor ratings  
✅ **Analysis Reasons** - Why this recommendation  
✅ **Price Predictions** - 7-day forecast  

## Troubleshooting

### "Address already in use"
Port 4000 is taken. Edit `config.js`:
```javascript
PORT: 5000  // Change to any available port
```

### "Cannot find module"
Dependencies not installed:
```bash
rm -rf node_modules
npm install
```

### "Stock not found"
- Check if symbol is correct
- Try searching first (search bar in UI)
- Use uppercase (AAPL, not aapl)

### Slow Analysis
First analysis can take 5-10 seconds (fetching data).  
Subsequent analyses are cached and much faster!

## Next Steps

📖 **Read full documentation**: `README.md`  
🎯 **View top picks**: Click "Top Picks" tab  
⭐ **Create watchlist**: Add your favorite stocks  
📊 **Check history**: See past analyses  

## Need Help?

1. Check `README.md` for detailed documentation
2. Look at API examples in the API section
3. Review configuration options in `config.js`

**Happy Investing! 📈💰**

(Remember: This is for educational purposes only, not financial advice!)

