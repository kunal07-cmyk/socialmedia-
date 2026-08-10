// ============================================================
//  instagram.js — Instagram OAuth Login & Account Connect
//
//  HOW IT WORKS:
//  1. User clicks "Continue with Instagram"
//  2. Redirected to Instagram authorization page
//  3. Instagram redirects back to your site with ?code=...
//  4. Your backend exchanges code for access token
//  5. User profile is fetched and saved
//
//  SETUP REQUIRED (one-time):
//  1. Go to https://developers.facebook.com/
//  2. Create App → Select "Consumer" type
//  3. Add "Instagram Basic Display" product
//  4. Add your redirect URI (e.g. http://localhost:5000/auth/instagram/callback)
//  5. Copy your Instagram App ID below
// ============================================================

// ── ⚙️  CONFIG — change these to your values ──────────────
const INSTAGRAM_CONFIG = {
  appId:       'YOUR_INSTAGRAM_APP_ID',       // From Meta Developer Dashboard
  redirectUri: 'http://localhost:5000/auth/instagram/callback',  // Must match exactly in Meta dashboard
  scope:       'user_profile,user_media',     // Permissions requested
  apiBase:     'http://localhost:5000/api',   // Your backend
};
// ────────────────────────────────────────────────────────────

// ── Step 1: Redirect user to Instagram login ──────────────
function loginWithInstagram() {
  const btn = document.getElementById('ig-login-btn');
  if (btn) { btn.classList.add('loading'); btn.textContent = 'Redirecting…'; }

  // Save current page so we can return after login
  sessionStorage.setItem('ig_return_page', window.location.href);

  // Build Instagram OAuth URL
  const params = new URLSearchParams({
    client_id:     INSTAGRAM_CONFIG.appId,
    redirect_uri:  INSTAGRAM_CONFIG.redirectUri,
    scope:         INSTAGRAM_CONFIG.scope,
    response_type: 'code',
    state:         generateState()   // CSRF protection
  });

  const instagramAuthUrl = `https://api.instagram.com/oauth/authorize?${params.toString()}`;
  window.location.href = instagramAuthUrl;
}

// ── Step 2: Check if we're back from Instagram (has ?code=) ──
function checkInstagramCallback() {
  const urlParams = new URLSearchParams(window.location.search);
  const code  = urlParams.get('code');
  const error = urlParams.get('error');
  const state = urlParams.get('state');

  if (error) {
    showIgAlert('Instagram login was cancelled or failed. Please try again.', 'error');
    cleanUrl();
    return;
  }

  if (!code) {
    // No callback — check if already connected from a previous session
    checkSavedInstagramAccount();
    return;
  }

  // Validate CSRF state
  const savedState = sessionStorage.getItem('ig_oauth_state');
  if (state && savedState && state !== savedState) {
    showIgAlert('Security check failed. Please try again.', 'error');
    cleanUrl();
    return;
  }

  // Exchange code for token via your backend
  exchangeCodeForToken(code);
}

// ── Step 3: Send code to backend → get token + profile ────
async function exchangeCodeForToken(code) {
  showIgAlert('Connecting your Instagram account…', 'info');

  try {
    const res  = await fetch(`${INSTAGRAM_CONFIG.apiBase}/auth/instagram`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        code,
        redirect_uri: INSTAGRAM_CONFIG.redirectUri
      })
    });

    const data = await res.json();

    if (!res.ok) {
      showIgAlert(data.message || 'Instagram connection failed. Try again.', 'error');
      cleanUrl();
      return;
    }

    // ✅ Success — save Instagram profile to localStorage
    const igProfile = {
      id:           data.instagram_id,
      username:     data.username,
      name:         data.name        || data.username,
      profilePic:   data.profile_pic || null,
      accessToken:  data.access_token,
      connectedAt:  new Date().toISOString()
    };

    localStorage.setItem('ig_profile', JSON.stringify(igProfile));

    // Also save token to existing auth if logging in via Instagram
    if (data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user',  JSON.stringify(data.user));
    }

    cleanUrl();
    showConnectedBadge(igProfile);
    showIgAlert(`✅ Instagram @${igProfile.username} connected!`, 'success');

    // If this was a login action, redirect to dashboard
    if (data.token) {
      setTimeout(() => { window.location.href = 'dashboard.html'; }, 1200);
    }

  } catch (err) {
    console.error('Instagram OAuth error:', err);
    showIgAlert('Could not connect to server. Is your backend running?', 'error');
    cleanUrl();
  }
}

