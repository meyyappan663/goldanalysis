/**
 * SonaWise AI - Core Application Engine & Interactive Logic
 * Non-modularized browser script for maximum compatibility across local & web environments.
 */

// Global State
let currentCurrency = 'USD';
const CURRENCY_MAP = {
  USD: { symbol: '$', rate: 1.0 },
  INR: { symbol: '₹', rate: 83.5 },
  AED: { symbol: 'DH ', rate: 3.67 },
  GBP: { symbol: '£', rate: 0.79 }
};

let liveSpot24K_USD = 72.50; // $72.50 per gram 24K base
let lastDeconstructedQuote = null;
let currentUserSession = null;

// Helper to access Services safely
function getAuthService() { return window.AuthService; }
function getQuotesService() { return window.QuotesService; }

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
  if (window.lucide) window.lucide.createIcons();
  
  // Setup Currency Listener
  document.getElementById('curr-select')?.addEventListener('change', (e) => {
    currentCurrency = e.target.value;
    updateCurrencySymbols();
    updateLiveGoldTicker();
    calculateDeconstructedQuote();
    runWealthSimulation();
  });

  // Setup Initial Views
  updateLiveGoldTicker();
  renderJargonCards();
  calculateDeconstructedQuote();
  updateNegotiationScript();
  runWealthSimulation();

  // Fetch Live Gold & INR Forex Rates from Free Secured Endpoints
  fetchLiveGoldRates();

  // Check Auth Status
  await checkUserAuth();
});

// Live Gold Spot Rate & Forex Fetcher
async function fetchLiveGoldRates() {
  try {
    const res = await fetch("https://api.gold-api.com/price/XAU");
    if (res.ok) {
      const data = await res.json();
      if (data && data.price) {
        const pricePerGramUSD = data.price / 31.1034768;
        if (pricePerGramUSD > 30 && pricePerGramUSD < 200) {
          liveSpot24K_USD = pricePerGramUSD;
          updateLiveGoldTicker();
          calculateDeconstructedQuote();
          console.log("⚡ Live Gold Spot Rate Updated:", pricePerGramUSD.toFixed(2), "USD/g");
        }
      }
    }
  } catch (e) {
    console.log("Live gold rate fetch fallback active:", e);
  }

  try {
    const inrRes = await fetch("https://open.er-api.com/v6/latest/USD");
    if (inrRes.ok) {
      const inrData = await inrRes.json();
      if (inrData?.rates?.INR) {
        CURRENCY_MAP.INR.rate = inrData.rates.INR;
        if (inrData?.rates?.AED) CURRENCY_MAP.AED.rate = inrData.rates.AED;
        if (inrData?.rates?.GBP) CURRENCY_MAP.GBP.rate = inrData.rates.GBP;
        updateLiveGoldTicker();
        calculateDeconstructedQuote();
      }
    }
  } catch (e) {
    console.log("Forex rate fetch fallback active:", e);
  }
}

// ════════════════════════════════════════════════
// CURRENCY & TICKER ENGINE
// ════════════════════════════════════════════════
function updateCurrencySymbols() {
  const symbol = CURRENCY_MAP[currentCurrency].symbol;
  document.querySelectorAll('.curr-symbol').forEach(el => {
    el.textContent = symbol;
  });
}

function updateLiveGoldTicker() {
  const rate = CURRENCY_MAP[currentCurrency].rate;
  const symbol = CURRENCY_MAP[currentCurrency].symbol;

  const val24K = (liveSpot24K_USD * rate).toFixed(2);
  const val22K = (liveSpot24K_USD * (22 / 24) * rate).toFixed(2);
  const val18K = (liveSpot24K_USD * (18 / 24) * rate).toFixed(2);

  const el24K = document.getElementById('spot-24k-val');
  const el22K = document.getElementById('spot-22k-val');
  const el18K = document.getElementById('spot-18k-val');
  const spotOverride = document.getElementById('spot-override');

  if (el24K) el24K.textContent = `${symbol}${val24K} /g`;
  if (el22K) el22K.textContent = `${symbol}${val22K} /g`;
  if (el18K) el18K.textContent = `${symbol}${val18K} /g`;

  if (spotOverride && !spotOverride.dataset.userEdited) {
    spotOverride.value = val24K;
  }
}

// ════════════════════════════════════════════════
// NAVIGATION & TAB SWITCHER
// ════════════════════════════════════════════════
window.switchTab = function(tabId) {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });

  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `tab-${tabId}`);
  });

  if (tabId === 'portfolio') {
    loadUserPortfolio();
  }
};

