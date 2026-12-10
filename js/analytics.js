// Analytics page: stats + charts from the user's real transactions (Chart.js, bundled locally).
let aUser, allTx = [], catChart, trendChart;

const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
// "2026-12" style key for this month (offset 0) or other months (-1 = last month)
function monthKey(offset) {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + offset);
  return ymd(d).slice(0, 7);
}
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); }

async function initAnalytics() {
  aUser = await requireAuth();
  if (!aUser) return;
  renderNav("analytics.html");
  try {
    await loadProfile();
    const { data, error } = await db.from("transactions").select("*, categories(name)");
    if (error) throw error;
    allTx = data;
    Chart.defaults.color = getComputedStyle(document.body).color;
    document.getElementById("range").addEventListener("change", drawAnalytics);
    drawAnalytics();
    document.getElementById("app").hidden = false;
  } catch (e) { toast("Could not load analytics. Please refresh.", "error"); console.error(e); }
}

function inRange(t, range) {
  if (range === "this") return t.transaction_date.startsWith(monthKey(0));
  if (range === "last") return t.transaction_date.startsWith(monthKey(-1));
  if (range === "30") return t.transaction_date >= daysAgo(29) && t.transaction_date <= today();
  return true; // all time
}
const total = (list, type) => list.filter(t => t.type === type).reduce((s, t) => s + Number(t.amount), 0);

// How many days the selected range covers (used for average daily spending)
function rangeDays(range, list) {
  if (range === "this") return Number(today().slice(8));
  if (range === "last") { const [y, m] = monthKey(-1).split("-").map(Number); return new Date(y, m, 0).getDate(); }
  if (range === "30") return 30;
  if (!list.length) return 1;
  const first = list.map(t => t.transaction_date).sort()[0];
  return Math.max(1, Math.round((new Date(today()) - new Date(first)) / 86400000) + 1);
}

function drawAnalytics() {
  const range = document.getElementById("range").value;
  const list = allTx.filter(t => inRange(t, range));
  const income = total(list, "income"), expense = total(list, "expense");
  document.getElementById("a-income").textContent = money(income);
  document.getElementById("a-expense").textContent = money(expense);
  document.getElementById("a-net").textContent = money(income - expense);
  document.getElementById("a-avg").textContent = money(expense / rangeDays(range, list));

  // Spending per category (expenses only), biggest first
  const byCat = {};
  list.filter(t => t.type === "expense").forEach(t => {
    const n = t.categories?.name || "Uncategorised"; byCat[n] = (byCat[n] || 0) + Number(t.amount);
  });
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  document.getElementById("a-top").textContent = cats.length ? cats[0][0] + " (" + money(cats[0][1]) + ")" : "–";

  // Previous-month comparison (always this month vs last month)
  const thisM = total(allTx.filter(t => inRange(t, "this")), "expense");
  const lastM = total(allTx.filter(t => inRange(t, "last")), "expense");
  document.getElementById("a-compare").textContent = lastM === 0
    ? "No spending recorded last month to compare with."
    : "You spent " + Math.abs(Math.round((thisM - lastM) / lastM * 100)) + "% " + (thisM > lastM ? "more" : "less") +
      " this month (" + money(thisM) + ") than last month (" + money(lastM) + ").";

  // Chart 1: expense breakdown
  if (catChart) catChart.destroy();
  const noCat = cats.length === 0;
  document.getElementById("cat-empty").hidden = !noCat;
  document.getElementById("cat-chart").hidden = noCat;
  if (!noCat) catChart = new Chart(document.getElementById("cat-chart"), {
    type: "doughnut",
    data: { labels: cats.map(c => c[0]), datasets: [{ data: cats.map(c => c[1]),
      backgroundColor: ["#315EED", "#16A36A", "#E35B63", "#E5A100", "#8B5CF6", "#06B6D4", "#F97316", "#64748B", "#EC4899", "#84CC16"] }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
  });

  // Chart 2: income vs expense for the last 6 months
  const months = [-5, -4, -3, -2, -1, 0].map(monthKey);
  const monthTx = m => allTx.filter(t => t.transaction_date.startsWith(m));
  if (trendChart) trendChart.destroy();
  const noTrend = allTx.length === 0;
  document.getElementById("trend-empty").hidden = !noTrend;
  document.getElementById("trend-chart").hidden = noTrend;
  if (!noTrend) trendChart = new Chart(document.getElementById("trend-chart"), {
    type: "bar",
    data: { labels: months, datasets: [
      { label: "Income", data: months.map(m => total(monthTx(m), "income")), backgroundColor: "#16A36A" },
      { label: "Expenses", data: months.map(m => total(monthTx(m), "expense")), backgroundColor: "#E35B63" } ] },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
  });
}
initAnalytics();
