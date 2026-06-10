/* ═══════════════════════════════════════════════════════════════
   EcoAI — JavaScript Logic
   AI Carbon Footprint Tracker | SDG 13 Climate Action
═══════════════════════════════════════════════════════════════ */

'use strict';

// ════════════════════ FIREBASE / DB LAYER ════════════════════

let db   = null;   // Firestore instance
let auth = null;   // Firebase Auth instance
let currentUser = null;  // signed-in Firebase user (or null)
let authMode = 'login';  // 'login' | 'signup'

/**
 * Boot Firebase using the FIREBASE_CONFIG object from firebase-config.js.
 * If the config still has placeholder values, skip silently (offline mode).
 */
function initFirebase() {
  if (typeof FIREBASE_CONFIG === 'undefined' ||
      FIREBASE_CONFIG.apiKey === 'YOUR_API_KEY') {
    console.warn('%c⚠️  Firebase not configured — running in offline mode.',
      'color:#ffd740;font-weight:bold');
    hideLoading();
    return;
  }

  try {
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    db   = firebase.firestore();
    auth = firebase.auth();

    // Listen for auth state changes
    auth.onAuthStateChanged(user => {
      currentUser = user;
      updateAuthUI(user);
      if (user) {
        loadUserData(user.uid);
      } else {
        hideLoading();
      }
    });

  } catch (err) {
    console.error('Firebase init error:', err);
    hideLoading();
  }
}

// ── Firestore path helper ──
function userDoc(uid, ...parts) {
  return db.collection('users').doc(uid).collection(parts[0]).doc(parts[1] || '--data--');
}

// ── Load all persisted user data ──
async function loadUserData(uid) {
  showLoading();
  try {
    // Today's logs
    const todayKey = getTodayKey();
    const logsSnap = await db.collection('users').doc(uid)
      .collection('logs').doc(todayKey).get();
    if (logsSnap.exists) {
      state.todayLogs = logsSnap.data().entries || [];
    } else {
      state.todayLogs = [];
    }

    // Active goal
    const goalSnap = await db.collection('users').doc(uid)
      .collection('settings').doc('goal').get();
    if (goalSnap.exists) {
      state.activeGoal = goalSnap.data();
    }

    // Completed challenges
    const challSnap = await db.collection('users').doc(uid)
      .collection('settings').doc('challenges').get();
    if (challSnap.exists) {
      state.completedChallenges = new Set(challSnap.data().completed || []);
    }

    // Re-render everything
    renderActivityList();
    renderLogSummary();
    updateDashboardStats();
    renderGoalProgress();
    renderChallenges();
    showToast(`🌿 Welcome back, ${currentUser.displayName || currentUser.email}!`);
  } catch (err) {
    console.error('Error loading user data:', err);
    showToast('⚠️ Could not load your data.');
  } finally {
    hideLoading();
  }
}

