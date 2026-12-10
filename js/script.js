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
  return data;
}
// Draws the top navigation bar. Add new pages to this list as we build them.
function renderNav(active) {
  const pages = [["index.html", "Dashboard"], ["transactions.html", "Transactions"], ["budget.html", "Budget"], ["analytics.html", "Analytics"], ["savings.html", "Savings"], ["settings.html", "Settings"]];
  document.getElementById("nav").innerHTML =
    `<header class="topbar"><strong>SpendWise</strong><nav aria-label="Main">` +
    pages.map(([h, n]) => `<a href="${h}" class="${h === active ? "active" : ""}">${n}</a>`).join("") +
    `</nav><button class="btn ghost" onclick="logout()" style="color:#fff;border-color:#fff">Logout</button></header>`;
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
