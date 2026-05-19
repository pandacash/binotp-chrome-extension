/* ============================================
   BinOTP Chrome Extension - Main Logic
   ============================================ */

const API_BASE = 'https://binotp.com/api/v1';
let state = {
  apiKey: '',
  balance: 0,
  countries: [],
  services: [],
  selectedCountry: null,
  selectedService: null,
  currentRental: null, // { orderId, phone, service, country, price, expiresAt }
  pollInterval: null,
  timerInterval: null,
};

// ===== INIT =====
document.addEventListener('DOMContentLoaded', async () => {
  bindEvents();
  const stored = await chromeStorage.get('apiKey');
  if (stored.apiKey) {
    state.apiKey = stored.apiKey;
    await loadUserData();
  } else {
    showSettings();
  }
});

// ===== CHROME STORAGE HELPERS =====
const chromeStorage = {
  get: (key) => new Promise(r => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.get(key, r);
    } else {
      // Fallback for testing outside Chrome
      const val = localStorage.getItem(key);
      r({ [key]: val || '' });
    }
  }),
  set: (obj) => new Promise(r => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set(obj, r);
    } else {
      Object.entries(obj).forEach(([k, v]) => localStorage.setItem(k, v));
      r();
    }
  }),
  remove: (key) => new Promise(r => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.remove(key, r);
    } else {
      localStorage.removeItem(key);
      r();
    }
  }),
};

// ===== API CALLS =====
async function apiCall(endpoint, method = 'GET', body = null) {
  const url = new URL(`${API_BASE}${endpoint}`);
  if (method === 'GET') url.searchParams.set('apikey', state.apiKey);

  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) {
    opts.body = JSON.stringify({ ...body, apikey: state.apiKey });
  }

  try {
    const res = await fetch(url.toString(), opts);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Lỗi không xác định');
    return data;
  } catch (err) {
    if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
      throw new Error('Không thể kết nối đến server BinOTP');
    }
    throw err;
  }
}

// ===== LOAD USER DATA =====
async function loadUserData() {
  showLoading(true);
  try {
    const [me, countriesData] = await Promise.all([
      apiCall('/me'),
      apiCall('/countries'),
    ]);
    state.balance = me.balance;
    state.countries = countriesData.countries || [];
    updateBalanceDisplay();
    renderCountries();

    // Check for active rental from storage
    const stored = await chromeStorage.get('currentRental');
    if (stored.currentRental) {
      try {
        const rental = JSON.parse(stored.currentRental);
        if (rental.expiresAt && new Date(rental.expiresAt) > new Date()) {
          state.currentRental = rental;
          showActiveRental();
        } else {
          await chromeStorage.remove('currentRental');
        }
      } catch { /* ignore */ }
    }

    // Load active orders for badge
    loadActiveOrders();
  } catch (err) {
    toast(err.message, 'error');
    if (err.message.includes('Invalid') || err.message.includes('API key')) {
      showSettings();
    }
  } finally {
    showLoading(false);
  }
}

// ===== BALANCE DISPLAY =====
function updateBalanceDisplay() {
  document.getElementById('balance-amount').textContent = `$${state.balance.toFixed(2)}`;
}

// ===== RENDER COUNTRIES =====
function renderCountries() {
  const dropdown = document.getElementById('country-dropdown');
  dropdown.innerHTML = state.countries.map(c =>
    `<div class="select-option" data-code="${c.code}" data-name="${c.name}" data-flag="${c.flagEmoji || '🌐'}">
      <span class="flag">${c.flagEmoji || '🌐'}</span>
      <span class="name">${c.name}</span>
    </div>`
  ).join('');
}

