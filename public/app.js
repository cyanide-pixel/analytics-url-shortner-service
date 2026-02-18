const API_BASE = window.location.origin;
let searchTimeout;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  setupAnalyze();
  setupSearch();
  setupWatchlist();
  loadRecommendations();
  loadHistory();
  loadWatchlist();
});

// Tab Navigation
function setupTabs() {
  const tabs = document.querySelectorAll('.tab');
  const views = document.querySelectorAll('.view');
  
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const viewName = tab.dataset.view;
      
      tabs.forEach(t => t.classList.remove('active'));
      views.forEach(v => v.classList.remove('active'));
      
      tab.classList.add('active');
      document.getElementById(`${viewName}-view`).classList.add('active');
      
      // Load data when switching to view
      if (viewName === 'recommendations') loadRecommendations();
      if (viewName === 'history') loadHistory();
      if (viewName === 'watchlist') loadWatchlist();
    });
  });
}

// Stock Search
function setupSearch() {
  const searchInput = document.getElementById('stock-search');
  const searchResults = document.getElementById('search-results');
  
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    const query = e.target.value.trim();
    
    if (query.length < 1) {
      searchResults.classList.remove('active');
      return;
    }
    
    searchTimeout = setTimeout(() => searchStocks(query), 300);
  });
  
  document.addEventListener('click', (e) => {
    if (!searchResults.contains(e.target) && e.target !== searchInput) {
      searchResults.classList.remove('active');
    }
  });
}

async function searchStocks(query) {
  try {
    const response = await fetch(`${API_BASE}/api/search?q=${encodeURIComponent(query)}`);
    const data = await response.json();
    
    const searchResults = document.getElementById('search-results');
    
    if (data.success && data.data.length > 0) {
      searchResults.innerHTML = data.data.map(stock => `
        <div class="search-result-item" onclick="selectStock('${stock.symbol}')">
          <div class="symbol">${stock.symbol}</div>
          <div class="name">${stock.name || ''} ${stock.exchange ? '(' + stock.exchange + ')' : ''}</div>
        </div>
      `).join('');
      searchResults.classList.add('active');
    } else {
      searchResults.innerHTML = '<div class="search-result-item">No results found</div>';
      searchResults.classList.add('active');
    }
  } catch (error) {
    console.error('Search error:', error);
  }
}

function selectStock(symbol) {
  document.getElementById('stock-symbol').value = symbol;
  document.getElementById('search-results').classList.remove('active');
}

// Analyze Stock
function setupAnalyze() {
  const analyzeBtn = document.getElementById('analyze-btn');
  const symbolInput = document.getElementById('stock-symbol');
  
  analyzeBtn.addEventListener('click', () => analyzeStock());
  symbolInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') analyzeStock();
  });
}

