// Settings page: profile, theme, currency, password, export, delete account.
let sUser;
const sProfileForm = document.getElementById("profile-form");
const sPasswordForm = document.getElementById("password-form");

async function initSettings() {
  sUser = await requireAuth();
  if (!sUser) return;
  renderNav("settings.html");
  try {
    const p = await loadProfile();
    sProfileForm.elements.fullname.value = p.full_name;
    sProfileForm.elements.currency.value = p.currency;
    sProfileForm.elements.theme.value = p.theme;
    sProfileForm.elements.dateformat.value = p.date_format;
    document.getElementById("app").hidden = false;
  } catch (e) { toast("Could not load settings. Please refresh.", "error"); console.error(e); }
}

sProfileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = sProfileForm.elements;
  if (f.fullname.value.trim().length < 2) return toast("Please enter your name.", "error");
  const btn = sProfileForm.querySelector("button");
  btn.disabled = true;
  const { error } = await db.from("profiles").update({
    full_name: f.fullname.value.trim(), currency: f.currency.value,
    theme: f.theme.value, date_format: f.dateformat.value, updated_at: new Date().toISOString()
  }).eq("id", sUser.id);
  btn.disabled = false;
  if (error) return toast("Could not save: " + error.message, "error");
  await loadProfile();                      // also applies the new theme right away
  toast("Settings saved", "success");
});

sPasswordForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const pw = sPasswordForm.elements.newpw.value;
  if (pw.length < 8) return toast("Password must be at least 8 characters.", "error");
  if (pw !== sPasswordForm.elements.confirmpw.value) return toast("Passwords do not match.", "error");
  const { error } = await db.auth.updateUser({ password: pw });
  if (error) return toast(error.message, "error");
  sPasswordForm.reset(); toast("Password updated", "success");
});

// Export all transactions as a CSV file the user can open in Excel.
document.getElementById("export").addEventListener("click", async () => {
  const { data, error } = await db.from("transactions").select("*, categories(name)").order("transaction_date");
  if (error) return toast("Could not export: " + error.message, "error");
  if (!data.length) return toast("You have no transactions to export yet.", "error");
  // Cells starting with = + - @ could run as formulas in Excel, so prefix them with '
  const cell = v => { v = String(v ?? ""); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const rows = [["Date", "Title", "Type", "Category", "Amount", "Note"]].concat(
    data.map(t => [t.transaction_date, t.title, t.type, t.categories?.name || "", t.amount, t.description || ""]));
  const blob = new Blob([rows.map(r => r.map(cell).join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "spendwise-transactions.csv"; a.click();
  URL.revokeObjectURL(a.href);
});

document.getElementById("delete").addEventListener("click", async () => {
  if (document.getElementById("confirm-del").value !== "DELETE") return toast("Type DELETE in capital letters first.", "error");
  if (!confirm("This permanently deletes your account and all your data. Continue?")) return;
  const { error } = await db.rpc("delete_my_account");
  if (error) return toast("Could not delete account: " + error.message, "error");
  await db.auth.signOut();
  window.location.href = "signup.html";
});
initSettings();