// ── Persist today's logs to Firestore ──
async function saveLogs() {
  if (!db || !currentUser) return;
  const todayKey = getTodayKey();
  try {
    await db.collection('users').doc(currentUser.uid)
      .collection('logs').doc(todayKey)
      .set({ entries: state.todayLogs, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
  } catch (err) {
    console.error('Error saving logs:', err);
  }
}

// ── Persist active goal ──
async function saveGoal() {
  if (!db || !currentUser || !state.activeGoal) return;
  try {
    await db.collection('users').doc(currentUser.uid)
      .collection('settings').doc('goal')
      .set(state.activeGoal);
  } catch (err) {
    console.error('Error saving goal:', err);
  }
}

// ── Persist completed challenges ──
async function saveChallenges() {
  if (!db || !currentUser) return;
  try {
    await db.collection('users').doc(currentUser.uid)
      .collection('settings').doc('challenges')
      .set({ completed: [...state.completedChallenges] });
  } catch (err) {
    console.error('Error saving challenges:', err);
  }
}

// ── Date key for Firestore doc IDs (YYYY-MM-DD) ──
function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

// ════════════════════ LOADING OVERLAY ═══════════════════════
function showLoading() {
  const el = document.getElementById('loadingOverlay');
  if (el) el.classList.add('visible');
}
function hideLoading() {
  const el = document.getElementById('loadingOverlay');
  if (el) el.classList.remove('visible');
}

// ════════════════════ AUTH MODAL ══════════════════════════════
function showAuthModal() {
  document.getElementById('authModalBackdrop').classList.add('open');
  document.getElementById('authEmail').focus();
  document.getElementById('authError').style.display = 'none';
  lucide.createIcons();
}

function hideAuthModal(e) {
  // If called from backdrop click, only close if clicking the backdrop itself
  if (e && e.target !== document.getElementById('authModalBackdrop')) return;
  document.getElementById('authModalBackdrop').classList.remove('open');
}

function toggleAuthMode() {
  authMode = authMode === 'login' ? 'signup' : 'login';
  const isSignup = authMode === 'signup';
  document.getElementById('authModalTitle').textContent = isSignup ? 'Create Account 🌱' : 'Welcome Back 🌿';
  document.getElementById('authModalSub').textContent   = isSignup
    ? 'Join EcoAI and start tracking your carbon footprint.'
    : 'Sign in to save and sync your carbon data across devices.';
  document.getElementById('authSubmitBtn').textContent  = isSignup ? 'Create Account' : 'Sign In';
  document.getElementById('authToggleText').textContent = isSignup ? 'Already have an account?' : "Don't have an account?";
  document.getElementById('authToggleBtn').textContent  = isSignup ? 'Sign In' : 'Sign Up';
  document.getElementById('authNameGroup').style.display = isSignup ? '' : 'none';
  document.getElementById('authError').style.display    = 'none';
}

function showAuthError(msg) {
  const el = document.getElementById('authError');
  el.textContent = msg;
  el.style.display = 'block';
}

async function handleAuthSubmit() {
  if (!auth) { showAuthError('Firebase is not configured yet.'); return; }
  const email    = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  const name     = document.getElementById('authName').value.trim();

  document.getElementById('authError').style.display = 'none';

  if (!email || !password) { showAuthError('Please enter email and password.'); return; }

  const btn = document.getElementById('authSubmitBtn');
  btn.disabled = true;
  btn.textContent = authMode === 'login' ? 'Signing in…' : 'Creating account…';

  try {
    if (authMode === 'login') {
      await auth.signInWithEmailAndPassword(email, password);
    } else {
      const cred = await auth.createUserWithEmailAndPassword(email, password);
      if (name) await cred.user.updateProfile({ displayName: name });
    }
    document.getElementById('authModalBackdrop').classList.remove('open');
  } catch (err) {
    showAuthError(friendlyAuthError(err.code));
  } finally {
    btn.disabled = false;
    btn.textContent = authMode === 'login' ? 'Sign In' : 'Create Account';
  }
}

async function signInWithGoogle() {
  if (!auth) { showAuthError('Firebase is not configured yet.'); return; }
  const provider = new firebase.auth.GoogleAuthProvider();
  try {
    await auth.signInWithPopup(provider);
    document.getElementById('authModalBackdrop').classList.remove('open');
  } catch (err) {
    showAuthError(friendlyAuthError(err.code));
  }
}

function signOut() {
  if (!auth) return;
  auth.signOut();
  closeUserMenu();
  showToast('👋 Signed out. Data will not be saved until you sign back in.');
  // Reset in-memory state
  state.todayLogs = [];
  state.activeGoal = null;
  state.completedChallenges = new Set();
  renderActivityList();
  renderLogSummary();
  updateDashboardStats();
  renderGoalProgress();
  renderChallenges();
}

function friendlyAuthError(code) {
  const map = {
    'auth/user-not-found':      'No account found with this email.',
    'auth/wrong-password':      'Incorrect password. Please try again.',
    'auth/invalid-credential':  'Invalid email or password.',
    'auth/email-already-in-use': 'This email is already registered. Sign in instead.',
    'auth/weak-password':       'Password must be at least 6 characters.',
    'auth/invalid-email':       'Please enter a valid email address.',
    'auth/popup-closed-by-user': 'Sign-in popup was closed. Please try again.',
    'auth/network-request-failed': 'Network error. Check your internet connection.',
    'auth/too-many-requests':   'Too many attempts. Please wait a moment and try again.',
  };
  return map[code] || `Authentication error (${code}). Please try again.`;
}

// ── Update topbar based on auth state ──
function updateAuthUI(user) {
  const guestBtn   = document.getElementById('authGuestBtn');
  const userWrap   = document.getElementById('userMenuWrap');
  const initials   = document.getElementById('userInitials');
  const dropName   = document.getElementById('userDropdownName');
  const dropEmail  = document.getElementById('userDropdownEmail');

  if (user) {
    guestBtn.style.display  = 'none';
    userWrap.style.display  = 'flex';
    const name = user.displayName || user.email || '?';
    initials.textContent    = name.trim().charAt(0).toUpperCase();
    dropName.textContent    = user.displayName || 'EcoAI User';
    dropEmail.textContent   = user.email || '';
  } else {
    guestBtn.style.display  = 'flex';
    userWrap.style.display  = 'none';
  }
  lucide.createIcons();
}

function toggleUserMenu() {
  document.getElementById('userDropdown').classList.toggle('open');
}
function closeUserMenu() {
  document.getElementById('userDropdown').classList.remove('open');
}

// Close dropdown when clicking outside
document.addEventListener('click', e => {
  const wrap = document.getElementById('userMenuWrap');
  if (wrap && !wrap.contains(e.target)) closeUserMenu();
});


// ════════════════════ EMISSION FACTORS (kg CO₂e) ════════════════
const EMISSION_FACTORS = {
  transport: {
    'car-petrol':   0.192,   // per km
    'car-diesel':   0.171,
    'car-ev':       0.053,
    'bus':          0.089,
    'metro':        0.041,
    'bike':         0.0,
    'flight':       0.255,
    'two-wheeler':  0.113,
  },
  meal: {
    'vegan':        0.5,     // per serving
    'vegetarian':   0.9,
    'chicken':      2.4,
    'beef':         6.5,
    'fish':         1.5,
    'processed':    3.2,
  },
  energy: {
    'grid':         0.82,    // per kWh
    'solar':        0.04,
    'lpg':          2.98,    // per hour (approximate)
    'ac':           1.25,    // per hour
    'heater':       0.95,
  },
  shopping: {
    'clothing':     7.5,     // per item
    'electronics':  20.0,
    'plastic':      0.35,
    'paper':        1.2,
    'recycled':     0.3,
  }
};

// ════════════════════ APP STATE ══════════════════════════════════
const state = {
  todayLogs: [],
  weeklyData: [],
  activeGoal: null,
  completedChallenges: new Set(),
  charts: {},
};

// ════════════════════ UTILITY ═══════════════════════════════════
function showToast(msg, duration = 3000) {
  const t = document.getElementById('toast');
  const m = document.getElementById('toastMessage');
  m.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), duration);
}