// ════════════════════════════════════════════════
// MODULE 1: INVOICE DECONSTRUCTOR & FAIRNESS CALCULATOR
// ════════════════════════════════════════════════
window.calculateDeconstructedQuote = function() {
  const title = document.getElementById('item-title')?.value || "Gold Estimate";
  const weight = parseFloat(document.getElementById('gold-weight')?.value) || 0;
  const karat = parseInt(document.getElementById('gold-karat')?.value) || 22;
  const spotRate24K = parseFloat(document.getElementById('spot-override')?.value) || 72.50;
  const quotedPrice = parseFloat(document.getElementById('quoted-price')?.value) || 0;
  const makingPct = parseFloat(document.getElementById('making-pct')?.value) || 0;
  const wastagePct = parseFloat(document.getElementById('wastage-pct')?.value) || 0;
  const gstPct = parseFloat(document.getElementById('gst-pct')?.value) || 0;

  if (weight <= 0) return;

  const purityFactor = karat / 24;
  const goldGramRate = spotRate24K * purityFactor;
  const meltValue = weight * goldGramRate;
  
  const makingCost = meltValue * (makingPct / 100);
  const wastageCost = meltValue * (wastagePct / 100);
  const subtotal = meltValue + makingCost + wastageCost;
  const gstCost = subtotal * (gstPct / 100);
  const totalFairPrice = subtotal + gstCost;

  const totalOverheadPct = makingPct + wastagePct;

  // Fairness Score Math
  let fairnessScore = 100;
  if (totalOverheadPct > 15) {
    fairnessScore -= (totalOverheadPct - 15) * 2.5;
  }
  if (quotedPrice > totalFairPrice * 1.05) {
    const diffPct = ((quotedPrice - totalFairPrice) / totalFairPrice) * 100;
    fairnessScore -= diffPct * 1.5;
  }
  fairnessScore = Math.max(15, Math.min(100, Math.round(fairnessScore)));

  let statusClass = 'fair';
  let statusText = '🟢 Highly Fair Quote';
  let tipText = 'This quote aligns well with standard gold melt value and reasonable labor fees.';

  if (fairnessScore < 75 && fairnessScore >= 50) {
    statusClass = 'moderate';
    statusText = '🟡 Moderate Overhead Fees';
    tipText = 'Making charges + wastage exceed 18%. Request the store manager to round off or waive wastage fees.';
  } else if (fairnessScore < 50) {
    statusClass = 'overpriced';
    statusText = '🔴 High Overpriced Flag';
    tipText = 'Significant non-recoverable markup detected. Ask for an itemized breakdown of labor vs gemstone costs before paying.';
  }

  const symbol = CURRENCY_MAP[currentCurrency].symbol;

  lastDeconstructedQuote = {
    title, weight, karat, spotRate: spotRate24K, makingPct, wastagePct, gstPct,
    meltValue, totalQuoted: quotedPrice, fairPrice: totalFairPrice, fairnessScore, currency: currentCurrency
  };

  // Render Badge
  const badgeContainer = document.getElementById('fairness-badge-container');
  if (badgeContainer) {
    badgeContainer.innerHTML = `
      <div class="fairness-score-banner ${statusClass}">
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">Fairness Score</div>
          <div class="score-number">${fairnessScore} / 100</div>
        </div>
        <div style="text-align:right;">
          <div style="font-weight:700; font-size:0.95rem;">${statusText}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${(meltValue / (quotedPrice || 1) * 100).toFixed(1)}% Pure Metal Value</div>
        </div>
      </div>
    `;
  }

  // Render Breakdown List & Bar
  const resultsContainer = document.getElementById('deconstructor-results');
  if (resultsContainer) {
    const meltPct = (meltValue / totalFairPrice) * 100;
    const makingBarPct = (makingCost / totalFairPrice) * 100;
    const wastageBarPct = (wastageCost / totalFairPrice) * 100;
    const gstBarPct = (gstCost / totalFairPrice) * 100;

    resultsContainer.innerHTML = `
      <div class="cost-split-bar">
        <div class="bar-segment bar-gold" style="width: ${meltPct}%" title="Pure Gold: ${meltPct.toFixed(1)}%"></div>
        <div class="bar-segment bar-making" style="width: ${makingBarPct}%" title="Making Fee: ${makingBarPct.toFixed(1)}%"></div>
        <div class="bar-segment bar-wastage" style="width: ${wastageBarPct}%" title="Wastage: ${wastageBarPct.toFixed(1)}%"></div>
        <div class="bar-segment bar-gst" style="width: ${gstBarPct}%" title="GST/Tax: ${gstBarPct.toFixed(1)}%"></div>
      </div>

      <div class="breakdown-list">
        <div class="breakdown-item">
          <span><i class="live-dot" style="background:var(--gold-primary);"></i> Pure Gold Melt Value (${karat}K, ${weight}g)</span>
          <span class="breakdown-val">${symbol}${meltValue.toFixed(2)}</span>
        </div>
        <div class="breakdown-item">
          <span><i class="live-dot" style="background:var(--accent-amber);"></i> Making Charges (${makingPct}%)</span>
          <span class="breakdown-val">${symbol}${makingCost.toFixed(2)}</span>
        </div>
        <div class="breakdown-item">
          <span><i class="live-dot" style="background:#EC4899;"></i> Wastage / VA Fee (${wastagePct}%)</span>
          <span class="breakdown-val">${symbol}${wastageCost.toFixed(2)}</span>
        </div>
        <div class="breakdown-item">
          <span><i class="live-dot" style="background:var(--accent-blue);"></i> GST / Sales Tax (${gstPct}%)</span>
          <span class="breakdown-val">${symbol}${gstCost.toFixed(2)}</span>
        </div>
        <div class="breakdown-item" style="border-top: 2px solid var(--border-color); font-weight:700; padding-top:8px;">
          <span>Recommended Fair Total</span>
          <span class="breakdown-val text-gold">${symbol}${totalFairPrice.toFixed(2)}</span>
        </div>
        <div class="breakdown-item">
          <span>Quoted Store Price</span>
          <span class="breakdown-val" style="color: ${quotedPrice > totalFairPrice * 1.05 ? 'var(--accent-crimson)' : '#FFF'};">
            ${symbol}${quotedPrice.toFixed(2)}
          </span>
        </div>
      </div>

      <div class="negotiation-tip-box">
        <strong>💡 goldanalysis Negotiation Tip:</strong><br>
        "${tipText}"
      </div>
    `;
  }
};

