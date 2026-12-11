// ---------- Brand: logo, wordmark, favicon and intro splash ----------
let logoCount = 0;
// SVG logo: a wallet with a clasp and a sparkle. onLight=true gives the navy version for white backgrounds.
function logoMark(size, onLight) {
  const body = onLight ? "#101B3D" : "#FFFFFF", flap = onLight ? "#315EED" : "#BFD0FF";
  const clasp = "#315EED", dot = "#FFFFFF", spark = onLight ? "#315EED" : "#8FB0FF";
  return `<svg class="logo-svg" xmlns="http://www.w3.org/2000/svg" width="${Math.round(size * 1.08)}" height="${size}" viewBox="0 0 52 48" role="img" aria-label="SpendWise logo">
    <path class="lp lp-flap" d="M7 17 L30 8 Q35 6.5 35 11 L35 17 Z" fill="${flap}"/>
    <rect class="lp lp-body" x="3" y="16" width="38" height="26" rx="6" fill="${body}"/>
    <rect class="lp lp-clasp" x="29" y="25" width="16" height="11" rx="5.5" fill="${clasp}" stroke="${body}" stroke-width="2"/>
    <circle class="lp lp-dot" cx="36" cy="30.5" r="2.3" fill="${dot}"/>
    <path class="lp lp-spark" d="M44 3 L45.5 7.5 L50 9 L45.5 10.5 L44 15 L42.5 10.5 L38 9 L42.5 7.5 Z" fill="${spark}"/></svg>`;
}
const brandHtml = (size = 34) => logoMark(size) + '<span class="wm">Spend<b>Wise</b></span>';

// Favicon (the browser tab icon), drawn from the same SVG.
(function () {
  const svg = logoMark(48, true).replace(/ width="[^"]*" height="[^"]*"/, "");
  const l = document.createElement("link");
  l.rel = "icon"; l.href = "data:image/svg+xml," + encodeURIComponent(svg);
  document.head.appendChild(l);
})();