function fmtCO2(val) {
  return val < 0.01 ? '< 0.01' : val.toFixed(2);
}

function updateDate() {
  const el = document.getElementById('dateDisplay');
  const now = new Date();
  el.textContent = now.toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
  });
}

// ════════════════════ NAVIGATION ════════════════════════════════
const sectionMeta = {
  dashboard:  { title: 'Dashboard',         subtitle: 'Your real-time carbon intelligence overview' },
  log:        { title: 'Log Activity',       subtitle: 'Record your daily emissions for AI analysis' },
  analytics:  { title: 'Analytics',          subtitle: 'Visualize your carbon trends and patterns' },
  'ai-tips':  { title: 'AI Green Tips',      subtitle: 'Personalized recommendations powered by machine learning' },
  goals:      { title: 'Goals & Challenges', subtitle: 'Set targets and compete with your community' },
};

function switchSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const section = document.getElementById(`section-${name}`);
  const navItem = document.getElementById(`nav-${name}`);
  if (section) section.classList.add('active');
  if (navItem) navItem.classList.add('active');

  const meta = sectionMeta[name] || {};
  document.getElementById('pageTitle').textContent = meta.title || name;
  document.getElementById('pageSubtitle').textContent = meta.subtitle || '';

  // Lazy chart init
  if (name === 'analytics') initAnalyticsCharts();
  if (name === 'dashboard') initBreakdownChart();

  // Close sidebar on mobile
  if (window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.remove('open');
  }
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    switchSection(item.dataset.section);
  });
});