async function analyzeStock() {
  const symbol = document.getElementById('stock-symbol').value.trim().toUpperCase();
  const period = document.getElementById('analysis-period').value;
  
  if (!symbol) {
    alert('Please enter a stock symbol');
    return;
  }
  
  const loading = document.getElementById('loading');
  const result = document.getElementById('analysis-result');
  const analyzeBtn = document.getElementById('analyze-btn');
  
  loading.style.display = 'block';
  result.style.display = 'none';
  analyzeBtn.disabled = true;
  
  try {
    const response = await fetch(`${API_BASE}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol, period })
    });
    
    const data = await response.json();
    
    if (data.success) {
      displayAnalysisResult(data.data);
    } else {
      alert(`Error: ${data.error}`);
    }
  } catch (error) {
    console.error('Analysis error:', error);
    alert('Failed to analyze stock. Please try again.');
  } finally {
    loading.style.display = 'none';
    analyzeBtn.disabled = false;
  }
}

function displayAnalysisResult(analysis) {
  const result = document.getElementById('analysis-result');
  const recommendation = analysis.recommendation.toLowerCase().replace(' ', '-');
  
  result.innerHTML = `
    <div class="stock-header">
      <div class="stock-info">
        <h2>${analysis.symbol}</h2>
        <p class="subtitle">${new Date(analysis.analyzedAt).toLocaleString()}</p>
      </div>
      <div class="stock-price">$${analysis.currentPrice.toFixed(2)}</div>
    </div>
    
    <div class="recommendation">
      <span class="recommendation-badge ${recommendation}">${analysis.recommendation}</span>
      <div class="confidence">
        Confidence: ${(analysis.confidenceScore * 100).toFixed(1)}%
        <div class="confidence-bar">
          <div class="confidence-fill" style="width: ${analysis.confidenceScore * 100}%"></div>
        </div>
      </div>
    </div>
    
    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-label">Target Price</div>
        <div class="metric-value">$${analysis.targetPrice.toFixed(2)}</div>
        <span class="metric-badge ${analysis.targetPrice > analysis.currentPrice ? 'badge-success' : 'badge-danger'}">
          ${((analysis.targetPrice - analysis.currentPrice) / analysis.currentPrice * 100).toFixed(1)}%
        </span>
      </div>
      
      <div class="metric-card">
        <div class="metric-label">Risk Level</div>
        <div class="metric-value">${analysis.riskLevel}</div>
      </div>
      
      <div class="metric-card">
        <div class="metric-label">Technical Score</div>
        <div class="metric-value">${analysis.scores.technical.toFixed(0)}/100</div>
        <span class="metric-badge ${getScoreBadgeClass(analysis.scores.technical)}">
          ${getScoreLabel(analysis.scores.technical)}
        </span>
      </div>
      
      <div class="metric-card">
        <div class="metric-label">Momentum Score</div>
        <div class="metric-value">${analysis.scores.momentum.toFixed(0)}/100</div>
        <span class="metric-badge ${getScoreBadgeClass(analysis.scores.momentum)}">
          ${getScoreLabel(analysis.scores.momentum)}
        </span>
      </div>
    </div>
    
    <div class="reasons">
      <h3>📋 Analysis Details</h3>
      ${analysis.reasons.map(reason => `
        <div class="reason-item ${reason.type}">
          <span class="reason-icon">${getReasonIcon(reason.type)}</span>
          <span>${reason.text}</span>
        </div>
      `).join('')}
    </div>
    
    <div class="reasons">
      <h3>🔮 Price Predictions (Next ${analysis.predictions.length} Days)</h3>
      ${analysis.predictions.map(pred => `
        <div class="reason-item positive">
          <span class="reason-icon">📅</span>
          <span>${pred.date}: $${pred.price.toFixed(2)} (Confidence: ${(pred.confidence * 100).toFixed(0)}%)</span>
        </div>
      `).join('')}
    </div>
    
    <button class="btn-primary" onclick="addToWatchlist('${analysis.symbol}')">⭐ Add to Watchlist</button>
  `;
  
  result.style.display = 'block';
  result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function getScoreBadgeClass(score) {
  if (score >= 70) return 'badge-success';
  if (score >= 40) return 'badge-warning';
  return 'badge-danger';
}

function getScoreLabel(score) {
  if (score >= 70) return 'Strong';
  if (score >= 40) return 'Neutral';
  return 'Weak';
}

function getReasonIcon(type) {
  if (type === 'positive') return '✅';
  if (type === 'negative') return '❌';
  if (type === 'warning') return '⚠️';
  return 'ℹ️';
}

// Recommendations
async function loadRecommendations() {
  try {
    const response = await fetch(`${API_BASE}/api/recommendations`);
    const data = await response.json();
    
    const list = document.getElementById('recommendations-list');
    
    if (data.success && data.data.length > 0) {
      list.innerHTML = data.data.map(rec => {
        const recommendation = rec.recommendation.toLowerCase().replace(' ', '-');
        return `
          <div class="recommendation-card">
            <div class="card-header">
              <span class="card-symbol">${rec.symbol}</span>
              <span class="card-badge ${recommendation}">${rec.recommendation}</span>
            </div>
            <div class="card-details">
              <div class="card-detail">
                <span class="card-detail-label">Confidence</span>
                <span class="card-detail-value">${(rec.confidence_score * 100).toFixed(1)}%</span>
              </div>
              <div class="card-detail">
                <span class="card-detail-label">Target Price</span>
                <span class="card-detail-value">$${rec.target_price.toFixed(2)}</span>
              </div>
              <div class="card-detail">
                <span class="card-detail-label">Risk Level</span>
                <span class="card-detail-value">${rec.risk_level}</span>
              </div>
              <div class="card-detail">
                <span class="card-detail-label">Analyzed</span>
                <span class="card-detail-value">${new Date(rec.analyzed_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        `;
      }).join('');
    } else {
      list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📈</div><p class="empty-state-text">No recommendations yet. Analyze some stocks to see top picks!</p></div>';
    }
  } catch (error) {
    console.error('Error loading recommendations:', error);
  }
}

// History
async function loadHistory() {
  try {
    const response = await fetch(`${API_BASE}/api/history`);
    const data = await response.json();
    
    const list = document.getElementById('history-list');
    
    if (data.success && data.data.length > 0) {
      list.innerHTML = data.data.map(item => {
        const recommendation = item.recommendation.toLowerCase().replace(' ', '-');
        return `
          <div class="history-card">
            <div class="card-header">
              <span class="card-symbol">${item.symbol}</span>
              <span class="card-badge ${recommendation}">${item.recommendation}</span>
            </div>
            <div class="card-details">
              <div class="card-detail">
                <span class="card-detail-label">Confidence</span>
                <span class="card-detail-value">${(item.confidence_score * 100).toFixed(1)}%</span>
              </div>
              <div class="card-detail">
                <span class="card-detail-label">Target Price</span>
                <span class="card-detail-value">$${item.target_price.toFixed(2)}</span>
              </div>
              <div class="card-detail">
                <span class="card-detail-label">Analyzed</span>
                <span class="card-detail-value">${new Date(item.analyzed_at).toLocaleString()}</span>
              </div>
            </div>
          </div>
        `;
      }).join('');
    } else {
      list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📊</div><p class="empty-state-text">No analysis history yet.</p></div>';
    }
  } catch (error) {
    console.error('Error loading history:', error);
  }
}

// Watchlist
function setupWatchlist() {
  const addBtn = document.getElementById('add-watchlist-btn');
  const input = document.getElementById('watchlist-symbol');
  
  addBtn.addEventListener('click', () => {
    const symbol = input.value.trim().toUpperCase();
    if (symbol) {
      addToWatchlist(symbol);
      input.value = '';
    }
  });
  
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const symbol = input.value.trim().toUpperCase();
      if (symbol) {
        addToWatchlist(symbol);
        input.value = '';
      }
    }
  });
}

async function addToWatchlist(symbol) {
  try {
    const response = await fetch(`${API_BASE}/api/watchlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol })
    });
    
    const data = await response.json();
    
    if (data.success) {
      loadWatchlist();
      alert(`${symbol} added to watchlist!`);
    }
  } catch (error) {
    console.error('Error adding to watchlist:', error);
  }
}