// Premium intro (about 3.8 seconds): logo assembles, name reveals, loader runs, screen wipes up.
// "name" is optional: after a login we greet the user by first name.
function showSplash(name) {
  if (document.getElementById("splash")) return;
  const s = document.createElement("div");
  s.id = "splash"; s.setAttribute("aria-hidden", "true");
  // Each letter gets its own delay so the word reveals one letter at a time.
  const letters = (word, start) => [...word].map((c, i) =>
    `<span style="animation-delay:${(start + i * 0.055).toFixed(2)}s">${c}</span>`).join("");
  const first = (name || "").trim().split(" ")[0];
  const line = first ? "Welcome, " + esc(first) : "Take control of your money";
  s.innerHTML = `<div class="sp-wrap">
    <div class="sp-logo"><svg class="sp-ring" viewBox="0 0 150 150"><circle cx="75" cy="75" r="70"/></svg>${logoMark(92)}</div>
    <div class="sp-name"><b>${letters("Spend", 1.2)}</b><b class="sp-b">${letters("Wise", 1.48)}</b></div>
    <div class="sp-tag">${line}</div>
    <div class="sp-bar"><i></i></div>
    <div class="sp-load">Preparing your workspace</div>
    <div style="margin-top:34px;font-size:.78rem;color:#8e9cc7;letter-spacing:1.5px;opacity:0;animation:fadeIn .9s ease 2.2s forwards">Designed &amp; built by Jay</div></div>`;
  document.body.appendChild(s);
  const close = () => s.remove();
  s.addEventListener("click", close);                       // tap to skip
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(close, calm ? 1800 : 4000);
}
document.querySelectorAll("[data-brand]").forEach(el => (el.innerHTML = brandHtml(34)));
// Opening of the login page, and the first page after a successful login.
if (document.getElementById("login-form")) showSplash();
try { const v = sessionStorage.getItem("sw_splash"); if (v) { sessionStorage.removeItem("sw_splash"); showSplash(v === "1" ? "" : v); } } catch (e) {}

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
       <a class="item ${active === "about.html" ? "active" : ""}" href="about.html">${icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h0"/>')}<span>About</span></a>
       <a class="add" href="transactions.html">+ Add transaction</a>
       <div class="user"><span class="avatar nav-avatar">·</span><span class="nm nav-name">Account</span>
         <button onclick="logout()" title="Logout" aria-label="Logout">${icon('<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>')}</button></div>
     </aside>
     <header class="mtop"><div class="brand">${brandHtml(34)}</div>
       <div style="display:flex;align-items:center;gap:14px"><a href="about.html" aria-label="About" style="color:#cfd7ee;display:grid">${icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h0"/>')}</a><a href="settings.html" class="avatar nav-avatar" aria-label="Settings">·</a></div></header>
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

// ---------- Page loading effects ----------
// 1) a thin progress bar at the top, 2) shimmering placeholder cards while data loads,
// 3) a soft fade between pages. The styles live here so no other file has to change.
(function pageEffects() {
  const css = document.createElement("style");
  css.textContent = `
  #pbar{position:fixed;top:0;left:0;height:3px;width:0;z-index:200;opacity:0;pointer-events:none;
    background:linear-gradient(90deg,#315EED,#8FB0FF,#16A36A);box-shadow:0 0 10px rgba(49,94,237,.6);border-radius:0 3px 3px 0}
  #pbar.run{opacity:1;animation:pbarRun 9s cubic-bezier(.1,.8,.2,1) forwards}
  #pbar.done{opacity:0;transition:width .25s ease,opacity .45s ease .25s}
  @keyframes pbarRun{from{width:0}to{width:88%}}
  .sk-wrap{max-width:1000px;margin:0 auto;padding:24px 16px}
  .sk{border-radius:14px;background:linear-gradient(90deg,#e4e9f6 25%,#f3f5fb 50%,#e4e9f6 75%);background-size:200% 100%;animation:shimmer 1.3s linear infinite}
  [data-theme="dark"] .sk{background:linear-gradient(90deg,#17244a 25%,#22336a 50%,#17244a 75%);background-size:200% 100%}
  .sk-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin-top:22px}
  @keyframes shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
  .pg-in>*{animation:pgIn .5s cubic-bezier(.2,.8,.2,1) both}
  .pg-in>*:nth-child(2){animation-delay:.05s}.pg-in>*:nth-child(3){animation-delay:.1s}
  .pg-in>*:nth-child(4){animation-delay:.15s}.pg-in>*:nth-child(5){animation-delay:.2s}
  .pg-in>*:nth-child(n+6){animation-delay:.25s}
  @keyframes pgIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
  body.leaving main,body.leaving .sk-wrap,body.leaving .auth-split{opacity:0;transform:translateY(-8px);transition:opacity .2s ease,transform .2s ease}
  @media(prefers-reduced-motion:reduce){.sk,.pg-in>*{animation:none!important}#pbar{display:none}}`;
  document.head.appendChild(css);

  const bar = document.createElement("div");
  bar.id = "pbar"; document.body.appendChild(bar);
  const startBar = () => { bar.className = ""; bar.style.width = ""; void bar.offsetWidth; bar.classList.add("run"); };
  const finishBar = () => {
    const w = getComputedStyle(bar).width;          // freeze where it is, then run to 100%
    bar.classList.remove("run"); bar.style.width = w; void bar.offsetWidth;
    bar.classList.add("done"); bar.style.width = "100%";
  };

  // Protected pages: show placeholder cards until the page's real content appears.
  const app = document.getElementById("app");
  if (app && app.hidden) {
    startBar();
    const sk = document.createElement("div");
    sk.className = "sk-wrap"; sk.setAttribute("aria-hidden", "true");
    sk.innerHTML = `<div class="sk" style="height:34px;width:38%"></div><div class="sk" style="height:16px;width:22%;margin-top:12px"></div>
      <div class="sk-grid">${'<div class="sk" style="height:96px"></div>'.repeat(4)}</div>
      <div class="sk" style="height:150px;margin-top:20px"></div>
      <div class="sk" style="height:64px;margin-top:14px"></div><div class="sk" style="height:64px;margin-top:12px"></div>`;
    app.parentNode.insertBefore(sk, app);
    const show = () => { sk.remove(); finishBar(); app.classList.add("pg-in"); };
    const watcher = new MutationObserver(() => { if (!app.hidden) { watcher.disconnect(); clearTimeout(slow); show(); } });
    watcher.observe(app, { attributes: true, attributeFilter: ["hidden"] });
    // Safety: if something fails and the page never appears, say so instead of shimmering forever.
    const slow = setTimeout(() => {
      if (!app.hidden) return;
      sk.innerHTML = '<div class="card empty"><h2>This is taking longer than usual</h2><p>Check your internet connection and refresh the page.</p></div>';
      finishBar();
    }, 12000);
  }

  // Fade out before moving to another page of the site.
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download") || a.getAttribute("onclick")) return;
    const href = a.getAttribute("href");
    if (!/\.html($|[?#])/.test(href) || /^https?:/.test(href)) return;
    e.preventDefault();
    document.body.classList.add("leaving"); startBar();
    setTimeout(() => { window.location.href = a.href; }, 220);
  });
  // Coming back with the browser's Back button should not show a faded page.
  window.addEventListener("pageshow", (e) => { if (e.persisted) document.body.classList.remove("leaving"); });
})();