document.getElementById('menuToggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

// ════════════════════ ACTIVITY LOG ENGINE ════════════════════════

function calcEmission(category, type, quantity) {
  const factor = EMISSION_FACTORS[category][type] || 0;
  return +(factor * quantity).toFixed(3);
}

function addLog(entry) {
  state.todayLogs.push(entry);
  renderActivityList();
  renderLogSummary();
  updateDashboardStats();
  updateAIInsight();
  renderLeaderboard(); // Update leaderboard with new score
  saveLogs(); // persist to Firestore
}

function removeLog(idx) {
  state.todayLogs.splice(idx, 1);
  renderActivityList();
  renderLogSummary();
  updateDashboardStats();
  renderLeaderboard(); // Update leaderboard when log is removed
  saveLogs(); // persist to Firestore
}

// ── Transport Logger ──
document.getElementById('logTransportBtn').addEventListener('click', () => {
  const type = document.getElementById('transportType').value;
  const km   = parseFloat(document.getElementById('transportKm').value);
  if (!km || km <= 0) { showToast('⚠️ Enter a valid distance.'); return; }

  const co2   = calcEmission('transport', type, km);
  const label = document.getElementById('transportType').selectedOptions[0].text;
  addLog({ category: 'transport', icon: '🚗', name: label, detail: `${km} km`, co2 });

  document.getElementById('transportResult').textContent = `✓ Logged ${fmtCO2(co2)} kg CO₂e`;
  document.getElementById('transportKm').value = '';
  showToast(`🚗 Transport logged: ${fmtCO2(co2)} kg CO₂e`);
});

// ── Meal Logger ──
document.getElementById('logMealBtn').addEventListener('click', () => {
  const type     = document.getElementById('mealType').value;
  const servings = parseFloat(document.getElementById('mealServings').value) || 1;
  const co2      = calcEmission('meal', type, servings);
  const label    = document.getElementById('mealType').selectedOptions[0].text;

  addLog({ category: 'meal', icon: '🍽️', name: label, detail: `${servings} serving(s)`, co2 });
  document.getElementById('mealResult').textContent = `✓ Logged ${fmtCO2(co2)} kg CO₂e`;
  document.getElementById('mealServings').value = '';
  showToast(`🍽️ Meal logged: ${fmtCO2(co2)} kg CO₂e`);
});

// ── Energy Logger ──
document.getElementById('logEnergyBtn').addEventListener('click', () => {
  const type  = document.getElementById('energyType').value;
  const units = parseFloat(document.getElementById('energyUnits').value);
  if (!units || units <= 0) { showToast('⚠️ Enter valid units.'); return; }

  const co2   = calcEmission('energy', type, units);
  const label = document.getElementById('energyType').selectedOptions[0].text;
  addLog({ category: 'energy', icon: '⚡', name: label, detail: `${units} units`, co2 });
  document.getElementById('energyResult').textContent = `✓ Logged ${fmtCO2(co2)} kg CO₂e`;
  document.getElementById('energyUnits').value = '';
  showToast(`⚡ Energy logged: ${fmtCO2(co2)} kg CO₂e`);
});

// ── Shopping Logger ──
document.getElementById('logShoppingBtn').addEventListener('click', () => {
  const type  = document.getElementById('shoppingType').value;
  const items = parseFloat(document.getElementById('shoppingItems').value) || 1;
  const co2   = calcEmission('shopping', type, items);
  const label = document.getElementById('shoppingType').selectedOptions[0].text;

  addLog({ category: 'shopping', icon: '🛍️', name: label, detail: `${items} item(s)`, co2 });
  document.getElementById('shoppingResult').textContent = `✓ Logged ${fmtCO2(co2)} kg CO₂e`;
  document.getElementById('shoppingItems').value = '';
  showToast(`🛍️ Purchase logged: ${fmtCO2(co2)} kg CO₂e`);
});

// ── Clear All ──
document.getElementById('clearLogBtn').addEventListener('click', () => {
  state.todayLogs = [];
  renderActivityList();
  renderLogSummary();
  updateDashboardStats();
  saveLogs(); // persist cleared state
  showToast('🗑️ All logs cleared');
});

// ════════════════════ RENDER FUNCTIONS ═══════════════════════════

function renderActivityList() {
  const el = document.getElementById('activityList');
  if (state.todayLogs.length === 0) {
    el.innerHTML = `<p class="empty-state"><i data-lucide="inbox"></i> No activities yet today.</p>`;
    lucide.createIcons();
    return;
  }

  const recent = [...state.todayLogs].reverse().slice(0, 6);
  el.innerHTML = recent.map((log, i) => `
    <div class="activity-item">
      <div class="activity-icon" style="background: var(--green-glow)">${log.icon}</div>
      <div class="activity-info">
        <div class="activity-name">${log.name}</div>
        <div class="activity-meta">${log.detail}</div>
      </div>
      <div class="activity-co2">${fmtCO2(log.co2)} kg</div>
    </div>
  `).join('');
}

function renderLogSummary() {
  const el = document.getElementById('logSummaryTable');
  if (state.todayLogs.length === 0) {
    el.innerHTML = `<p class="empty-state"><i data-lucide="inbox"></i> No activities logged yet. Add your first entry above!</p>`;
    lucide.createIcons();
    return;
  }

  el.innerHTML = state.todayLogs.map((log, idx) => `
    <div class="log-summary-row">
      <span class="row-icon">${log.icon}</span>
      <div>
        <div class="row-name">${log.name}</div>
        <div class="row-detail">${log.detail}</div>
      </div>
      <div class="row-co2">${fmtCO2(log.co2)} kg CO₂e</div>
      <button class="row-delete" onclick="removeLog(${idx})" title="Remove">
        <i data-lucide="trash-2"></i>
      </button>
    </div>
  `).join('');
  lucide.createIcons();
}

// ════════════════════ DASHBOARD STATS ════════════════════════════

function getTodayTotal() {
  return state.todayLogs.reduce((s, l) => s + l.co2, 0);
}

function getWeeklyTotal() {
  // Simulate weekly data: 6 days × base + today
  const baseWeekly = 9.2 + 7.8 + 10.1 + 8.4 + 6.9 + 11.5;
  return baseWeekly + getTodayTotal();
}

function getCategoryTotal(cat) {
  return state.todayLogs.filter(l => l.category === cat).reduce((s, l) => s + l.co2, 0);
}

function updateDashboardStats() {
  const total = getTodayTotal();
  const baseToday = 8.4;
  const displayToday = (baseToday + total).toFixed(1);
  document.getElementById('todayScore').textContent = displayToday;

  // Update weekly total
  const weeklyTotal = getWeeklyTotal();
  document.getElementById('weeklyScore').textContent = weeklyTotal.toFixed(1);

  const trees = ((parseFloat(displayToday) * 365) / (21 * 1000)).toFixed(1);
  document.getElementById('treesValue').textContent = trees;

  // AI score improves with consistent logging
  const logCount = state.todayLogs.length;
  const aiScore = Math.min(100, 50 + (logCount * 8)).toFixed(0);
  document.getElementById('aiScore').textContent = aiScore;

  const pct = Math.min(100, (parseFloat(displayToday) / 20) * 100);
  document.querySelector('.gauge-fill').style.width = pct + '%';

  // Update breakdown chart if visible
  if (document.getElementById('section-dashboard').classList.contains('active')) {
    initBreakdownChart();
  }

  // Update goal if active
  if (state.activeGoal) renderGoalProgress();
}

// ════════════════════ CHARTS ══════════════════════════════════════

const chartDefaults = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: { backgroundColor: '#111d16', borderColor: 'rgba(0,230,118,0.3)', borderWidth: 1, titleColor: '#e8f5e9', bodyColor: '#a5d6a7', padding: 10 } },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#558b6e', font: { size: 11 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#558b6e', font: { size: 11 } } }
  }
};

function initBreakdownChart() {
  const transport = getCategoryTotal('transport') + 3.2;
  const meal      = getCategoryTotal('meal') + 2.1;
  const energy    = getCategoryTotal('energy') + 1.8;
  const shopping  = getCategoryTotal('shopping') + 1.3;

  const ctx = document.getElementById('breakdownChart');
  if (!ctx) return;

  if (state.charts.breakdown) state.charts.breakdown.destroy();

  state.charts.breakdown = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['🚗 Transport', '🍽️ Food', '⚡ Energy', '🛍️ Shopping'],
      datasets: [{
        data: [transport, meal, energy, shopping],
        backgroundColor: [
          'rgba(0,230,118,0.7)',
          'rgba(255,215,64,0.7)',
          'rgba(64,196,255,0.7)',
          'rgba(179,136,255,0.7)'
        ],
        borderRadius: 8,
        borderSkipped: false,
      }]
    },
    options: {
      ...chartDefaults,
      plugins: { ...chartDefaults.plugins },
    }
  });
}

