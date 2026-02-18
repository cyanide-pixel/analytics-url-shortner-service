# 📈 Stock Predictor - AI-Powered Stock Analysis Platform

![Node.js](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![Status](https://img.shields.io/badge/status-active-success)

> ⚠️ **Disclaimer**: This tool is for **educational purposes only**. Not financial advice. Always do your own research before investing.

## 🌟 Overview

An intelligent stock analysis platform that uses technical indicators, price patterns, and AI algorithms to provide actionable buy/sell recommendations with confidence scores.

![Stock Predictor Demo](https://via.placeholder.com/800x400/1e293b/4f46e5?text=Stock+Predictor+Dashboard)

## ✨ Features

### 📊 Analysis Capabilities
- ✅ **Real-time Stock Data** - Live data from Yahoo Finance
- ✅ **10+ Technical Indicators** - RSI, MACD, Bollinger Bands, Stochastic, ADX, etc.
- ✅ **AI Recommendations** - STRONG BUY, BUY, HOLD, SELL, STRONG SELL
- ✅ **Confidence Scoring** - Transparency in recommendation strength (0-100%)
- ✅ **Price Predictions** - 7-day forward forecasts
- ✅ **Risk Assessment** - 5-level volatility classification
- ✅ **Multi-Factor Analysis** - Technical, Momentum, Volume, Trend scoring

### 🎨 User Interface
- ✅ **Beautiful Dashboard** - Modern dark theme, fully responsive
- ✅ **Stock Search** - Find stocks by name or symbol
- ✅ **Top Recommendations** - High-confidence buy opportunities
- ✅ **Watchlist** - Track your favorite stocks
- ✅ **Analysis History** - Review past recommendations
- ✅ **Mobile Friendly** - Works on all devices

### 🔧 Technical Features
- ✅ **RESTful API** - 10 documented endpoints
- ✅ **SQLite Database** - Fast, embedded database
- ✅ **Smart Caching** - Optimized API usage
- ✅ **Security** - Input validation, SQL injection prevention
- ✅ **Performance** - Sub-second analysis time

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ (Note: Node 25+ has compatibility issues with better-sqlite3)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/stock-predictor.git
cd stock-predictor

# Install dependencies
npm install

# Start the server
npm start
```

### Access the Platform
Open your browser: **http://localhost:4000**

## 📖 Usage

### Analyze a Stock
1. Enter stock symbol (e.g., AAPL, TSLA, MSFT)
2. Select time period (1 month - 1 year)
3. Click "Analyze"
4. Review recommendation and insights

### Example Stocks to Try
- **AAPL** - Apple Inc.
- **TSLA** - Tesla
- **MSFT** - Microsoft
- **GOOGL** - Alphabet (Google)
- **NVDA** - NVIDIA
- **AMZN** - Amazon
- **META** - Meta (Facebook)

## 🧠 How It Works

### Analysis Process
1. **Data Collection** - Fetches historical OHLCV data
2. **Technical Analysis** - Calculates 10+ indicators
3. **Multi-Factor Scoring**:
   - Technical Score (40%)
   - Trend Score (30%)
   - Momentum Score (20%)
   - Volume Score (10%)
4. **Recommendation Engine** - Generates buy/sell signals
5. **Confidence Calculation** - Measures reliability
6. **Price Prediction** - Forecasts next 7 days
7. **Risk Assessment** - Evaluates volatility

### Technical Indicators
- **RSI** - Relative Strength Index (momentum)
- **MACD** - Moving Average Convergence Divergence
- **Bollinger Bands** - Volatility indicator
- **Stochastic Oscillator** - Momentum indicator
- **ADX** - Average Directional Index (trend strength)
- **SMA/EMA** - Moving averages
- **Volume Analysis** - Trading volume trends
- **Support/Resistance** - Key price levels

## 📡 API Documentation

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/analyze` | Analyze a stock |
| GET | `/api/stock/:symbol` | Get stock info |
| GET | `/api/search` | Search stocks |
| GET | `/api/recommendations` | Top buy recommendations |
| GET | `/api/history` | Analysis history |
| POST | `/api/watchlist` | Add to watchlist |
| GET | `/api/watchlist` | Get watchlist |
| DELETE | `/api/watchlist/:symbol` | Remove from watchlist |

### Example Request

```bash
curl -X POST http://localhost:4000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"symbol": "AAPL", "period": "3mo"}'
```

### Example Response

```json
{
  "success": true,
  "data": {
    "symbol": "AAPL",
    "currentPrice": 185.50,
    "recommendation": "BUY",
    "confidenceScore": 0.85,
    "targetPrice": 195.00,
    "riskLevel": "Medium",
    "scores": {
      "technical": 75,
      "momentum": 68,
      "volume": 72,
      "trend": 80
    },
    "predictions": [...]
  }
}
```

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend** | Node.js + Express | Web server |
| **Database** | SQLite3 | Data storage |
| **Data Source** | Yahoo Finance API | Stock data |
| **Indicators** | technicalindicators | TA library |
| **Statistics** | simple-statistics | Math operations |
| **Frontend** | HTML/CSS/JS | User interface |
| **Charts** | Chart.js | Visualization |

## 📁 Project Structure

```
stock-predictor/
├── stock-server.js      # Main Express server
├── config.js            # Configuration
├── database.js          # SQLite operations
├── stock-data.js        # Yahoo Finance integration
├── indicators.js        # Technical indicators
├── analyzer.js          # Analysis engine
├── public/
│   ├── index.html       # Web UI
│   ├── styles.css       # Styling
│   └── app.js           # Frontend logic
├── package.json
└── README.md
```

## ⚙️ Configuration

Edit `config.js` to customize:

```javascript
{
  PORT: 4000,
  DEFAULT_ANALYSIS_PERIOD: 90,
  PREDICTION_DAYS: 7,
  CONFIDENCE_THRESHOLD: 0.6,
  CACHE_DURATION_MINUTES: 15
}
```

## 🐛 Troubleshooting

### Node.js 25+ Compatibility Issue

If you're using Node.js 25+, you may encounter `better-sqlite3` compilation errors.

**Solution 1: Downgrade Node.js**
```bash
nvm install 18
nvm use 18
npm install
```

**Solution 2: Use prebuilt binaries**
```bash
npm install better-sqlite3 --build-from-source=false
```

### Port Already in Use
```bash
# Change port in config.js
PORT: 5000
```

### Module Not Found
```bash
rm -rf node_modules package-lock.json
npm install
```

## 🚢 Deployment

### Heroku
```bash
heroku create
git push heroku main
```

### Docker
```dockerfile
FROM node:18
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 4000
CMD ["npm", "start"]
```

### PM2
```bash
pm2 start stock-server.js --name stock-predictor
```

## 📊 Performance

- ⚡ Analysis Time: < 1 second (cached)
- 💾 Memory Usage: ~50MB
- 🗄️ Database Size: ~10MB per 1000 stocks
- 🌐 API Response: < 100ms (cached)

## 🔐 Security

- Input validation
- SQL injection prevention
- Helmet.js security headers
- CORS configuration
- No authentication required
- Local data storage

## 📈 Future Enhancements

- [ ] User authentication & portfolios
- [ ] Real-time WebSocket updates
- [ ] Advanced ML models (LSTM, Random Forest)
- [ ] Sentiment analysis
- [ ] Backtesting engine
- [ ] Email/SMS alerts
- [ ] More chart types
- [ ] Fundamental analysis

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Arpit Mishra**
- GitHub: [@YOUR_GITHUB_USERNAME](https://github.com/YOUR_GITHUB_USERNAME)

## 🙏 Acknowledgments

- Yahoo Finance for stock data API
- technicalindicators library
- simple-statistics library
- The open-source community

## ⚠️ Legal Disclaimer

This software is provided for educational and informational purposes only. It is not intended as financial, investment, trading, or any other type of advice. The information provided by this tool should not be relied upon for making investment decisions.

**By using this software, you acknowledge:**
- Stock market investments carry risk
- Past performance doesn't guarantee future results
- You should consult with qualified financial advisors
- The creators are not responsible for any financial losses
- This is not a recommendation to buy or sell securities

**USE AT YOUR OWN RISK**

---

Made with ❤️ using Node.js, Express, and AI

⭐ **If you find this project helpful, please give it a star!**
