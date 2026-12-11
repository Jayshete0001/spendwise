// ---------- Brand: logo, wordmark, favicon and intro splash ----------
let logoCount = 0;
// SVG logo: three rising bars (growth) + a green coin dot (money). Unique gradient id per copy.
function logoMark(size) {
  const id = "lg" + (logoCount++);
  return `<svg class="logo-svg" width="${size}" height="${size}" viewBox="0 0 48 48" role="img" aria-label="SpendWise logo">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B86FF"/><stop offset="1" stop-color="#2346D0"/></linearGradient></defs>
    <rect width="48" height="48" rx="13" fill="url(#${id})"/>
    <rect x="10.5" y="28" width="7" height="10" rx="3" fill="#fff" opacity=".55"/>
    <rect x="20.5" y="22" width="7" height="16" rx="3" fill="#fff" opacity=".8"/>
    <rect x="30.5" y="17" width="7" height="21" rx="3" fill="#fff"/>
    <circle cx="34" cy="10.5" r="3.6" fill="#16A36A" stroke="#fff" stroke-width="1.6"/></svg>`;
}
const brandHtml = (size = 34) => logoMark(size) + '<span class="wm">Spend<b>Wise</b></span>';

// Favicon (the browser tab icon), drawn from the same SVG.
(function () {
  const svg = logoMark(48).replace(' width="48" height="48"', "");
  const l = document.createElement("link");
  l.rel = "icon"; l.href = "data:image/svg+xml," + encodeURIComponent(svg);
  document.head.appendChild(l);
})();

// Full-screen intro: logo pops in, then everything fades out by itself.
function showSplash() {
  if (document.getElementById("splash")) return;
  const s = document.createElement("div");
  s.id = "splash"; s.setAttribute("aria-hidden", "true");
  s.innerHTML = `<div class="splash-in">${logoMark(92)}<div class="splash-name">Spend<b>Wise</b></div><div class="splash-tag">Take control of your money.</div></div>`;
  document.body.appendChild(s);
  const close = () => s.remove();
  s.addEventListener("click", close);     // tap to skip
  setTimeout(close, 2600);
}
document.querySelectorAll("[data-brand]").forEach(el => (el.innerHTML = brandHtml(34)));
// Opening of the login page, and the first page after a successful login.
if (document.getElementById("login-form")) showSplash();
try { if (sessionStorage.getItem("sw_splash")) { sessionStorage.removeItem("sw_splash"); showSplash(); } } catch (e) {}

// Shared helpers used by every app page + the dashboard logic.
let currentProfile = null;
const SYMBOLS = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

// Format a number as money using the user's saved currency.
function money(n) {
  const sym = SYMBOLS[currentProfile?.currency || "INR"];
  return sym + Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
// Escape text before putting it in HTML (stops script injection).
function esc(s) { const d = document.createElement("div"); d.textContent = s ?? ""; return d.innerHTML; }
// Today's date as YYYY-MM-DD in the user's local timezone.
function today() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function toast(text, type) {
  const t = document.createElement("div");
  t.className = "toast " + type; t.textContent = text; t.setAttribute("role", "status");
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
async function loadProfile() {
  const { data, error } = await db.from("profiles").select("*").single(); // RLS: only my row
  if (error) throw error;
  currentProfile = data;
  document.documentElement.dataset.theme = data.theme; // light or dark
  updateNavUser();
  return data;
}
// Navigation: a sidebar on desktop, a top strip + bottom tab bar on phones.
// Each page is [file, label, icon drawing]. Add new pages here.
const NAV_PAGES = [
  ["index.html", "Dashboard", '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'],
  ["transactions.html", "Transactions", '<path d="M7 7h13M16 3l4 4-4 4"/><path d="M17 17H4M8 13l-4 4 4 4"/>'],
  ["budget.html", "Budget", '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1"/>'],
  ["analytics.html", "Analytics", '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>'],
  ["savings.html", "Savings", '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>'],
  ["settings.html", "Settings", '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>']
];
const icon = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

function renderNav(active) {
  document.body.classList.add("app");
  const link = (cls) => NAV_PAGES.map(([h, n, d]) =>
    `<a class="${cls} ${h === active ? "active" : ""}" href="${h}"${h === active ? ' aria-current="page"' : ""}>${icon(d)}<span>${n}</span></a>`).join("");
  document.getElementById("nav").innerHTML =
    `<aside class="side" aria-label="Main navigation">
       <div class="brand">${brandHtml(34)}</div>
       ${link("item")}
       <a class="add" href="transactions.html">+ Add transaction</a>
       <div class="user"><span class="avatar nav-avatar">·</span><span class="nm nav-name">Account</span>
         <button onclick="logout()" title="Logout" aria-label="Logout">${icon('<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>')}</button></div>
     </aside>
     <header class="mtop"><div class="brand">${brandHtml(34)}</div>
       <a href="settings.html" class="avatar nav-avatar" aria-label="Settings">·</a></header>
     <nav class="tabbar" aria-label="Main navigation">${link("tab")}</nav>`;
  updateNavUser();
}
// Fills in the user's name and first letter once the profile has loaded.
function updateNavUser() {
  const name = currentProfile?.full_name || "";
  document.querySelectorAll(".nav-avatar").forEach(el => el.textContent = (name[0] || "·").toUpperCase());
  document.querySelectorAll(".nav-name").forEach(el => el.textContent = name || "Account");
}

// ---------- Dashboard ----------
async function initDashboard() {
  const user = await requireAuth();
  if (!user) return;
  renderNav("index.html");
  try {
    const p = await loadProfile();
    const { data: txs, error } = await db.from("transactions").select("*, categories(name)");
    if (error) throw error;
    // Array methods do the math: filter picks rows, reduce adds them up.
    const sum = (type, list) => list.filter(t => t.type === type).reduce((s, t) => s + Number(t.amount), 0);
    const income = sum("income", txs), expense = sum("expense", txs);
    const monthTxs = txs.filter(t => t.transaction_date.startsWith(today().slice(0, 7)));
    const monthExpense = sum("expense", monthTxs), monthIncome = sum("income", monthTxs);
    document.getElementById("welcome").textContent = "Welcome, " + (p.full_name || "friend") + " 👋";
    document.getElementById("today").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    document.getElementById("balance").textContent = money(Number(p.starting_balance) + income - expense);
    document.getElementById("income").textContent = money(income);
    document.getElementById("expense").textContent = money(expense);
    document.getElementById("budget").textContent = p.monthly_budget ? money(p.monthly_budget - monthExpense) : "Not set";
    document.getElementById("month").textContent = "This month: " + money(monthIncome) + " in, " + money(monthExpense) + " out, saved " + money(monthIncome - monthExpense);
    const recent = [...txs].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date)).slice(0, 5);
    document.getElementById("recent").innerHTML = recent.length ? recent.map(t =>
      `<li class="tx"><div><strong>${esc(t.title)}</strong><small>${esc(t.categories?.name || "Uncategorised")} · ${t.transaction_date}</small></div>
       <span class="amt ${t.type}">${t.type === "income" ? "+" : "−"}${money(t.amount)}</span></li>`).join("")
      : `<li class="card empty"><h2>Add your first transaction</h2><p>Record income or an expense to see your money story here.</p><a class="btn" href="transactions.html">Add transaction</a></li>`;
    document.getElementById("app").hidden = false;
  } catch (e) {
    toast("Could not load your data. Check your internet and refresh.", "error");
    console.error(e);
  }
}
if (document.getElementById("dash")) initDashboard();