// ── Weekly Trend ──
let currentPeriod = 'weekly';

function setChartPeriod(p) {
  currentPeriod = p;
  document.getElementById('btnWeekly').classList.toggle('active', p === 'weekly');
  document.getElementById('btnMonthly').classList.toggle('active', p === 'monthly');
  initTrendChart();
}

function initTrendChart() {
  const ctx = document.getElementById('trendChart');
  if (!ctx) return;
  if (state.charts.trend) state.charts.trend.destroy();

  let labels, data;
  const todayEmission = getTodayTotal() + 8.4;
  
  if (currentPeriod === 'weekly') {
    labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    // Realistic weekly data with today's actual value on Sunday
    data   = [9.2, 7.8, 10.1, 8.4, 6.9, 11.5, parseFloat(todayEmission.toFixed(1))];
  } else {
    labels = Array.from({length: 30}, (_, i) => i + 1);
    // Generate monthly data with variation, using today's value on day 30
    data = Array.from({length: 30}, (_, i) => {
      if (i === 29) return parseFloat(todayEmission.toFixed(1));
      return +(Math.random() * 6 + 6).toFixed(1);
    });
  }

  state.charts.trend = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data,
        borderColor: '#00e676',
        backgroundColor: 'rgba(0,230,118,0.08)',
        borderWidth: 2.5,
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#00e676',
        pointRadius: 4,
        pointHoverRadius: 7,
      }]
    },
    options: {
      ...chartDefaults,
      plugins: { ...chartDefaults.plugins },
    }
  });
}

// ── Comparison ──
function initComparisonChart() {
  const ctx = document.getElementById('comparisonChart');
  if (!ctx) return;
  if (state.charts.comparison) state.charts.comparison.destroy();

  state.charts.comparison = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [
        {
          label: 'You',
          data: [310, 295, 280, 260, 245, 230],
          backgroundColor: 'rgba(0,230,118,0.7)',
          borderRadius: 6,
        },
        {
          label: 'Avg',
          data: [380, 375, 370, 365, 360, 355],
          backgroundColor: 'rgba(255,215,64,0.4)',
          borderRadius: 6,
        }
      ]
    },
    options: {
      ...chartDefaults,
      plugins: {
        ...chartDefaults.plugins,
        legend: { display: true, labels: { color: '#a5d6a7', font: { size: 11 } } }
      }
    }
  });
}

// ── Donut ──
function initDonutChart() {
  const ctx = document.getElementById('donutChart');
  if (!ctx) return;
  if (state.charts.donut) state.charts.donut.destroy();

  // Calculate real category totals
  const transport = getCategoryTotal('transport') + 3.2;
  const meal      = getCategoryTotal('meal') + 2.1;
  const energy    = getCategoryTotal('energy') + 1.8;
  const shopping  = getCategoryTotal('shopping') + 1.3;
  const total = transport + meal + energy + shopping;

  const labels = ['Transport', 'Food', 'Energy', 'Shopping'];
  const values = total > 0 
    ? [Math.round((transport/total)*100), Math.round((meal/total)*100), Math.round((energy/total)*100), Math.round((shopping/total)*100)]
    : [38, 28, 22, 12];
  const colors = ['#00e676', '#ffd740', '#40c4ff', '#b388ff'];

  state.charts.donut = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: colors.map(c => c + 'cc'),
        borderColor: colors,
        borderWidth: 2,
        hoverOffset: 8,
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: chartDefaults.plugins.tooltip,
      },
      cutout: '68%',
    }
  });

  const legend = document.getElementById('donutLegend');
  legend.innerHTML = labels.map((l, i) => `
    <div class="legend-item">
      <div class="legend-dot" style="background:${colors[i]}"></div>
      <span>${l}</span>
      <span class="legend-pct">${values[i]}%</span>
    </div>
  `).join('');
}

// ── Heatmap ──
function initHeatmap() {
  const grid = document.getElementById('heatmapGrid');
  if (!grid) return;

  const days = 49;
  const cells = Array.from({length: days}, (_, i) => {
    const intensity = Math.random();
    const kg = (intensity * 15).toFixed(1);
    return { intensity, kg };
  });

  grid.innerHTML = cells.map((c, i) => {
    const alpha = 0.1 + c.intensity * 0.8;
    const day = new Date();
    day.setDate(day.getDate() - (days - i));
    const label = `${day.toLocaleDateString('en-IN', {month:'short', day:'numeric'})}: ${c.kg} kg CO₂e`;
    return `<div class="heatmap-cell" data-tooltip="${label}"
      style="background: rgba(0,230,118,${alpha.toFixed(2)})"></div>`;
  }).join('');
}

function initAnalyticsCharts() {
  initTrendChart();
  initComparisonChart();
  initDonutChart();
  initHeatmap();
}

// ════════════════════ AI INSIGHT ════════════════════════════════

const AI_INSIGHTS = [
  "Your transport emissions dropped 12% this week — great progress! 🚇 Consider metro on 2 more days to save another ~3 kg CO₂.",
  "🍖 Beef meals contribute 42% of your food emissions. Replacing 2 per week with vegetarian meals saves ~26 kg CO₂/month.",
  "⚡ Your grid energy usage peaks on weekends. Shifting AC use to cooler mornings could reduce emissions by ~15%.",
  "🚗 Your Tuesday commute generates the most CO₂. Carpooling just once a week could save ~7.5 kg CO₂e monthly.",
  "🌱 You're performing 30% below the national average footprint — you're already making a difference!",
  "💡 Switching 3 meals/week from beef to chicken saves the equivalent of planting 5 trees per year.",
  "🏆 You've logged 5 days in a row — keep it up! Consistency helps our AI improve your personalized tips.",
];