// ===== RENDER SERVICES WITH PRICES =====
async function loadServicesForCountry(countryCode) {
  try {
    const [servicesData, pricesData] = await Promise.all([
      apiCall('/services'),
      apiCall(`/prices?country=${countryCode}`),
    ]);

    const priceMap = {};
    (pricesData.prices || []).forEach(p => {
      priceMap[p.service] = p.price;
    });

    // Only show services that have pricing for this country
    state.services = (servicesData.services || [])
      .filter(s => priceMap[s.code] !== undefined)
      .map(s => ({ ...s, price: priceMap[s.code] }));

    renderServices();
    document.getElementById('service-group').style.display = 'block';
  } catch (err) {
    toast('Không thể tải danh sách dịch vụ', 'error');
  }
}

function renderServices() {
  const dropdown = document.getElementById('service-dropdown');
  dropdown.innerHTML = state.services.map(s =>
    `<div class="select-option" data-code="${s.code}" data-name="${s.name}" data-price="${s.price}">
      <span class="name">${s.name}</span>
      <span class="price-tag">$${s.price.toFixed(2)}</span>
    </div>`
  ).join('');
}

// ===== RENT NUMBER =====
async function rentNumber() {
  if (!state.selectedCountry || !state.selectedService) {
    toast('Vui lòng chọn quốc gia và dịch vụ', 'error');
    return;
  }

  const btn = document.getElementById('btn-rent');
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner" style="width:16px;height:16px;border-width:2px"></div> Đang thuê...';

  try {
    const result = await apiCall('/rent-number', 'POST', {
      service: state.selectedService.code,
      country: state.selectedCountry.code,
    });

    state.currentRental = {
      orderId: result.orderId,
      phone: result.phone,
      service: state.selectedService.name,
      serviceCode: state.selectedService.code,
      country: state.selectedCountry.name,
      countryCode: state.selectedCountry.code,
      price: result.price,
      expiresAt: result.expiresAt,
    };

    await chromeStorage.set({ currentRental: JSON.stringify(state.currentRental) });

    // Refresh balance
    try {
      const me = await apiCall('/me');
      state.balance = me.balance;
      updateBalanceDisplay();
    } catch { /* ignore */ }

    showActiveRental();
    toast('Thuê số thành công!', 'success');
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg> Thuê Số Ngay`;
  }
}

// ===== SHOW ACTIVE RENTAL =====
function showActiveRental() {
  const r = state.currentRental;
  if (!r) return;

  document.getElementById('active-rental').style.display = 'block';
  document.getElementById('rent-action').style.display = 'none';
  document.getElementById('service-group').style.display = 'none';
  document.querySelector('#country-select').style.display = 'none';
  document.querySelector('#tab-rent .form-group').style.display = 'none';

  document.getElementById('rental-service-name').textContent = `${r.service} • ${r.country}`;
  document.getElementById('rental-phone').textContent = r.phone;
  document.getElementById('sms-status').style.display = 'block';
  document.getElementById('sms-result').style.display = 'none';

  startTimer();
  startPolling();
}

// ===== HIDE RENTAL (reset) =====
function hideRental() {
  stopPolling();
  stopTimer();
  state.currentRental = null;
  chromeStorage.remove('currentRental');

  document.getElementById('active-rental').style.display = 'none';
  document.getElementById('rent-action').style.display = 'none';
  document.getElementById('service-group').style.display = 'none';
  document.querySelector('#country-select').style.display = 'block';
  document.querySelector('#tab-rent .form-group').style.display = 'block';

  // Reset selections
  state.selectedCountry = null;
  state.selectedService = null;
  document.getElementById('country-search').value = '';
  document.getElementById('service-search').value = '';
}

// ===== POLLING SMS =====
function startPolling() {
  stopPolling();
  pollSms(); // immediate first check
  state.pollInterval = setInterval(pollSms, 5000);
}

function stopPolling() {
  if (state.pollInterval) {
    clearInterval(state.pollInterval);
    state.pollInterval = null;
  }
}

async function pollSms() {
  if (!state.currentRental) return;
  try {
    const result = await apiCall(`/get-sms?orderId=${state.currentRental.orderId}`);

    if (result.smsCode) {
      stopPolling();
      document.getElementById('sms-status').style.display = 'none';
      document.getElementById('sms-result').style.display = 'block';
      document.getElementById('otp-code').textContent = result.smsCode;
      toast('🎉 Đã nhận mã OTP!', 'success');
    }

    if (result.status === 'expired' || result.status === 'cancelled') {
      stopPolling();
      stopTimer();
      if (result.refunded) {
        toast(`Đã hoàn $${result.refunded.toFixed(2)}`, 'info');
        // Refresh balance
        try {
          const me = await apiCall('/me');
          state.balance = me.balance;
          updateBalanceDisplay();
        } catch { /* ignore */ }
      }
      setTimeout(() => hideRental(), 2000);
    }
  } catch { /* ignore polling errors */ }
}

// ===== TIMER =====
function startTimer() {
  stopTimer();
  updateTimerDisplay();
  state.timerInterval = setInterval(updateTimerDisplay, 1000);
}

function stopTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
}

function updateTimerDisplay() {
  if (!state.currentRental?.expiresAt) return;
  const remaining = Math.max(0, new Date(state.currentRental.expiresAt) - new Date());
  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  const el = document.getElementById('rental-timer');
  el.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
  el.classList.toggle('urgent', remaining < 120000);

  if (remaining <= 0) {
    stopTimer();
    el.textContent = 'Hết hạn';
  }
}

// ===== CANCEL ORDER =====
async function cancelOrder() {
  if (!state.currentRental) return;
  showLoading(true);
  try {
    const result = await apiCall('/cancel', 'POST', { orderId: state.currentRental.orderId });
    if (result.refunded) {
      toast(`Đã huỷ & hoàn $${result.refunded.toFixed(2)}`, 'success');
      try {
        const me = await apiCall('/me');
        state.balance = me.balance;
        updateBalanceDisplay();
      } catch { /* ignore */ }
    } else {
      toast('Đã huỷ đơn', 'info');
    }
    hideRental();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    showLoading(false);
  }
}

// ===== LOAD ACTIVE ORDERS =====
async function loadActiveOrders() {
  try {
    const data = await apiCall('/orders?limit=20');
    const activeOrders = (data.orders || []).filter(o => o.status === 'waiting_sms');
    const allOrders = data.orders || [];

    renderActiveOrders(activeOrders);
    renderHistory(allOrders);

    // Update badge
    const activeTab = document.querySelector('[data-tab="active"]');
    const existingBadge = activeTab.querySelector('.badge');
    if (existingBadge) existingBadge.remove();
    if (activeOrders.length > 0) {
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = activeOrders.length;
      activeTab.appendChild(badge);
    }
  } catch { /* ignore */ }
}

function renderActiveOrders(orders) {
  const container = document.getElementById('active-orders-list');
  if (orders.length === 0) {
    container.innerHTML = `<div class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18.01"/></svg>
      <p>Chưa có đơn đang hoạt động</p>
    </div>`;
    return;
  }
  container.innerHTML = orders.map(o => orderItemHtml(o)).join('');
  container.querySelectorAll('.order-item').forEach(el => {
    el.addEventListener('click', () => {
      const orderId = el.dataset.orderId;
      // Switch to rent tab and show this order
      const order = orders.find(o => o.orderId === orderId);
      if (order) {
        state.currentRental = {
          orderId: order.orderId,
          phone: order.phone,
          service: order.serviceName,
          serviceCode: order.service,
          country: order.country,
          price: order.price,
          expiresAt: null, // Unknown from orders list
        };
        switchTab('rent');
        showActiveRental();
      }
    });
  });
}

function renderHistory(orders) {
  const container = document.getElementById('history-list');
  if (orders.length === 0) {
    container.innerHTML = `<div class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>
      <p>Chưa có lịch sử đơn hàng</p>
    </div>`;
    return;
  }
  container.innerHTML = orders.map(o => orderItemHtml(o)).join('');
}

function orderItemHtml(o) {
  const statusText = { waiting_sms: 'Đang chờ', completed: 'Hoàn tất', expired: 'Hết hạn', cancelled: 'Đã huỷ' };
  const statusClass = { waiting_sms: 'status-waiting', completed: 'status-completed', expired: 'status-expired', cancelled: 'status-cancelled' };
  const date = new Date(o.createdAt);
  const timeStr = `${date.getHours()}:${date.getMinutes().toString().padStart(2,'0')} ${date.getDate()}/${date.getMonth()+1}`;

  return `<div class="order-item" data-order-id="${o.orderId}">
    <div class="order-icon">📱</div>
    <div class="order-info">
      <div class="order-name">${o.serviceName || o.service}</div>
      <div class="order-detail">${o.phone || '--'} • ${timeStr}</div>
    </div>
    <div class="order-meta">
      <span class="order-price">$${o.price.toFixed(2)}</span>
      <span class="status-badge ${statusClass[o.status] || ''}">${statusText[o.status] || o.status}</span>
    </div>
  </div>`;
}

// ===== SETTINGS =====
function showSettings() {
  document.getElementById('settings-overlay').style.display = 'block';
  document.getElementById('input-apikey').value = state.apiKey;
  document.getElementById('btn-logout').style.display = state.apiKey ? 'flex' : 'none';
}

function hideSettings() {
  document.getElementById('settings-overlay').style.display = 'none';
}

async function saveApiKey() {
  const input = document.getElementById('input-apikey');
  const key = input.value.trim();
  if (!key) { toast('Vui lòng nhập API Key', 'error'); return; }

  showLoading(true);
  try {
    // Test connection
    state.apiKey = key;
    const me = await apiCall('/me');

    await chromeStorage.set({ apiKey: key });
    state.balance = me.balance;
    updateBalanceDisplay();

    showConnectionStatus(`✅ Kết nối thành công! Xin chào ${me.username || me.email}`, 'success');
    document.getElementById('btn-logout').style.display = 'flex';
    toast('Đã lưu API Key thành công', 'success');

    // Load data
    await loadUserData();
    setTimeout(hideSettings, 1500);
  } catch (err) {
    state.apiKey = '';
    showConnectionStatus(`❌ ${err.message}`, 'error');
  } finally {
    showLoading(false);
  }
}

async function testConnection() {
  const input = document.getElementById('input-apikey');
  const key = input.value.trim() || state.apiKey;
  if (!key) { toast('Vui lòng nhập API Key', 'error'); return; }

  const oldKey = state.apiKey;
  state.apiKey = key;
  try {
    const me = await apiCall('/me');
    showConnectionStatus(`✅ Kết nối OK! User: ${me.username || me.email} | Số dư: $${me.balance.toFixed(2)}`, 'success');
  } catch (err) {
    showConnectionStatus(`❌ ${err.message}`, 'error');
  } finally {
    state.apiKey = oldKey || key;
  }
}

async function logout() {
  await chromeStorage.remove('apiKey');
  await chromeStorage.remove('currentRental');
  state.apiKey = '';
  state.balance = 0;
  state.countries = [];
  state.services = [];
  hideRental();
  updateBalanceDisplay();
  document.getElementById('balance-amount').textContent = '--';
  showConnectionStatus('', '');
  document.getElementById('connection-status').style.display = 'none';
  document.getElementById('btn-logout').style.display = 'none';
  document.getElementById('input-apikey').value = '';
  toast('Đã đăng xuất', 'info');
}

function showConnectionStatus(msg, type) {
  const el = document.getElementById('connection-status');
  el.style.display = msg ? 'block' : 'none';
  el.className = `connection-status ${type}`;
  el.textContent = msg;
}

// ===== EVENT BINDINGS =====
function bindEvents() {
  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Settings
  document.getElementById('btn-settings').addEventListener('click', showSettings);
  document.getElementById('btn-close-settings').addEventListener('click', hideSettings);
  document.getElementById('btn-save-apikey').addEventListener('click', saveApiKey);
  document.getElementById('btn-test-connection').addEventListener('click', testConnection);
  document.getElementById('btn-logout').addEventListener('click', logout);

  // Toggle API key visibility
  document.getElementById('btn-toggle-apikey').addEventListener('click', () => {
    const input = document.getElementById('input-apikey');
    input.type = input.type === 'password' ? 'text' : 'password';
  });

  // Country search dropdown
  setupSearchDropdown('country-search', 'country-dropdown', (option) => {
    state.selectedCountry = { code: option.dataset.code, name: option.dataset.name };
    document.getElementById('country-search').value = `${option.dataset.flag} ${option.dataset.name}`;
    state.selectedService = null;
    document.getElementById('service-search').value = '';
    document.getElementById('rent-action').style.display = 'none';
    loadServicesForCountry(option.dataset.code);
  });

  // Service search dropdown
  setupSearchDropdown('service-search', 'service-dropdown', (option) => {
    state.selectedService = { code: option.dataset.code, name: option.dataset.name, price: parseFloat(option.dataset.price) };
    document.getElementById('service-search').value = option.dataset.name;
    document.getElementById('rent-price').textContent = `$${parseFloat(option.dataset.price).toFixed(2)}`;
    document.getElementById('rent-action').style.display = 'block';
  });

  // Rent button
  document.getElementById('btn-rent').addEventListener('click', rentNumber);

  // Cancel rental
  document.getElementById('btn-cancel-rental').addEventListener('click', cancelOrder);

  // Copy buttons
  document.getElementById('btn-copy-phone').addEventListener('click', () => {
    copyToClipboard(state.currentRental?.phone, document.getElementById('btn-copy-phone'));
  });
  document.getElementById('btn-copy-otp').addEventListener('click', () => {
    copyToClipboard(document.getElementById('otp-code').textContent, document.getElementById('btn-copy-otp'));
  });
}

// ===== SEARCH DROPDOWN HELPER =====
function setupSearchDropdown(inputId, dropdownId, onSelect) {
  const input = document.getElementById(inputId);
  const dropdown = document.getElementById(dropdownId);

  function positionDropdown() {
    const rect = input.getBoundingClientRect();
    dropdown.style.top = (rect.bottom + 4) + 'px';
    dropdown.style.left = rect.left + 'px';
    dropdown.style.width = rect.width + 'px';
  }

  input.addEventListener('focus', () => {
    positionDropdown();
    dropdown.classList.add('open');
  });
  input.addEventListener('input', () => {
    const q = input.value.toLowerCase();
    dropdown.querySelectorAll('.select-option').forEach(opt => {
      const name = (opt.dataset.name || opt.querySelector('.name')?.textContent || '').toLowerCase();
      opt.style.display = name.includes(q) ? 'flex' : 'none';
    });
    positionDropdown();
    dropdown.classList.add('open');
  });

  dropdown.addEventListener('click', (e) => {
    const option = e.target.closest('.select-option');
    if (option) {
      dropdown.querySelectorAll('.select-option').forEach(o => o.classList.remove('selected'));
      option.classList.add('selected');
      dropdown.classList.remove('open');
      onSelect(option);
    }
  });

  // Close dropdown on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest(`#${inputId}`) && !e.target.closest(`#${dropdownId}`)) {
      dropdown.classList.remove('open');
    }
  });
}

// ===== TAB SWITCHING =====
function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tabName}`));

  if (tabName === 'history' || tabName === 'active') {
    loadActiveOrders();
  }
}

// ===== UTILITIES =====
function copyToClipboard(text, btnEl) {
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => {
    if (btnEl) {
      btnEl.classList.add('copied');
      setTimeout(() => btnEl.classList.remove('copied'), 1500);
    }
    toast('Đã copy!', 'success');
  });
}

function showLoading(show) {
  document.getElementById('loading-overlay').style.display = show ? 'flex' : 'none';
}

function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => el.remove(), 300);
  }, 3000);
}
