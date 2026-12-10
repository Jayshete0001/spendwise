// Savings goals page: create, read, update, delete goals with progress bars.
let savUser, savGoals = [], savEditing = null;
const savForm = document.getElementById("goal-form");

async function initSavings() {
  savUser = await requireAuth();
  if (!savUser) return;
  renderNav("savings.html");
  try {
    await loadProfile();
    await loadGoals();
    document.getElementById("app").hidden = false;
  } catch (e) { toast("Could not load goals. Please refresh.", "error"); console.error(e); }
}

async function loadGoals() {
  const { data, error } = await db.from("savings_goals").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  savGoals = data; drawGoals();
}

function drawGoals() {
  document.getElementById("goals").innerHTML = savGoals.length ? savGoals.map(g => {
    const pct = Math.round((Number(g.saved_amount) / Number(g.target_amount)) * 100);
    const done = pct >= 100;
    return `<li class="card">
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <strong>${esc(g.name)}${done ? " 🎉" : ""}</strong>
        <span>${money(g.saved_amount)} of ${money(g.target_amount)}</span></div>
      <div class="bar" role="progressbar" aria-label="Progress for ${esc(g.name)}"><div style="width:${Math.min(pct, 100)}%"></div></div>
      <small style="color:var(--muted)">${pct}% saved${g.target_date ? " · target " + g.target_date : ""}</small>
      <div class="tx-actions"><button data-edit="${g.id}">Edit</button><button data-del="${g.id}">Delete</button></div></li>`;
  }).join("")
  : `<li class="card empty"><h2>No goals yet</h2><p>Create your first goal above: a laptop, travel, fees or an emergency fund.</p></li>`;
}

savForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = savForm.elements;
  const name = f.goalname.value.trim(), target = Number(f.target.value), saved = Number(f.saved.value || 0);
  if (!name) return toast("Please enter a goal name.", "error");
  if (!(target > 0)) return toast("Target amount must be more than zero.", "error");
  if (saved < 0) return toast("Saved amount cannot be negative.", "error");
  const row = { name, target_amount: target, saved_amount: saved, target_date: f.targetdate.value || null };
  const btn = savForm.querySelector("button[type=submit]");
  btn.disabled = true;
  const result = savEditing
    ? await db.from("savings_goals").update(row).eq("id", savEditing)
    : await db.from("savings_goals").insert({ ...row, user_id: savUser.id });
  btn.disabled = false;
  if (result.error) return toast("Could not save: " + result.error.message, "error");
  toast(savEditing ? "Goal updated" : "Goal created", "success");
  clearGoalForm(); await loadGoals();
});

function clearGoalForm() {
  savEditing = null; savForm.reset();
  document.getElementById("goal-title").textContent = "New savings goal";
  savForm.querySelector("button[type=submit]").textContent = "Save goal";
  document.getElementById("goal-cancel").hidden = true;
}
document.getElementById("goal-cancel").addEventListener("click", clearGoalForm);

document.getElementById("goals").addEventListener("click", async (e) => {
  const editId = e.target.dataset.edit, delId = e.target.dataset.del;
  if (editId) {
    const g = savGoals.find(x => x.id === editId), f = savForm.elements;
    savEditing = g.id; f.goalname.value = g.name; f.target.value = g.target_amount;
    f.saved.value = g.saved_amount; f.targetdate.value = g.target_date || "";
    document.getElementById("goal-title").textContent = "Edit goal";
    savForm.querySelector("button[type=submit]").textContent = "Update goal";
    document.getElementById("goal-cancel").hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (delId && confirm("Delete this goal? This cannot be undone.")) {
    const { error } = await db.from("savings_goals").delete().eq("id", delId);
    if (error) return toast("Could not delete: " + error.message, "error");
    toast("Goal deleted", "success"); await loadGoals();
  }
});
initSavings();