function updateAIInsight() {
  const idx = Math.floor(Math.random() * AI_INSIGHTS.length);
  const el = document.getElementById('insightText');
  if (el) el.textContent = AI_INSIGHTS[idx];
}

// ════════════════════ AI TIPS ENGINE ═════════════════════════════

const AI_TIPS = [
  {
    emoji: '🚌',
    category: 'Transport',
    title: 'Switch to Public Transit 2x/Week',
    body: 'Based on your commute pattern, replacing your petrol car with the bus twice a week would save approximately 18.4 kg CO₂e monthly — equivalent to charging 2,200 smartphones.',
    impact: 'Save ~18.4 kg CO₂e/month',
  },
  {
    emoji: '🥦',
    category: 'Diet',
    title: 'Try Plant-Based Mondays',
    body: 'Your AI profile shows beef appears 3x/week in your logs. Committing to one vegan day weekly reduces dietary emissions by ~24 kg CO₂e/month.',
    impact: 'Save ~24 kg CO₂e/month',
  },
  {
    emoji: '☀️',
    category: 'Energy',
    title: 'Solar Water Heater Investment',
    body: 'Your energy logs show consistent electric heater use. A solar water heater pays back CO₂ within 18 months and reduces household energy emissions by up to 35%.',
    impact: 'Save ~41 kg CO₂e/month',
  },
  {
    emoji: '♻️',
    category: 'Shopping',
    title: 'Choose Second-Hand & Recycled',
    body: 'The fashion industry contributes 10% of global CO₂. Buying 2 second-hand items per month instead of new clothing saves around 15 kg CO₂e — and saves money.',
    impact: 'Save ~15 kg CO₂e/month',
  },
  {
    emoji: '🚴',
    category: 'Transport',
    title: 'Cycle for Short Trips Under 3 km',
    body: 'AI analysis: 68% of your car trips are under 3 km. Cycling these emits zero carbon and improves health. Save fuel costs + ~8 kg CO₂e weekly.',
    impact: 'Save ~32 kg CO₂e/month',
  },
  {
    emoji: '🌡️',
    category: 'Energy',
    title: 'Optimize Your AC Thermostat',
    body: 'Setting your AC to 24°C instead of 20°C uses 18% less electricity. Over summer, this saves ~12 kg CO₂e and reduces your electricity bill by ~15%.',
    impact: 'Save ~12 kg CO₂e/month',
  },
  {
    emoji: '🛒',
    category: 'Food',
    title: 'Buy Local & Seasonal Produce',
    body: 'Food miles contribute significantly to your grocery footprint. Locally sourced food travels 90% fewer kilometers — reducing cold-chain logistics emissions by ~4 kg CO₂e/week.',
    impact: 'Save ~16 kg CO₂e/month',
  },
  {
    emoji: '🔌',
    category: 'Energy',
    title: 'Unplug Devices on Standby',
    body: 'Standby power accounts for 5–10% of residential electricity use. Unplugging TVs, chargers, and microwaves when idle can save ~3 kg CO₂e monthly at zero cost.',
    impact: 'Save ~3 kg CO₂e/month',
  },
];

function renderTips() {
  const grid = document.getElementById('tipsGrid');
  if (!grid) return;

  const shuffled = [...AI_TIPS].sort(() => Math.random() - 0.5);
  grid.innerHTML = shuffled.map(tip => `
    <div class="tip-card">
      <div class="tip-header">
        <span class="tip-emoji">${tip.emoji}</span>
        <div>
          <div class="tip-title">${tip.title}</div>
          <div class="tip-category">${tip.category}</div>
        </div>
      </div>
      <div class="tip-body">${tip.body}</div>
      <div class="tip-impact">
        <i data-lucide="trending-down"></i>
        ${tip.impact}
      </div>
    </div>
  `).join('');
  lucide.createIcons();
}

document.getElementById('refreshTipsBtn').addEventListener('click', () => {
  renderTips();
  showToast('🤖 AI tips refreshed based on your profile!');
});

// ════════════════════ AI CHAT ════════════════════════════════════

const CHAT_RESPONSES = {
  transport: [
    "Great question! 🚗 For transport, the biggest wins are: (1) switching to public transit saves ~0.1 kg CO₂/km vs driving, (2) carpooling halves your per-person emissions, (3) cycling emits zero CO₂. Which option fits your lifestyle?",
    "🚌 Public transit is 4-6x more efficient than solo car travel. If you drive 20 km daily, switching to metro would save you ~1,100 kg CO₂ per year — that's planting 50 trees!"
  ],
  food: [
    "🥗 Diet is huge! Beef produces 6.5 kg CO₂ per serving vs 0.5 kg for a vegan meal — a 13x difference! Even replacing 2 beef meals/week with vegetarian options saves ~52 kg CO₂/month.",
    "Food emissions are often underestimated. A plant-rich diet can reduce your food footprint by up to 73%. Start with 'Meatless Mondays' for an easy first step! 🌱"
  ],
  energy: [
    "⚡ For home energy: (1) LEDs use 75% less energy than incandescents, (2) Setting your AC to 24°C vs 20°C saves 18% electricity, (3) Solar panels can eliminate grid-electricity emissions entirely.",
    "Your biggest home energy wins: Fix drafty windows (saves 15%), use smart power strips, and wash clothes in cold water (90% of washing machine energy heats water). 💡"
  ],
  default: [
    "Great question! Based on your logged activities, I'd recommend focusing on transport and diet first — they account for about 66% of the average personal carbon footprint. 🌍",
    "Climate action starts with awareness — and you're already here! 🌱 The biggest impact actions are: eating less meat, driving less, flying less, and using renewable energy. Want details on any of these?",
    "Did you know? If every person on Earth adopted a vegan diet, global food-related emissions would drop by 49%. Small choices really do add up! 🥦",
    "I'm analyzing your profile... Based on typical patterns, your top 3 reduction opportunities are: (1) Diet choices, (2) Daily commute mode, (3) Home appliance efficiency. Which would you like to tackle first?",
  ]
};