// ════════════════════════════════════════════════
// MODULE 3: JARGON BUSTER ENGINE
// ════════════════════════════════════════════════
const JARGON_DATA = [
  {
    term: "BIS 916 Hallmark",
    category: "purity",
    def: "Official government purity certification stamp guaranteeing 91.6% pure gold (22 Karat).",
    analogy: "Think of it like an official passport stamp proving your gold is authentic."
  },
  {
    term: "HUID (Hallmark Unique ID)",
    category: "purity",
    def: "A 6-digit alphanumeric code stamped on every hallmarked gold article for digital tracking.",
    analogy: "Like a vehicle VIN number or digital serial number unique to your specific ring or necklace."
  },
  {
    term: "Wastage / Value Addition (VA)",
    category: "fees",
    def: "Percentage added by jewelers to account for gold melted or shaved off during shaping.",
    analogy: "Like flour lost on the kitchen counter when rolling out cookie dough."
  },
  {
    term: "Making Charges",
    category: "fees",
    def: "Labor fee charged by the craftsman or machine manufacturer to create the design.",
    analogy: "The baker's fee for decorating a wedding cake beyond raw ingredients."
  },
  {
    term: "KDM Gold",
    category: "purity",
    def: "Older soldering technique using Cadmium (12%). Now banned in modern certified shops due to health risks.",
    analogy: "Like older lead solder in plumbing—modern certified gold uses safer Zinc/Copper solder."
  },
  {
    term: "Carat vs Karat",
    category: "purity",
    def: "Karat (K) measures Gold Purity (24K = 100%). Carat (ct) measures Diamond Weight (1ct = 0.2g).",
    analogy: "Karat is quality of metal; Carat is weight of gemstones."
  },
  {
    term: "4Cs of Diamonds",
    category: "diamonds",
    def: "Cut, Clarity, Color, and Carat weight determining diamond value.",
    analogy: "Like evaluating a smartphone by screen resolution, processor speed, battery, and storage size."
  },
  {
    term: "Solitaire",
    category: "diamonds",
    def: "A single, standalone diamond mounted on a piece of jewellery (usually 0.30 ct or higher).",
    analogy: "The headline star actor of a movie cast."
  }
];

