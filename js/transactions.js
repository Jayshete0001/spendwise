// Transactions page: full CRUD (Create, Read, Update, Delete) with Supabase.
let user, categories = [], all = [], editingId = null;
const form = document.getElementById("tx-form");

async function init() {
  user = await requireAuth();
  if (!user) return;
  renderNav("transactions.html");
  try {
    await loadProfile();
    const c = await db.from("categories").select("*").order("name");
    if (c.error) throw c.error;
    categories = c.data;
    fillCategories();
    form.date.value = today();
    await loadTx();
    document.getElementById("app").hidden = false;
  } catch (e) { toast("Could not load data. Please refresh.", "error"); console.error(e); }
}

// Show only categories that match the chosen type (income / expense).
function fillCategories() {
  const list = categories.filter(c => c.type === form.type.value);
  form.category.innerHTML = '<option value="">Choose category</option>' +
    list.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
}
form.type.addEventListener("change", fillCategories);

async function loadTx() {
  const { data, error } = await db.from("transactions").select("*, categories(name)");
  if (error) { toast("Could not load transactions.", "error"); return; }
  all = data; render();
}

// Apply search + filter + sort, then draw the list.
function render() {
  const q = document.getElementById("search").value.toLowerCase();
  const ft = document.getElementById("f-type").value;
  const sort = document.getElementById("sort").value;
  let list = all.filter(t =>
    (!ft || t.type === ft) &&
    (t.title + " " + (t.description || "") + " " + (t.categories?.name || "")).toLowerCase().includes(q));
  const sorters = {
    "date-desc": (a, b) => b.transaction_date.localeCompare(a.transaction_date),
    "date-asc": (a, b) => a.transaction_date.localeCompare(b.transaction_date),
    "amt-desc": (a, b) => b.amount - a.amount,
    "amt-asc": (a, b) => a.amount - b.amount };
  list.sort(sorters[sort]);
  document.getElementById("list").innerHTML = list.length ? list.map(t =>
    `<li class="tx"><div><strong>${esc(t.title)}</strong>
      <small>${esc(t.categories?.name || "Uncategorised")} · ${t.transaction_date}${t.description ? " · " + esc(t.description) : ""}</small>
      <div class="tx-actions"><button data-edit="${t.id}">Edit</button><button data-del="${t.id}">Delete</button></div></div>
      <span class="amt ${t.type}">${t.type === "income" ? "+" : "−"}${money(t.amount)}</span></li>`).join("")
    : `<li class="card empty">${all.length ? "No transactions match your search." : "No transactions yet. Add your first one above."}</li>`;
}
["search", "f-type", "sort"].forEach(id => document.getElementById(id).addEventListener("input", render));

// Create or update
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = form.elements.title.value.trim(), amount = Number(form.amount.value);
  if (!title) return toast("Please enter a title.", "error");
  if (!(amount > 0)) return toast("Amount must be more than zero.", "error");
  if (!form.date.value) return toast("Please choose a date.", "error");
  if (!form.category.value) return toast("Please choose a category.", "error");
  const row = { title, amount, type: form.type.value, category_id: form.category.value,
    transaction_date: form.date.value, description: form.description.value.trim() || null };
  const btn = form.querySelector("button[type=submit]");
  btn.disabled = true;                                   // stop double submits
  const result = editingId
    ? await db.from("transactions").update(row).eq("id", editingId)
    : await db.from("transactions").insert({ ...row, user_id: user.id });
  btn.disabled = false;
  if (result.error) return toast("Could not save: " + result.error.message, "error");
  toast(editingId ? "Transaction updated" : "Transaction added", "success");  // only after DB confirms
  resetForm(); await loadTx();
});

function resetForm() {
  editingId = null; form.reset(); form.date.value = today(); fillCategories();
  document.getElementById("form-title").textContent = "Add transaction";
  form.querySelector("button[type=submit]").textContent = "Save transaction";
  document.getElementById("cancel").hidden = true;
}
document.getElementById("cancel").addEventListener("click", resetForm);

// Edit / Delete buttons (one listener for the whole list)
document.getElementById("list").addEventListener("click", async (e) => {
  const editId = e.target.dataset.edit, delId = e.target.dataset.del;
  if (editId) {
    const t = all.find(x => x.id === editId);
    editingId = t.id; form.type.value = t.type; fillCategories();
    form.elements.title.value = t.title; form.amount.value = t.amount; form.category.value = t.category_id || "";
    form.date.value = t.transaction_date; form.description.value = t.description || "";
    document.getElementById("form-title").textContent = "Edit transaction";
    form.querySelector("button[type=submit]").textContent = "Update transaction";
    document.getElementById("cancel").hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (delId && confirm("Delete this transaction? This cannot be undone.")) {
    const { error } = await db.from("transactions").delete().eq("id", delId);
    if (error) return toast("Could not delete: " + error.message, "error");
    toast("Transaction deleted", "success"); await loadTx();
  }
});
init();
