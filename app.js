/* FinTrack: client-side finance dashboard. No account or server required. */
(() => {
  "use strict";
  const CATEGORIES = ["Food & Dining", "Transport", "Shopping", "Housing", "Bills", "Health", "Entertainment", "Education", "Salary", "Other"];
  const COLORS = ["#83a9ff", "#4ed3a0", "#f4b860", "#bb9cff", "#ff8995", "#5bc5d8", "#f08ac2", "#a5bd7a", "#d2a36d", "#8d9aad"];
  const STORAGE_KEY = "fintrack.transactions.v1";
  const BUDGET_KEY = "fintrack.budgets.v1";
  const THEME_KEY = "fintrack.theme";
  const CURRENCY_KEY = "fintrack.currency";
  const $ = (id) => document.getElementById(id);
  let transactions = load(STORAGE_KEY, []);
  let budgets = load(BUDGET_KEY, {"Food & Dining":500,"Transport":250,"Shopping":300,"Housing":1200,"Bills":350,"Entertainment":200});
  let currency = localStorage.getItem(CURRENCY_KEY) || "BRL";
  let theme = localStorage.getItem(THEME_KEY) || "dark";
  let cashflowChart, categoryChart;

  function load(key, fallback) {
    try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
    catch { return fallback; }
  }
  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    localStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
  }
  function money(value) {
    return new Intl.NumberFormat("en-US", {style:"currency", currency, maximumFractionDigits:2}).format(value);
  }
  function dateLabel(date) {
    return new Intl.DateTimeFormat("en-US", {month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).format(new Date(date + "T12:00:00Z"));
  }
  function monthKey(date) { return date.slice(0,7); }
  function total(type) { return transactions.filter(t => t.type === type).reduce((sum,t) => sum + t.amount,0); }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function applyTheme() {
    document.documentElement.dataset.theme = theme;
    $("themeToggle").textContent = theme === "dark" ? "☼" : "☾";
    $("themeToggle").title = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  }
  function renderSummary() {
    $("balanceValue").textContent = money(total("income") - total("expense"));
    $("incomeValue").textContent = money(total("income"));
    $("expenseValue").textContent = money(total("expense"));
    $("countValue").textContent = transactions.length;
  }
  function renderTransactions() {
    const query = $("searchInput").value.trim().toLowerCase();
    const filtered = [...transactions].sort((a,b) => b.date.localeCompare(a.date) || b.createdAt-a.createdAt)
      .filter(t => [t.description,t.category,t.type].join(" ").toLowerCase().includes(query));
    $("transactionRows").innerHTML = filtered.map(t => `
      <tr>
        <td class="description-cell">${escapeHTML(t.description)}</td>
        <td class="category-cell">${escapeHTML(t.category)}</td>
        <td class="date-cell">${dateLabel(t.date)}</td>
        <td><span class="type-pill">${t.type === "income" ? "Income" : "Expense"}</span></td>
        <td class="amount ${t.type}">${t.type === "income" ? "+" : "−"}${money(t.amount)}</td>
        <td><button class="delete-button" data-delete="${escapeHTML(t.id)}" aria-label="Delete ${escapeHTML(t.description)}" title="Delete transaction">×</button></td>
      </tr>`).join("");
    $("emptyState").hidden = filtered.length !== 0;
    $("transactionRows").parentElement.style.display = filtered.length ? "table" : "none";
    if (!transactions.length && query) $("emptyState").querySelector("strong").textContent = "No matching transactions";
    else $("emptyState").querySelector("strong").textContent = "No transactions yet";
  }
  function lastSixMonths() {
    const result = [];
    const now = new Date();
    for (let i=5;i>=0;i--) {
      const d = new Date(Date.UTC(now.getFullYear(), now.getMonth()-i, 1));
      result.push({key:d.toISOString().slice(0,7), label:new Intl.DateTimeFormat("en-US",{month:"short",timeZone:"UTC"}).format(d)});
    }
    return result;
  }
  function chartDefaults() {
    const light = theme === "light";
    return {color:light?"#718096":"#8fa1b8",borderColor:light?"#e6eaf1":"#26364c"};
  }
  function renderCharts() {
    if (typeof Chart === "undefined") return;
    const months = lastSixMonths(), colors = chartDefaults();
    const income = months.map(m => transactions.filter(t=>t.type==="income" && monthKey(t.date)===m.key).reduce((s,t)=>s+t.amount,0));
    const expenses = months.map(m => transactions.filter(t=>t.type==="expense" && monthKey(t.date)===m.key).reduce((s,t)=>s+t.amount,0));
    if (cashflowChart) cashflowChart.destroy();
    cashflowChart = new Chart($("cashflowChart"), {
      type:"bar", data:{labels:months.map(m=>m.label),datasets:[
        {label:"Income",data:income,backgroundColor:"#4ed3a0",borderRadius:5,maxBarThickness:17},
        {label:"Expenses",data:expenses,backgroundColor:"#83a9ff",borderRadius:5,maxBarThickness:17}
      ]}, options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:"bottom",labels:{color:colors.color,usePointStyle:true,boxWidth:7,font:{size:10},padding:18}},tooltip:{callbacks:{label:c=>`${c.dataset.label}: ${money(c.raw)}`}}},scales:{x:{grid:{display:false},ticks:{color:colors.color,font:{size:10}},border:{display:false}},y:{beginAtZero:true,grid:{color:colors.borderColor},ticks:{color:colors.color,font:{size:9},callback:v=>new Intl.NumberFormat("en-US",{notation:"compact"}).format(v)},border:{display:false}}}}
    });
    const totals = CATEGORIES.map(c=>transactions.filter(t=>t.type==="expense"&&t.category===c).reduce((s,t)=>s+t.amount,0));
    const nonzero = totals.map((v,i)=>({value:v,label:CATEGORIES[i],color:COLORS[i]})).filter(x=>x.value>0);
    if (categoryChart) categoryChart.destroy();
    categoryChart = new Chart($("categoryChart"), {
      type:"doughnut",data:{labels:nonzero.map(x=>x.label),datasets:[{data:nonzero.length?nonzero.map(x=>x.value):[1],backgroundColor:nonzero.length?nonzero.map(x=>x.color):[colors.borderColor],borderWidth:0,hoverOffset:4}]},
      options:{responsive:true,maintainAspectRatio:false,cutout:"76%",plugins:{legend:{display:false},tooltip:{enabled:!!nonzero.length,callbacks:{label:c=>`${c.label}: ${money(c.raw)}`}}}}
    });
    $("categoryLegend").innerHTML = nonzero.length ? nonzero.sort((a,b)=>b.value-a.value).slice(0,5).map(x=>`<div class="legend-row"><span class="legend-name"><i class="legend-dot" style="background:${x.color}"></i>${escapeHTML(x.label)}</span><strong>${money(x.value)}</strong></div>`).join("") : `<div class="legend-row">No expense data yet</div>`;
  }
  function renderBudgets() {
    const month = new Date().toISOString().slice(0,7);
    const rows = Object.entries(budgets).filter(([,limit])=>Number(limit)>0);
    $("budgetList").innerHTML = rows.length ? rows.map(([category,limit]) => {
      const spent = transactions.filter(t=>t.type==="expense"&&t.category===category&&monthKey(t.date)===month).reduce((s,t)=>s+t.amount,0);
      const pct = Math.min(100,limit ? spent/limit*100 : 0);
      return `<div class="budget-item"><div class="budget-meta"><strong>${escapeHTML(category)}</strong><span>${money(spent)} / ${money(Number(limit))}</span></div><div class="progress-track"><div class="progress-fill ${spent>limit?"over":""}" style="width:${pct}%"></div></div><div class="budget-note">${spent>limit?`Over budget by ${money(spent-limit)}`:`${money(Math.max(0,limit-spent))} remaining`}</div></div>`;
    }).join("") : `<p class="modal-description">No budgets set. Use “Edit budgets” to add monthly limits.</p>`;
  }
  function render() { renderSummary();renderTransactions();renderCharts();renderBudgets(); }
  function openTransactionDialog() {
    $("transactionForm").reset();
    $("transactionForm").elements.date.value = new Date().toISOString().slice(0,10);
    $("transactionDialog").showModal();
  }
  function setupCategories() {
    $("categorySelect").innerHTML = CATEGORIES.map(c=>`<option>${escapeHTML(c)}</option>`).join("");
  }
  function openBudgetDialog() {
    $("budgetInputs").innerHTML = CATEGORIES.filter(c=>c!=="Salary").map(c=>`<label>${escapeHTML(c)}<input type="number" min="0" step="0.01" name="${escapeHTML(c)}" value="${Number(budgets[c]||0)}"></label>`).join("");
    $("budgetDialog").showModal();
  }
  $("transactionForm").addEventListener("submit", e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const amount = Number(data.get("amount"));
    if (!Number.isFinite(amount)||amount<=0) return;
    transactions.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random()),description:String(data.get("description")).trim(),amount,type:data.get("type"),category:data.get("category"),date:data.get("date"),createdAt:Date.now()});
    save();$("transactionDialog").close();render();
  });
  $("budgetForm").addEventListener("submit", e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    for (const category of CATEGORIES.filter(c=>c!=="Salary")) budgets[category] = Math.max(0,Number(data.get(category)||0));
    save();$("budgetDialog").close();renderBudgets();
  });
  $("transactionRows").addEventListener("click", e => {
    const button=e.target.closest("[data-delete]");if(!button)return;
    if(confirm("Delete this transaction?")){transactions=transactions.filter(t=>t.id!==button.dataset.delete);save();render();}
  });
  ["addButton","addTopButton","emptyAddButton"].forEach(id=>$(id).addEventListener("click",openTransactionDialog));
  $("editBudgetsButton").addEventListener("click",openBudgetDialog);
  $("searchInput").addEventListener("input",renderTransactions);
  $("themeToggle").addEventListener("click",()=>{theme=theme==="dark"?"light":"dark";localStorage.setItem(THEME_KEY,theme);applyTheme();renderCharts();});
  $("currencySelect").value=currency;
  $("currencySelect").addEventListener("change",e=>{currency=e.target.value;localStorage.setItem(CURRENCY_KEY,currency);render();});
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.close).close()));
  setupCategories();applyTheme();render();
})();