function renderJargonCards(filtered = JARGON_DATA) {
  const container = document.getElementById('jargon-cards-container');
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `<p class="text-muted">No terms found matching your query.</p>`;
    return;
  }

  container.innerHTML = filtered.map(item => `
    <div class="jargon-card">
      <div class="jargon-title">${item.term}</div>
      <p style="font-size:0.88rem; color:var(--text-muted);">${item.def}</p>
      <div class="jargon-analogy">
        💡 <strong>Human Analogy:</strong> ${item.analogy}
      </div>
    </div>
  `).join('');
}

window.filterJargon = function() {
  const query = document.getElementById('jargon-search')?.value.toLowerCase() || '';
  const filtered = JARGON_DATA.filter(item => 
    item.term.toLowerCase().includes(query) || 
    item.def.toLowerCase().includes(query)
  );
  renderJargonCards(filtered);
};

window.filterJargonCategory = function(cat, evt) {
  document.querySelectorAll('.filter-chips .chip').forEach(c => c.classList.remove('active'));
  if (evt && evt.target) evt.target.classList.add('active');

  if (cat === 'all') {
    renderJargonCards(JARGON_DATA);
  } else {
    const filtered = JARGON_DATA.filter(item => item.category === cat);
    renderJargonCards(filtered);
  }
};

// ════════════════════════════════════════════════
// MODULE 4: RECOMMENDER ENGINE
// ════════════════════════════════════════════════
window.updateBudgetVal = function(val) {
  const display = document.getElementById('rec-budget-display');
  if (display) display.textContent = parseInt(val).toLocaleString();
};

