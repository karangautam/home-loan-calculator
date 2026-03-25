/* calculator.js
 * Core EMI / amortization / prepayment logic + DOM wiring
 */

'use strict';

// ─── Formatters ─────────────────────────────────────────────────────────────

const INR = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

function fmtINR(n) {
  return INR.format(Math.round(n));
}

// ─── Core Math ──────────────────────────────────────────────────────────────

/**
 * Calculate monthly EMI.
 * @param {number} P  Principal
 * @param {number} r  Monthly interest rate (annual% / 1200)
 * @param {number} n  Tenure in months
 * @returns {number}
 */
function calcEMI(P, r, n) {
  if (r === 0) return P / n;
  return (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

/**
 * Build the full amortization schedule.
 * Supports:
 *   - lumpSum  : one-time extra payment at lumpSumMonth
 *   - extraEMI : recurring monthly extra payment (reduces tenure)
 *
 * @param {number} P
 * @param {number} annualRate  (percent, e.g. 8.5)
 * @param {number} tenureMonths
 * @param {object} prepayment  { lumpSum, lumpSumMonth, extraEMI }
 * @returns {{ rows: Array, emi: number, totalInterest: number, totalPrincipal: number, totalPrepayment: number }}
 */
function buildSchedule(P, annualRate, tenureMonths, prepayment = {}) {
  const r = annualRate / 1200;
  const emi = calcEMI(P, r, tenureMonths);
  const { lumpSum = 0, lumpSumMonth = 0, extraEMI = 0 } = prepayment;

  let balance = P;
  let totalInterest = 0;
  let totalPrincipal = 0;
  let totalPrepayment = 0;
  const rows = [];

  for (let month = 1; balance > 0.5; month++) {
    const opening = balance;
    const interestPart = opening * r;
    let principalPart = Math.min(emi - interestPart, opening);

    // Apply recurring extra payment
    let extra = 0;
    if (extraEMI > 0) {
      extra += Math.min(extraEMI, opening - principalPart);
    }
    // Apply one-time lump sum
    if (lumpSum > 0 && month === lumpSumMonth) {
      extra += Math.min(lumpSum, opening - principalPart - extra);
    }

    const closing = Math.max(opening - principalPart - extra, 0);

    totalInterest += interestPart;
    totalPrincipal += principalPart;
    totalPrepayment += extra;

    rows.push({
      month,
      opening,
      emi: principalPart + interestPart,
      principal: principalPart,
      interest: interestPart,
      prepayment: extra,
      closing,
    });

    balance = closing;
  }

  return { rows, emi, totalInterest, totalPrincipal, totalPrepayment };
}

// ─── State ───────────────────────────────────────────────────────────────────

let lastSchedule = null;    // used by charts.js and CSV export

// ─── DOM Helpers ─────────────────────────────────────────────────────────────

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function show(id) {
  const el = document.getElementById(id);
  if (el) el.hidden = false;
}

function hide(id) {
  const el = document.getElementById(id);
  if (el) el.hidden = true;
}

// ─── Render Summary ──────────────────────────────────────────────────────────

function renderSummary(schedule, baseTotalInterest) {
  const { rows, emi, totalInterest, totalPrincipal, totalPrepayment } = schedule;
  const totalPayment = totalPrincipal + totalInterest + totalPrepayment;

  setText('s-emi', fmtINR(emi));
  setText('s-principal', fmtINR(totalPrincipal));
  setText('s-interest', fmtINR(totalInterest));
  setText('s-total', fmtINR(totalPayment));

  // Prepayment savings
  if (baseTotalInterest !== null && baseTotalInterest > totalInterest) {
    const saved = baseTotalInterest - totalInterest;
    setText('s-interest-saved', fmtINR(saved));
    // months saved compared to original tenure
    const origMonths = window._origTenureMonths || rows.length;
    const savedMonths = origMonths - rows.length;
    setText('s-months-saved', savedMonths > 0 ? `${savedMonths} month${savedMonths !== 1 ? 's' : ''}` : '—');
    show('s-savings-card');
    show('s-months-card');
  } else {
    hide('s-savings-card');
    hide('s-months-card');
  }

  show('summary');
}

// ─── Render Table ─────────────────────────────────────────────────────────────

/**
 * Aggregate monthly rows into yearly buckets for the "Yearly view" toggle.
 */
function toYearlyRows(rows) {
  const years = {};
  rows.forEach(r => {
    const yr = Math.ceil(r.month / 12);
    if (!years[yr]) {
      years[yr] = { year: yr, opening: r.opening, emi: 0, principal: 0, interest: 0, prepayment: 0, closing: r.closing };
    }
    years[yr].emi        += r.emi;
    years[yr].principal  += r.principal;
    years[yr].interest   += r.interest;
    years[yr].prepayment += r.prepayment;
    years[yr].closing     = r.closing;   // last month of the year
  });
  return Object.values(years);
}

function renderTable(rows) {
  const tbody = document.getElementById('amortization-body');
  const tfoot = document.getElementById('amortization-foot');
  const thead = document.querySelector('#amortization-table thead tr');
  tbody.innerHTML = '';

  const isYearly = document.getElementById('yearly-view')?.checked;
  const displayRows = isYearly ? toYearlyRows(rows) : rows;

  // Update first column header
  thead.cells[0].textContent = isYearly ? 'Year' : 'Month';

  let sumEMI = 0, sumPrincipal = 0, sumInterest = 0, sumPrepayment = 0;

  displayRows.forEach(r => {
    sumEMI += r.emi;
    sumPrincipal += r.principal;
    sumInterest += r.interest;
    sumPrepayment += r.prepayment;

    const tr = document.createElement('tr');
    if (r.prepayment > 0) tr.classList.add('row-prepayment');
    tr.innerHTML = `
      <td>${isYearly ? r.year : r.month}</td>
      <td>${fmtINR(r.opening)}</td>
      <td>${fmtINR(r.emi)}</td>
      <td>${fmtINR(r.principal)}</td>
      <td>${fmtINR(r.interest)}</td>
      <td>${r.prepayment > 0 ? fmtINR(r.prepayment) : '—'}</td>
      <td>${fmtINR(r.closing)}</td>
    `;
    tbody.appendChild(tr);
  });

  tfoot.innerHTML = `
    <tr class="totals-row">
      <td><strong>Total</strong></td>
      <td>—</td>
      <td><strong>${fmtINR(sumEMI)}</strong></td>
      <td><strong>${fmtINR(sumPrincipal)}</strong></td>
      <td><strong>${fmtINR(sumInterest)}</strong></td>
      <td><strong>${sumPrepayment > 0 ? fmtINR(sumPrepayment) : '—'}</strong></td>
      <td>—</td>
    </tr>
  `;

  show('table-section');
}

// ─── Input Hint ──────────────────────────────────────────────────────────────

function updatePrincipalHint() {
  const val = parseFloat(document.getElementById('principal').value) || 0;
  const hint = document.getElementById('principal-hint');
  if (!hint) return;
  if (val >= 1e7) hint.textContent = `${(val / 1e7).toFixed(2)} Cr`;
  else if (val >= 1e5) hint.textContent = `${(val / 1e5).toFixed(2)} L`;
  else hint.textContent = '';
}

// ─── Calculate & Render ──────────────────────────────────────────────────────

function calculate() {
  const P = parseFloat(document.getElementById('principal').value);
  const rate = parseFloat(document.getElementById('rate').value);
  const tenureVal = parseFloat(document.getElementById('tenure').value);
  const tenureUnit = document.getElementById('tenure-unit').value;
  const tenureMonths = tenureUnit === 'years' ? tenureVal * 12 : tenureVal;

  if (!P || !rate || !tenureMonths || P <= 0 || rate <= 0 || tenureMonths <= 0) {
    alert('Please enter valid positive values for all loan fields.');
    return;
  }

  window._origTenureMonths = tenureMonths;

  // Base schedule (no prepayment) — used to calculate savings
  const baseSchedule = buildSchedule(P, rate, tenureMonths);
  const baseTotalInterest = baseSchedule.totalInterest;

  // Prepayment inputs (populated in feat/prepayment)
  const prepayment = window.getPrepaymentInputs ? window.getPrepaymentInputs() : {};
  const hasPrepayment = prepayment.lumpSum > 0 || prepayment.extraEMI > 0;

  const schedule = hasPrepayment
    ? buildSchedule(P, rate, tenureMonths, prepayment)
    : baseSchedule;

  lastSchedule = { schedule, P, rate, tenureMonths };
  window.lastSchedule = lastSchedule;   // accessible to charts.js

  renderSummary(schedule, hasPrepayment ? baseTotalInterest : null);
  renderTable(schedule.rows);

  // Charts (populated in feat/charts)
  if (typeof renderCharts === 'function') {
    renderCharts(schedule, P);
  }

  // Scroll summary into view on first calculation (not on load)
  if (window._hasCalculated) {
    document.getElementById('summary').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  window._hasCalculated = true;
}

// ─── CSV Export ──────────────────────────────────────────────────────────────

function exportCSV() {
  if (!lastSchedule) return;
  const { rows } = lastSchedule.schedule;
  const header = ['Month', 'Opening Balance', 'EMI', 'Principal', 'Interest', 'Prepayment', 'Closing Balance'];
  const lines = [header.join(',')];
  rows.forEach(r => {
    lines.push([
      r.month,
      Math.round(r.opening),
      Math.round(r.emi),
      Math.round(r.principal),
      Math.round(r.interest),
      Math.round(r.prepayment),
      Math.round(r.closing),
    ].join(','));
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'amortization-schedule.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

// ─── Prepayment Inputs ───────────────────────────────────────────────────────

/**
 * Read prepayment values from the UI.
 * Exposed on window so calculator.js can call it without import coupling.
 */
window.getPrepaymentInputs = function () {
  const toggle = document.getElementById('prepayment-toggle');
  if (!toggle || !toggle.checked) return {};
  return {
    lumpSum:      parseFloat(document.getElementById('lump-sum').value)      || 0,
    lumpSumMonth: parseInt(document.getElementById('lump-sum-month').value)  || 1,
    extraEMI:     parseFloat(document.getElementById('extra-emi').value)     || 0,
  };
};

// ─── Event Wiring ────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-calculate').addEventListener('click', calculate);
  document.getElementById('btn-export').addEventListener('click', exportCSV);
  document.getElementById('principal').addEventListener('input', updatePrincipalHint);

  // Toggle prepayment inputs visibility
  const toggle = document.getElementById('prepayment-toggle');
  const inputs = document.getElementById('prepayment-inputs');
  toggle.addEventListener('change', () => { inputs.hidden = !toggle.checked; });

  // ── Slider ↔ Number input sync ─────────────────────────────────────────────
  function syncSlider(numberId, sliderId) {
    const num = document.getElementById(numberId);
    const sld = document.getElementById(sliderId);
    if (!num || !sld) return;
    num.addEventListener('input', () => { sld.value = num.value; });
    sld.addEventListener('input', () => {
      num.value = sld.value;
      if (numberId === 'principal') updatePrincipalHint();
    });
  }
  syncSlider('principal', 'principal-slider');
  syncSlider('rate', 'rate-slider');
  syncSlider('tenure', 'tenure-slider');

  // Tenure slider max adapts to unit
  document.getElementById('tenure-unit').addEventListener('change', () => {
    const unit = document.getElementById('tenure-unit').value;
    document.getElementById('tenure-slider').max = unit === 'years' ? 30 : 360;
  });

  // ── Enter key to calculate ─────────────────────────────────────────────────
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') calculate();
  });

  // ── Yearly view toggle ─────────────────────────────────────────────────────
  document.getElementById('yearly-view').addEventListener('change', () => {
    if (lastSchedule) renderTable(lastSchedule.schedule.rows);
  });

  // Run on load with default values
  calculate();
});
