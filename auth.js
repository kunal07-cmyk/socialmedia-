// ============================================
//  SocialPulse — auth.js  (COMPLETE FIXED)
// ============================================

const API = `${window.location.origin}/api`;

// ── LOGIN FORM ────────────────────────────────
function initLoginForm() {
  const form   = document.getElementById("login-form");
  const pwInp  = document.getElementById("password");
  const toggle = document.getElementById("toggle-pw");

  if (toggle && pwInp) {
    toggle.addEventListener("click", () => {
      pwInp.type = pwInp.type === "password" ? "text" : "password";
    });
  }

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();

    const email    = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const remember = document.getElementById("remember")?.checked;

    let ok = true;
    if (!email || !email.includes("@")) {
      showFieldError("email-error", "Enter a valid email address"); ok = false;
    }
    if (!password) {
      showFieldError("pw-error", "Enter your password"); ok = false;
    }
    if (!ok) return;

    setBtnLoading(true, "login-btn");

    try {
      const res  = await fetch(`${API}/auth/login`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (data.success && data.token) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem("token", data.token);
        storage.setItem("user", JSON.stringify(data.user));
        window.location.href = "dashboard.html";
      } else {
        showAlert(data.message || "Invalid email or password.", "error");
      }
    } catch (err) {
      showAlert("Cannot connect to server. Is it running on port 5000?", "error");
    } finally {
      setBtnLoading(false, "login-btn");
    }
  });
}

// ── DEMO LOGIN ────────────────────────────────
async function demoLogin() {
  setBtnLoading(true, "login-btn");
  clearErrors();
  try {
    const res  = await fetch(`${API}/auth/login`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ email: "demo@socialpulse.com", password: "demo1234" })
    });
    const data = await res.json();
    if (data.success && data.token) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("user",  JSON.stringify(data.user));
      window.location.href = "dashboard.html";
    } else {
      showAlert("Demo login failed: " + (data.message || "Check server"), "error");
    }
  } catch (err) {
    showAlert("Cannot connect to server. Make sure 'node server.js' is running.", "error");
  } finally {
    setBtnLoading(false, "login-btn");
  }
}

// ── SIGNUP FORM ───────────────────────────────
function initSignupForm() {
  const form   = document.getElementById("signup-form");
  const pwInp  = document.getElementById("password");
  const toggle = document.getElementById("toggle-pw");

  if (toggle && pwInp) {
    toggle.addEventListener("click", () => {
      pwInp.type = pwInp.type === "password" ? "text" : "password";
    });
  }
  if (pwInp) {
    pwInp.addEventListener("input", () => updateStrength(pwInp.value));
  }
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();

    const firstName = document.getElementById("first-name")?.value.trim();
    const lastName  = document.getElementById("last-name")?.value.trim() || "";
    const email     = document.getElementById("email")?.value.trim().toLowerCase();
    const username  = document.getElementById("username")?.value.trim();
    const password  = document.getElementById("password")?.value;
    const confirm   = document.getElementById("confirm-password")?.value;
    const terms     = document.getElementById("terms")?.checked;

    let ok = true;
    if (!firstName)                     { showFieldError("fname-error",  "First name required");     ok = false; }
    if (!email || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) { showFieldError("email-error",  "Valid email required");    ok = false; }
    if (!username || !/^[a-zA-Z0-9_.]{3,30}$/.test(username)) { showFieldError("username-error", "Use 3–30 letters, numbers, dots or underscores"); ok = false; }
    if (!password || password.length < 8){ showFieldError("pw-error",    "Minimum 8 characters");   ok = false; }
    if (password !== confirm)            { showFieldError("cpw-error",   "Passwords do not match");  ok = false; }
    if (!terms)                          { showFieldError("terms-error", "Accept the terms first"); ok = false; }
    if (!ok) return;

    setBtnLoading(true, "signup-btn");

    try {
      const res  = await fetch(`${API}/auth/signup`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ firstName, lastName, email, username, password })
      });
      const data = await res.json();
      if (data.success && data.token) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user",  JSON.stringify(data.user));
        window.location.href = "dashboard.html";
      } else {
        showAlert(data.message || "Signup failed.", "error");
      }
    } catch {
      showAlert("Cannot connect to server.", "error");
    } finally {
      setBtnLoading(false, "signup-btn");
    }
  });
}

// ── PASSWORD STRENGTH ─────────────────────────
function updateStrength(pw) {
  let score = 0;
  if (pw.length >= 8)        score++;
  if (/[0-9]/.test(pw))      score++;
  if (/[A-Z]/.test(pw))      score++;
  if (/[!@#$%^&*]/.test(pw)) score++;

  const colors = ["#EF4444","#F59E0B","#3B7CF4","#10B981"];
  const labels = ["Too short","Weak","Good","Strong"];

  [1,2,3,4].forEach(n => {
    const bar = document.getElementById(`bar${n}`);
    if (bar) bar.style.background = n <= score ? colors[score-1] : "#E2E8F0";
  });
  const lbl = document.getElementById("strength-label");
  if (lbl) lbl.textContent = pw ? (labels[score-1] || "Too short") : "Enter a password";
}

// ── HELPERS ───────────────────────────────────
function showAlert(msg, type = "error") {
  const box = document.getElementById("alert-box");
  if (!box) return;
  box.textContent = msg;
  box.className   = `alert ${type}`;
  box.classList.remove("hidden");
}
function showFieldError(id, msg) {
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
}
function clearErrors() {
  document.querySelectorAll(".field-error").forEach(el => el.textContent = "");
  const box = document.getElementById("alert-box");
  if (box) { box.textContent = ""; box.classList.add("hidden"); }
}
function setBtnLoading(on, btnId) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = on;
  const txt    = btn.querySelector(".btn-text");
  const loader = btn.querySelector(".btn-loader");
  if (txt)    txt.classList.toggle("hidden", on);
  if (loader) loader.classList.toggle("hidden", !on);
}