function getChatResponse(input) {
  const lower = input.toLowerCase();
  if (/transport|commute|car|bus|train|drive|travel|flight|fly/.test(lower)) {
    return CHAT_RESPONSES.transport[Math.floor(Math.random() * CHAT_RESPONSES.transport.length)];
  }
  if (/food|eat|meat|vegan|vegetarian|diet|meal|beef|chicken/.test(lower)) {
    return CHAT_RESPONSES.food[Math.floor(Math.random() * CHAT_RESPONSES.food.length)];
  }
  if (/energy|electricity|solar|ac|heater|power|appliance/.test(lower)) {
    return CHAT_RESPONSES.energy[Math.floor(Math.random() * CHAT_RESPONSES.energy.length)];
  }
  return CHAT_RESPONSES.default[Math.floor(Math.random() * CHAT_RESPONSES.default.length)];
}

function appendChat(msg, isUser) {
  const win = document.getElementById('chatWindow');
  const div = document.createElement('div');
  div.className = `chat-msg ${isUser ? 'user-msg' : 'ai-msg'}`;
  div.innerHTML = `
    <div class="chat-avatar">${isUser ? '<i data-lucide="user"></i>' : '<i data-lucide="leaf"></i>'}</div>
    <div class="chat-bubble">${msg}</div>
  `;
  win.appendChild(div);
  win.scrollTop = win.scrollHeight;
  lucide.createIcons();
}

function sendChat() {
  const input = document.getElementById('chatInput');
  const msg = input.value.trim();
  if (!msg) return;

  appendChat(msg, true);
  input.value = '';

  // Simulate AI "thinking" delay
  setTimeout(() => {
    const response = getChatResponse(msg);
    appendChat(response, false);
  }, 800 + Math.random() * 600);
}

document.getElementById('chatSendBtn').addEventListener('click', sendChat);
document.getElementById('chatInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') sendChat();
});

// ════════════════════ GOALS ══════════════════════════════════════

document.getElementById('setGoalBtn').addEventListener('click', () => {
  const target = parseFloat(document.getElementById('goalTarget').value);
  const name   = document.getElementById('goalName').value.trim() || 'Monthly Goal';
  if (!target || target <= 0) { showToast('⚠️ Enter a valid target.'); return; }

  state.activeGoal = { name, target, current: 68.4 };  // current from demo data
  renderGoalProgress();
  saveGoal(); // persist to Firestore
  showToast(`🎯 Goal "${name}" set: ${target} kg CO₂e`);
});

function renderGoalProgress() {
  const el = document.getElementById('goalProgressDisplay');
  if (!state.activeGoal) {
    el.innerHTML = `<p class="empty-state"><i data-lucide="target"></i> No active goal. Set one to start tracking!</p>`;
    lucide.createIcons();
    return;
  }

  const { name, target } = state.activeGoal;
  // Current is sum of today's logs + base
  const current = getTodayTotal() + 8.4;
  state.activeGoal.current = current; // update state
  const pct = Math.min(100, (current / target) * 100).toFixed(1);
  const remaining = Math.max(0, target - current).toFixed(1);
  const color = pct >= 90 ? '#ff5252' : pct >= 70 ? '#ffd740' : '#00e676';

  el.innerHTML = `
    <div class="goal-title">🎯 ${name}</div>
    <div class="goal-numbers">
      <span>${current} kg used</span>
      <span>${target} kg target</span>
    </div>
    <div class="goal-bar">
      <div class="goal-fill" style="width: ${pct}%; background: linear-gradient(90deg, ${color}, ${color}aa)"></div>
    </div>
    <div class="goal-remaining">${remaining} kg remaining (${(100 - pct).toFixed(1)}% budget left)</div>
    <div class="stat-change ${parseFloat(pct) < 60 ? 'positive' : 'negative'}" style="margin-top:8px; font-size:0.82rem">
      ${parseFloat(pct) < 60 ? '✅ On track — keep it up!' : parseFloat(pct) < 90 ? '⚠️ Getting close to target' : '🚨 Near limit — take action!'}
    </div>
  `;
}

// ════════════════════ CHALLENGES ════════════════════════════════