// ── Check if Instagram already connected (saved session) ──
function checkSavedInstagramAccount() {
  try {
    const saved = JSON.parse(localStorage.getItem('ig_profile') || 'null');
    if (saved && saved.username) {
      showConnectedBadge(saved);
    }
  } catch {}
}

// ── Show connected account badge ──────────────────────────
function showConnectedBadge(profile) {
  const wrap = document.getElementById('ig-connected');
  if (!wrap) return;

  const avatarHTML = profile.profilePic
    ? `<img src="${escHtml(profile.profilePic)}" alt="profile"/>`
    : `<div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#f58529,#dd2a7b);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px">${(profile.username[0] || 'I').toUpperCase()}</div>`;

  wrap.style.display = 'block';
  wrap.innerHTML = `
    <div class="ig-connected-badge">
      ${avatarHTML}
      <div class="ig-info">
        <div class="ig-name">${escHtml(profile.name || profile.username)}</div>
        <div class="ig-handle">@${escHtml(profile.username)} · Instagram Connected ✓</div>
      </div>
      <button class="ig-disconnect" onclick="disconnectInstagram()">Disconnect</button>
    </div>`;

  // Update the login button to show connected state
  const btn = document.getElementById('ig-login-btn');
  if (btn) {
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="2" width="20" height="20" rx="5" stroke="white" stroke-width="2"/>
        <circle cx="12" cy="12" r="4" stroke="white" stroke-width="2"/>
        <circle cx="17.5" cy="6.5" r="1.25" fill="white"/>
      </svg>
      Instagram Connected ✓`;
    btn.style.opacity = '0.7';
    btn.style.cursor  = 'default';
    btn.onclick       = null;
  }
}

// ── Disconnect Instagram ───────────────────────────────────
function disconnectInstagram() {
  if (!confirm('Disconnect your Instagram account?')) return;

  localStorage.removeItem('ig_profile');

  const wrap = document.getElementById('ig-connected');
  if (wrap) wrap.style.display = 'none';

  const btn = document.getElementById('ig-login-btn');
  if (btn) {
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="2" width="20" height="20" rx="5" stroke="white" stroke-width="2"/>
        <circle cx="12" cy="12" r="4" stroke="white" stroke-width="2"/>
        <circle cx="17.5" cy="6.5" r="1.25" fill="white"/>
      </svg>
      Continue with Instagram`;
    btn.style.opacity = '';
    btn.style.cursor  = '';
    btn.onclick       = loginWithInstagram;
  }

  showIgAlert('Instagram account disconnected.', 'info');
}

// ── Show alert message on login page ──────────────────────
function showIgAlert(msg, type = 'info') {
  // Reuse existing alert box if present, else create one below social buttons
  let box = document.getElementById('alert-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'ig-alert';
    const socialBtns = document.querySelector('.social-btns');
    if (socialBtns) socialBtns.after(box);
    else document.querySelector('.form-card')?.appendChild(box);
  }

  const colors = {
    success: { bg: '#f0fdf4', border: '#86efac', text: '#15803d' },
    error:   { bg: '#fef2f2', border: '#fca5a5', text: '#dc2626' },
    info:    { bg: '#eff6ff', border: '#93c5fd', text: '#1d4ed8' }
  };
  const c = colors[type] || colors.info;

  box.style.cssText = `
    display:block; margin-top:12px; padding:10px 14px;
    background:${c.bg}; border:1.5px solid ${c.border};
    border-radius:10px; font-size:13px; font-weight:600;
    color:${c.text}; animation:fadeIn 0.3s ease;`;
  box.textContent = msg;
  box.classList.remove('hidden');

  if (type === 'success' || type === 'info') {
    setTimeout(() => { box.style.display = 'none'; }, 4000);
  }
}

// ── CSRF state helper ──────────────────────────────────────
function generateState() {
  const state = Math.random().toString(36).substring(2) + Date.now().toString(36);
  sessionStorage.setItem('ig_oauth_state', state);
  return state;
}

// ── Clean ?code= from URL bar after callback ──────────────
function cleanUrl() {
  const clean = window.location.origin + window.location.pathname;
  window.history.replaceState({}, document.title, clean);
}

// ── Safe HTML escape ──────────────────────────────────────
function escHtml(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── Export getInstagramProfile for dashboard use ──────────
function getInstagramProfile() {
  try {
    return JSON.parse(localStorage.getItem('ig_profile') || 'null');
  } catch { return null; }
}

appId: 'kunalmahajn64' // from Meta dashboard