async function removeFromWatchlist(symbol) {
  if (!confirm(`Remove ${symbol} from watchlist?`)) return;
  
  try {
    const response = await fetch(`${API_BASE}/api/watchlist/${symbol}`, {
      method: 'DELETE'
    });
    
    const data = await response.json();
    
    if (data.success) {
      loadWatchlist();
    }
  } catch (error) {
    console.error('Error removing from watchlist:', error);
  }
}

async function loadWatchlist() {
  try {
    const response = await fetch(`${API_BASE}/api/watchlist`);
    const data = await response.json();
    
    const items = document.getElementById('watchlist-items');
    
    if (data.success && data.data.length > 0) {
      items.innerHTML = data.data.map(item => `
        <div class="watchlist-item">
          <div>
            <span class="symbol">${item.symbol}</span>
            ${item.notes ? `<p style="color: var(--text-muted); margin-top: 5px;">${item.notes}</p>` : ''}
            <p style="color: var(--text-muted); font-size: 0.85rem; margin-top: 5px;">
              Added: ${new Date(item.added_at).toLocaleDateString()}
            </p>
          </div>
          <button class="btn-remove" onclick="removeFromWatchlist('${item.symbol}')">Remove</button>
        </div>
      `).join('');
    } else {
      items.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⭐</div><p class="empty-state-text">Your watchlist is empty.</p></div>';
    }
  } catch (error) {
    console.error('Error loading watchlist:', error);
  }
}