const CHALLENGES = [
  { id: 'c1', emoji: '🚴', name: 'Cycle to Work',      desc: 'Cycle instead of driving for 3 days this week.',  reward: '+50 Green Points' },
  { id: 'c2', emoji: '🥦', name: 'Meatless Week',      desc: 'Go vegetarian for all meals for 5 days.',          reward: '+80 Green Points' },
  { id: 'c3', emoji: '💡', name: 'Low Energy Day',     desc: 'Keep household energy under 3 kWh for 2 days.',   reward: '+40 Green Points' },
  { id: 'c4', emoji: '🛍️', name: 'Zero Plastic Week',  desc: 'Avoid all single-use plastic for 7 days.',        reward: '+60 Green Points' },
  { id: 'c5', emoji: '🌳', name: 'Plant a Sapling',    desc: 'Plant or sponsor a tree this month.',             reward: '+100 Green Points' },
  { id: 'c6', emoji: '🚿', name: 'Short Shower',       desc: 'Limit showers to under 5 minutes for 5 days.',    reward: '+30 Green Points' },
];

function renderChallenges() {
  const grid = document.getElementById('challengesGrid');
  if (!grid) return;

  grid.innerHTML = CHALLENGES.map(ch => {
    const done = state.completedChallenges.has(ch.id);
    return `
      <div class="challenge-card ${done ? 'completed' : ''}" id="ch-${ch.id}" onclick="toggleChallenge('${ch.id}')">
        <div class="challenge-header">
          <span class="challenge-emoji">${ch.emoji}</span>
          <span class="challenge-name">${ch.name}</span>
        </div>
        <div class="challenge-desc">${ch.desc}</div>
        <div class="challenge-reward">🏆 ${ch.reward}</div>
        <div class="challenge-status">✅ Challenge Completed!</div>
      </div>
    `;
  }).join('');
}

function toggleChallenge(id) {
  if (state.completedChallenges.has(id)) {
    state.completedChallenges.delete(id);
  } else {
    state.completedChallenges.add(id);
    showToast('🏆 Challenge completed! Green Points earned!');
  }
  renderChallenges();
  saveChallenges(); // persist to Firestore
}

// ════════════════════ LEADERBOARD ════════════════════════════════

function generateLeaderboardData() {
  // User's score based on actual logged data
  const userScore = getWeeklyTotal();
  const userPoints = Math.max(0, 300 - Math.round(userScore * 0.5));

  // Community members (fixed + user)
  const leaderboardData = [
    { name: 'Priya Sharma',   score: 148, points: '320 pts', isMe: false },
    { name: 'Arjun Mehta',    score: 162, points: '295 pts', isMe: false },
    { name: 'You',            score: userScore, points: `${userPoints} pts`, isMe: true },
    { name: 'Sneha Patel',    score: 201, points: '240 pts', isMe: false },
    { name: 'Rohan Nair',     score: 215, points: '210 pts', isMe: false },
    { name: 'Kavya Reddy',    score: 228, points: '185 pts', isMe: false },
  ];

  // Sort by score (ascending = lower emissions = better) and assign ranks
  return leaderboardData.sort((a, b) => a.score - b.score).map((row, idx) => ({
    ...row,
    rank: idx + 1
  }));
}

function renderLeaderboard() {
  const el = document.getElementById('leaderboardList');
  if (!el) return;

  const leaderboardData = generateLeaderboardData();
  const rankClass = ['gold', 'silver', 'bronze'];
  el.innerHTML = leaderboardData.map(row => `
    <div class="lb-row ${row.isMe ? 'me' : ''}">
      <div class="lb-rank ${rankClass[row.rank - 1] || ''}">${row.rank === 1 ? '🥇' : row.rank === 2 ? '🥈' : row.rank === 3 ? '🥉' : `#${row.rank}`}</div>
      <div class="lb-name">${row.name}${row.isMe ? '<span class="lb-you">YOU</span>' : ''}</div>
      <div class="lb-score">${row.score} kg CO₂</div>
      <div class="lb-points">${row.points}</div>
    </div>
  `).join('');
}

// ════════════════════ INIT ═══════════════════════════════════════

function init() {
  updateDate();
  initBreakdownChart();
  updateAIInsight();
  renderTips();
  renderChallenges();
  renderLeaderboard();
  renderActivityList();
  renderLogSummary();
  renderGoalProgress();

  // Lucide icons
  lucide.createIcons();

  // Animate stats on load
  setTimeout(() => {
    document.querySelectorAll('.stat-value').forEach(el => {
      el.style.transition = 'opacity 0.5s';
      el.style.opacity = '1';
    });
  }, 300);

  // Refresh insight every 30s
  setInterval(updateAIInsight, 30000);

  // Boot Firebase (non-blocking — handles offline gracefully)
  initFirebase();

  console.log('%c🌿 EcoAI Carbon Tracker Loaded', 'color:#00e676;font-size:14px;font-weight:bold');
  console.log('%cSDG 13: Climate Action | AI Capstone Project', 'color:#a5d6a7;font-size:11px');
}

window.addEventListener('DOMContentLoaded', init);

// Expose for inline onclick
window.switchSection   = switchSection;
window.removeLog       = removeLog;
window.setChartPeriod  = setChartPeriod;
window.toggleChallenge = toggleChallenge;

// Auth functions exposed for inline handlers
window.showAuthModal   = showAuthModal;
window.hideAuthModal   = hideAuthModal;
window.toggleAuthMode  = toggleAuthMode;
window.handleAuthSubmit = handleAuthSubmit;
window.signInWithGoogle = signInWithGoogle;
window.signOut         = signOut;
window.toggleUserMenu  = toggleUserMenu;
