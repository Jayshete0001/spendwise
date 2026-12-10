// Budget page: set a monthly budget and compare it with this month's spending.
let budgetUser;
const budgetForm = document.getElementById("budget-form");

async function initBudget() {
  budgetUser = await requireAuth();
  if (!budgetUser) return;
  renderNav("budget.html");
  try {
    await loadProfile();
    await showBudget();
    document.getElementById("app").hidden = false;
  } catch (e) { toast("Could not load your budget. Please refresh.", "error"); console.error(e); }
}

async function showBudget() {
  // Only expense rows from the current month (dates are YYYY-MM-DD text, so startsWith works).
  const month = today().slice(0, 7);
  const { data, error } = await db.from("transactions").select("amount, transaction_date").eq("type", "expense");
  if (error) throw error;
  const spent = data.filter(t => t.transaction_date.startsWith(month)).reduce((s, t) => s + Number(t.amount), 0);
  const budget = Number(currentProfile.monthly_budget || 0);
  document.getElementById("spent").textContent = money(spent);
  const fill = document.getElementById("fill"), alertBox = document.getElementById("alert");
  alertBox.className = "alert"; alertBox.textContent = "";
  if (!budget) {
    document.getElementById("left").textContent = "–";
    document.getElementById("percent").textContent = "No budget set yet";
    fill.style.width = "0"; return;
  }
  const pct = Math.round((spent / budget) * 100);
  document.getElementById("left").textContent = money(budget - spent);
  document.getElementById("percent").textContent = pct + "% of " + money(budget) + " used";
  fill.style.width = Math.min(pct, 100) + "%";
  fill.className = pct >= 100 ? "over" : pct >= 80 ? "warn" : "";
  if (pct >= 100) { alertBox.className = "alert over"; alertBox.textContent = "You have exceeded your monthly budget."; }
  else if (pct >= 80) { alertBox.className = "alert warn"; alertBox.textContent = "Careful: you have used 80% or more of your budget."; }
  budgetForm.amount.value = budget;
}

budgetForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const amount = Number(budgetForm.amount.value);
  if (!(amount > 0)) return toast("Enter a budget greater than zero.", "error");
  const btn = budgetForm.querySelector("button");
  btn.disabled = true;
  const { error } = await db.from("profiles").update({ monthly_budget: amount }).eq("id", budgetUser.id);
  btn.disabled = false;
  if (error) return toast("Could not save: " + error.message, "error");
  toast("Budget saved", "success");        // shown only after the database confirms
  await loadProfile(); await showBudget();
});
initBudget();
