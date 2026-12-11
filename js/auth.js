// Authentication helpers: signup, login, logout, reset, route protection.

function showMsg(text, type) {
  const el = document.getElementById("msg");
  if (!el) return;
  el.textContent = text;
  el.className = "msg " + type; // "error" or "success"
}

// Tells the next page to play the logo intro.
function markSplash(name) { try { sessionStorage.setItem("sw_splash", name || "1"); } catch (e) {} }

function setLoading(btn, on, label) {
  btn.disabled = on;                       // blocks duplicate submits
  btn.textContent = on ? "Please wait…" : label;
}

// Call at the top of every protected page. Redirects to login if no session.
async function requireAuth() {
  const { data } = await db.auth.getSession();
  if (!data.session) { window.location.href = "login.html"; return null; }
  return data.session.user;
}

async function logout() {
  await db.auth.signOut();
  window.location.href = "login.html";
}

function togglePassword(id) {
  const i = document.getElementById(id);
  i.type = i.type === "password" ? "text" : "password";
}

const signupForm = document.getElementById("signup-form");
if (signupForm) signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = signupForm.querySelector("button[type=submit]");
  const name = signupForm.name.value.trim();
  const email = signupForm.email.value.trim();
  const pw = signupForm.password.value;
  if (name.length < 2) return showMsg("Please enter your full name.", "error");
  if (pw.length < 8) return showMsg("Password must be at least 8 characters.", "error");
  if (pw !== signupForm.confirm.value) return showMsg("Passwords do not match.", "error");
  if (!signupForm.terms.checked) return showMsg("Please accept the privacy terms.", "error");
  setLoading(btn, true, "Create account");
  const { data, error } = await db.auth.signUp({
    email, password: pw,
    options: { data: { full_name: name }, emailRedirectTo: window.location.origin + "/login.html" }
  });
  setLoading(btn, false, "Create account");
  if (error) return showMsg(error.message, "error");
  if (data.session) { markSplash(name); window.location.href = "index.html"; }   // email confirmation off
  else showMsg("Account created! Check your email to verify, then log in.", "success");
});

const loginForm = document.getElementById("login-form");
if (loginForm) loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = loginForm.querySelector("button[type=submit]");
  setLoading(btn, true, "Log in");
  const { data, error } = await db.auth.signInWithPassword({
    email: loginForm.email.value.trim(), password: loginForm.password.value
  });
  setLoading(btn, false, "Log in");
  if (error) return showMsg("Login failed: " + error.message, "error");
  markSplash(data.user?.user_metadata?.full_name);
  window.location.href = "index.html";
});

const forgotForm = document.getElementById("forgot-form");
if (forgotForm) forgotForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = forgotForm.querySelector("button[type=submit]");
  setLoading(btn, true, "Send reset link");
  const { error } = await db.auth.resetPasswordForEmail(forgotForm.email.value.trim(),
    { redirectTo: window.location.origin + "/reset-password.html" });
  setLoading(btn, false, "Send reset link");
  if (error) return showMsg(error.message, "error");
  showMsg("If that email exists, a reset link has been sent.", "success");
});

const resetForm = document.getElementById("reset-form");
if (resetForm) resetForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = resetForm.querySelector("button[type=submit]");
  const pw = resetForm.password.value;
  if (pw.length < 8) return showMsg("Password must be at least 8 characters.", "error");
  if (pw !== resetForm.confirm.value) return showMsg("Passwords do not match.", "error");
  setLoading(btn, true, "Update password");
  const { error } = await db.auth.updateUser({ password: pw });
  setLoading(btn, false, "Update password");
  if (error) return showMsg(error.message, "error");
  showMsg("Password updated. Redirecting…", "success");
  setTimeout(() => (window.location.href = "login.html"), 1500);
});