window.generateRecommendation = function() {
  const budget = parseFloat(document.getElementById('rec-budget')?.value) || 1500;
  const purpose = document.getElementById('rec-purpose')?.value;
  const frequency = document.getElementById('rec-frequency')?.value;
  const metal = document.getElementById('rec-metal')?.value;

  const symbol = CURRENCY_MAP[currentCurrency].symbol;

  let recKarat = "22K Solid Gold (BIS 916)";
  let recType = "Plain Solid Bangle / Heavy Machine Chain";
  let resaleScore = "92% - 95%";
  let durability = "High";
  let explanation = "For your budget and heavy wear frequency, traditional 22K solid gold without delicate gemstones ensures maximum long-term melt value and zero diamond setting risk.";

  if (purpose === 'investment') {
    recKarat = "24K Fine Gold Coin (999 Purity)";
    recType = "Government / Tamper-Proof Certified Coin";
    resaleScore = "98% - 99.5%";
    durability = "Store in Safe";
    explanation = "Zero making charge overhead (<2%). Gives you 100% pure financial gold ownership with immediate global liquidity.";
  } else if (metal === '18k' || purpose === 'daily') {
    recKarat = "18K Gold or 14K Rose Gold";
    recType = "Sturdy Stud Earrings or Solitaire Pendant";
    resaleScore = "65% - 75%";
    durability = "Very High (Scratch Resistant)";
    explanation = "18K/14K alloy contains more copper/silver making it harder than 22K, perfectly protecting stone prongs during daily tasks.";
  }

  const resultsBox = document.getElementById('recommender-results');
  if (resultsBox) {
    resultsBox.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:16px;">
        <div style="background:rgba(212,175,55,0.1); border:1px solid var(--border-color); padding:16px; border-radius:var(--radius-md);">
          <div style="font-size:0.78rem; color:var(--text-muted); text-transform:uppercase;">Top Match Recommendation</div>
          <h3 style="color:var(--gold-primary); margin-top:4px;">${recKarat}</h3>
          <p style="font-size:0.92rem; margin-top:4px;"><strong>Suggested Format:</strong> ${recType}</p>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div style="background:rgba(0,0,0,0.3); padding:12px; border-radius:var(--radius-sm);">
            <div style="font-size:0.75rem; color:var(--text-muted);">Est. Resale Retention</div>
            <div style="font-weight:700; color:var(--accent-emerald);">${resaleScore}</div>
          </div>
          <div style="background:rgba(0,0,0,0.3); padding:12px; border-radius:var(--radius-sm);">
            <div style="font-size:0.75rem; color:var(--text-muted);">Wear Durability</div>
            <div style="font-weight:700; color:var(--gold-light);">${durability}</div>
          </div>
        </div>

        <div style="font-size:0.88rem; color:var(--text-muted); line-height:1.5;">
          💡 <strong>Why This Fits:</strong> ${explanation}
        </div>
      </div>
    `;
  }
};

// ════════════════════════════════════════════════
// MODULE 5: NEGOTIATOR ENGINE
// ════════════════════════════════════════════════
const SCRIPTS = {
  'high-making': "I really appreciate the craftsmanship of this piece! However, 18% making charges are above standard benchmarks for machine-cast jewellery. If we can adjust the making charge to 12%, I am ready to finalize the purchase today.",
  'wastage-refusal': "I understand wastage occurs during crafting, but adding 5% wastage on top of making charges doubles the overhead fee. Can we consolidate the total labor and melting fee into a flat 10% rate?",
  'brand-premium': "I respect your brand quality! Since I am purchasing this primarily as a family asset, I want to ensure my non-recoverable markup stays reasonable. Is there a festive discount on the making charges for first-time buyers?",
  'old-gold-deduction': "My old gold is BIS 916 hallmarked 22K metal. A 10% melting deduction is excessive for certified gold. Could you verify the XRF purity scanner rate without arbitrary melting deductions?"
};

window.updateNegotiationScript = function() {
  const scenario = document.getElementById('neg-scenario')?.value || 'high-making';
  const scriptBox = document.getElementById('script-text');
  if (scriptBox) {
    scriptBox.textContent = SCRIPTS[scenario] || SCRIPTS['high-making'];
  }
};

window.copyScriptToClipboard = function() {
  const text = document.getElementById('script-text')?.textContent;
  if (text) {
    navigator.clipboard.writeText(text);
    alert("Negotiation script copied to clipboard!");
  }
};

// ════════════════════════════════════════════════
// MODULE 6: RESALE SIMULATOR ENGINE
// ════════════════════════════════════════════════
window.runWealthSimulation = function() {
  const amount = parseFloat(document.getElementById('sim-amount')?.value) || 2000;
  const markup = parseFloat(document.getElementById('sim-markup')?.value) || 20;
  const growthRate = parseFloat(document.getElementById('sim-growth')?.value) || 8.0;

  const displayEl = document.getElementById('sim-growth-display');
  if (displayEl) displayEl.textContent = growthRate.toFixed(1);

  const symbol = CURRENCY_MAP[currentCurrency].symbol;
  const meltBase = amount * (1 - (markup / 100));

  const years = [0, 1, 5, 10, 20];
  const coinValues = years.map(y => amount * Math.pow(1 + (growthRate / 100), y));
  const ornamentValues = years.map(y => meltBase * Math.pow(1 + (growthRate / 100), y));

  const container = document.getElementById('simulation-chart-container');
  if (!container) return;

  container.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:12px;">
      <h4 style="font-size:0.95rem; color:var(--gold-primary);">Projected Asset Value Timeline</h4>
      <div style="display:flex; justify-content:space-between; text-align:center; background:rgba(0,0,0,0.4); padding:12px; border-radius:var(--radius-sm); font-size:0.82rem;">
        <div>
          <span style="color:var(--text-muted);">Initial Melt Value:</span><br>
          <strong style="color:var(--accent-emerald);">${symbol}${meltBase.toFixed(0)}</strong>
        </div>
        <div>
          <span style="color:var(--text-muted);">5-Year Ornament:</span><br>
          <strong>${symbol}${ornamentValues[2].toFixed(0)}</strong>
        </div>
        <div>
          <span style="color:var(--text-muted);">10-Year Ornament:</span><br>
          <strong style="color:var(--gold-primary);">${symbol}${ornamentValues[3].toFixed(0)}</strong>
        </div>
        <div>
          <span style="color:var(--text-muted);">20-Year Bullion Coin:</span><br>
          <strong style="color:var(--accent-emerald);">${symbol}${coinValues[4].toFixed(0)}</strong>
        </div>
      </div>
      <p style="font-size:0.8rem; color:var(--text-muted); text-align:center;">
        *Assumes compound annual gold rate growth of ${growthRate}% per year.
      </p>
    </div>
  `;
};

// ════════════════════════════════════════════════
// AUTH MODAL & STATE MANAGEMENT
// ════════════════════════════════════════════════
async function checkUserAuth() {
  const auth = getAuthService();
  if (auth) {
    currentUserSession = await auth.getCurrentUser();
  }
  updateUserUI();
}

function updateUserUI() {
  const loggedOutView = document.getElementById('logged-out-view');
  const loggedInView = document.getElementById('logged-in-view');
  const userDisplayName = document.getElementById('user-display-name');

  if (currentUserSession) {
    if (loggedOutView) loggedOutView.classList.add('hidden');
    if (loggedInView) loggedInView.classList.remove('hidden');
    if (userDisplayName) userDisplayName.textContent = currentUserSession.name || currentUserSession.email;
    loadUserSavedCount();
  } else {
    if (loggedOutView) loggedOutView.classList.remove('hidden');
    if (loggedInView) loggedInView.classList.add('hidden');
  }
}

async function loadUserSavedCount() {
  const qs = getQuotesService();
  if (qs) {
    const quotes = await qs.getQuotes();
    const countEl = document.getElementById('saved-count');
    if (countEl) countEl.textContent = quotes.length;
  }
}

window.openAuthModal = function(tab = 'login') {
  document.getElementById('auth-modal')?.classList.remove('hidden');
  window.switchAuthTab(tab);
};

window.closeAuthModal = function() {
  document.getElementById('auth-modal')?.classList.add('hidden');
};

window.switchAuthTab = function(tab) {
  const loginTab = document.getElementById('auth-tab-login');
  const regTab = document.getElementById('auth-tab-register');
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');

  loginTab?.classList.toggle('active', tab === 'login');
  regTab?.classList.toggle('active', tab === 'register');
  loginForm?.classList.toggle('hidden', tab !== 'login');
  regForm?.classList.toggle('hidden', tab !== 'register');
};

window.quickDemoLogin = async function() {
  try {
    const auth = getAuthService();
    if (auth) {
      currentUserSession = await auth.login('demo@sonawise.ai', 'gold1234');
      updateUserUI();
      window.closeAuthModal();
    }
  } catch (e) {
    alert("Demo login error: " + e.message);
  }
};

window.handleAuthSubmit = async function(event, type) {
  event.preventDefault();
  const alertEl = document.getElementById('auth-error-alert');
  if (alertEl) alertEl.classList.add('hidden');

  try {
    const auth = getAuthService();
    if (!auth) throw new Error("Auth Service unavailable");

    if (type === 'login') {
      const email = document.getElementById('login-email').value;
      const pass = document.getElementById('login-password').value;
      currentUserSession = await auth.login(email, pass);
    } else {
      const name = document.getElementById('reg-name').value;
      const email = document.getElementById('reg-email').value;
      const pass = document.getElementById('reg-password').value;
      currentUserSession = await auth.register(email, pass, name);
    }

    updateUserUI();
    window.closeAuthModal();
  } catch (e) {
    if (alertEl) {
      alertEl.textContent = e.message;
      alertEl.classList.remove('hidden');
    }
  }
};

window.handleLogout = async function() {
  const auth = getAuthService();
  if (auth) await auth.logout();
  currentUserSession = null;
  updateUserUI();
  window.switchTab('deconstructor');
};

// ════════════════════════════════════════════════
// USER SAVED QUOTES PORTFOLIO
// ════════════════════════════════════════════════
window.saveCurrentQuoteToAccount = async function() {
  if (!currentUserSession) {
    window.openAuthModal('login');
    return;
  }
  if (!lastDeconstructedQuote) return;

  try {
    const qs = getQuotesService();
    if (qs) {
      await qs.saveQuote(lastDeconstructedQuote);
      loadUserSavedCount();
      alert("Invoice breakdown quote saved successfully to your account!");
    }
  } catch (e) {
    alert("Save error: " + e.message);
  }
};

async function loadUserPortfolio() {
  const container = document.getElementById('portfolio-list-container');
  if (!container) return;

  if (!currentUserSession) {
    container.innerHTML = `
      <div style="text-align:center; padding:40px;">
        <p class="text-muted">Log in to view your saved invoice reports.</p>
        <button class="btn btn-gold" style="margin-top:12px;" onclick="openAuthModal('login')">Sign In</button>
      </div>
    `;
    return;
  }

  const qs = getQuotesService();
  const quotes = qs ? await qs.getQuotes() : [];

  if (quotes.length === 0) {
    container.innerHTML = `<p class="text-muted">No saved quotes yet. Analyze a quote in the Deconstructor tab and click "Save to My Account".</p>`;
    return;
  }

  container.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:14px;">
      ${quotes.map(q => `
        <div style="background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); padding:16px; border-radius:var(--radius-md); display:flex; justify-content:space-between; align-items:center;">
          <div>
            <h4 style="color:var(--gold-primary);">${q.title}</h4>
            <div style="font-size:0.8rem; color:var(--text-muted);">${q.karat}K Gold • ${q.item_weight}g • Score: ${q.fairness_score}/100</div>
          </div>
          <div style="text-align:right;">
            <div style="font-weight:700; font-family:var(--font-mono);">${CURRENCY_MAP[q.currency || 'USD'].symbol}${q.total_quoted}</div>
            <button class="btn btn-ghost btn-sm" style="color:var(--accent-crimson);" onclick="deleteQuoteItem('${q.id}')">Delete</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

window.deleteQuoteItem = async function(id) {
  const qs = getQuotesService();
  if (qs) await qs.deleteQuote(id);
  loadUserPortfolio();
  loadUserSavedCount();
};

// ════════════════════════════════════════════════
// FLOATING AI CHATBOT COPILOT
// ════════════════════════════════════════════════
window.toggleChatDrawer = function() {
  document.getElementById('chat-drawer')?.classList.toggle('hidden');
};

window.sendQuickPrompt = function(text) {
  const input = document.getElementById('chat-input');
  if (input) {
    input.value = text;
    window.sendMessage();
  }
};

window.openChatWithContext = function(type) {
  window.toggleChatDrawer();
  if (type === 'invoice' && lastDeconstructedQuote) {
    window.sendQuickPrompt(`Can you analyze my ${lastDeconstructedQuote.karat}K ${lastDeconstructedQuote.weight}g gold quote with a fairness score of ${lastDeconstructedQuote.fairnessScore}/100?`);
  } else if (type === 'script') {
    window.sendQuickPrompt("Give me a firm negotiation phrase for high making charges.");
  }
};

window.handleChatKeyPress = function(e) {
  if (e.key === 'Enter') window.sendMessage();
};

window.sendMessage = function() {
  const input = document.getElementById('chat-input');
  const text = input?.value.trim();
  if (!text) return;

  const chatBody = document.getElementById('chat-messages');
  
  // Append User Message
  chatBody.innerHTML += `
    <div class="chat-msg user-msg">
      <div class="msg-bubble">${escapeHtml(text)}</div>
    </div>
  `;

  input.value = '';
  chatBody.scrollTop = chatBody.scrollHeight;

  // Bot Response Logic
  setTimeout(() => {
    let botReply = getAIResponse(text);
    chatBody.innerHTML += `
      <div class="chat-msg bot-msg">
        <div class="avatar"><i data-lucide="bot"></i></div>
        <div class="msg-bubble">${botReply}</div>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    chatBody.scrollTop = chatBody.scrollHeight;
  }, 600);
};

function getAIResponse(query) {
  const q = query.toLowerCase();

  if (q.includes('bis 916') || q.includes('hallmark') || q.includes('huid')) {
    return "<strong>BIS 916 Hallmark</strong> guarantees 91.6% pure 22K gold. The 6-digit <strong>HUID</strong> stamp allows you to verify your gold's purity digitally on official government apps!";
  }
  if (q.includes('negotiate') || q.includes('bargain')) {
    return "When negotiating making charges, always request a flat making fee instead of a percentage. Say: <em>'I love this design! Since making charges for machine chains benchmark at 8-12%, can we round off the overhead to 10% today?'</em>";
  }
  if (q.includes('22k vs 18k') || q.includes('18k or 22k')) {
    return "<strong>22K Gold:</strong> Best for traditional solid gold jewellery & wealth holding (91.6% pure).<br><strong>18K Gold:</strong> Best for diamond jewellery & daily wear (75% pure, harder alloy).";
  }
  if (q.includes('analyze') || q.includes('quote') || q.includes('score')) {
    if (lastDeconstructedQuote) {
      return `Your current quote for <strong>${lastDeconstructedQuote.weight}g ${lastDeconstructedQuote.karat}K Gold</strong> has a fairness score of <strong>${lastDeconstructedQuote.fairnessScore}/100</strong>. Pure gold melt value is <strong>${CURRENCY_MAP[currentCurrency].symbol}${lastDeconstructedQuote.meltValue.toFixed(2)}</strong>.`;
    }
  }

  return "I am here to ensure you never overpay for gold! You can enter your quote in the <strong>Invoice Deconstructor</strong> tab to get a live 0-100% Fairness Score and exact breakdown.";
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
