import { PROCESSORS } from "./data.js";
import { compareProcessors, formatUsd } from "./calculator.js";

const $ = (id) => document.getElementById(id);

const tabForward = $("tab-forward");
const tabReverse = $("tab-reverse");
const amountLabel = $("amount-label");
const amountInput = $("amount-input");
const processorSelect = $("processor-select");
const toggleIntl = $("toggle-intl");
const toggleFx = $("toggle-fx");

let mode = "forward";

function initProcessors() {
  for (const proc of PROCESSORS) {
    const opt = document.createElement("option");
    opt.value = proc.id;
    opt.textContent = `${proc.name} (${(proc.pctRate * 100).toFixed(2).replace(/\.00$/, "")}% + $${proc.fixedUsd.toFixed(2)})`;
    if (proc.id === "stripe-online") opt.selected = true;
    processorSelect.appendChild(opt);
  }
}

function render() {
  const amount = Number(amountInput.value);
  const options = {
    isInternational: toggleIntl.checked,
    needsFx: toggleFx.checked,
  };

  const rows = compareProcessors(processorSelect.value, amount, mode, options);
  const selected = rows.find((r) => r.isSelected) ?? rows[0];

  if (mode === "forward") {
    amountLabel.textContent = "Sale Amount (USD)";
    $("primary-kpi-label").textContent = "You Receive (Net)";
    $("primary-kpi-val").textContent = formatUsd(selected.netAmount);
    $("col-result").textContent = "You Net";
    $("table-meta").textContent = `On ${formatUsd(selected.grossAmount)} sale`;
  } else {
    amountLabel.textContent = "Target Net to Keep (USD)";
    $("primary-kpi-label").textContent = "Charge Buyer (Gross)";
    $("primary-kpi-val").textContent = formatUsd(selected.grossAmount);
    $("col-result").textContent = "Charge Buyer";
    $("table-meta").textContent = `To keep ${formatUsd(selected.targetNetAmount)} net`;
  }

  $("fee-kpi-val").textContent = formatUsd(selected.feeAmount);
  $("pct-kpi-val").textContent = `${selected.effectiveRatePct.toFixed(2)}%`;
  $("sched-kpi-val").textContent = `${selected.appliedPctRate.toFixed(2)}% + $${selected.fixedUsd.toFixed(2)}`;

  const tbody = $("comparison-body");
  tbody.textContent = "";

  for (const row of rows) {
    const tr = document.createElement("tr");
    if (row.isSelected) tr.className = "row-selected";

    const tdName = document.createElement("td");
    const nameEl = document.createElement("span");
    nameEl.className = "proc-name";
    nameEl.textContent = row.processor.name;
    const subEl = document.createElement("span");
    subEl.className = "proc-sub";
    subEl.textContent = row.processor.channel;
    tdName.append(nameEl, subEl);

    const tdFee = document.createElement("td");
    tdFee.className = "num negative";
    tdFee.textContent = formatUsd(row.feeAmount);

    const tdRes = document.createElement("td");
    tdRes.className = "num strong";
    tdRes.textContent = formatUsd(mode === "forward" ? row.netAmount : row.grossAmount);

    const tdPct = document.createElement("td");
    tdPct.className = "num muted";
    tdPct.textContent = `${row.effectiveRatePct.toFixed(2)}%`;

    tr.append(tdName, tdFee, tdRes, tdPct);
    tr.addEventListener("click", () => {
      processorSelect.value = row.processor.id;
      render();
    });
    tbody.appendChild(tr);
  }
}

function setMode(nextMode) {
  mode = nextMode;
  const isFwd = mode === "forward";
  tabForward.classList.toggle("active", isFwd);
  tabForward.setAttribute("aria-selected", String(isFwd));
  tabReverse.classList.toggle("active", !isFwd);
  tabReverse.setAttribute("aria-selected", String(!isFwd));
  render();
}

tabForward.addEventListener("click", () => setMode("forward"));
tabReverse.addEventListener("click", () => setMode("reverse"));
[amountInput, processorSelect, toggleIntl, toggleFx].forEach((el) =>
  el.addEventListener("input", render)
);

document.querySelectorAll("[data-amount]").forEach((btn) => {
  btn.addEventListener("click", () => {
    amountInput.value = btn.getAttribute("data-amount");
    render();
  });
});

initProcessors();
render();
