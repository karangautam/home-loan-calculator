/* charts.js
 * Chart.js rendering: pie (principal vs interest) + line (balance over time)
 * Depends on Chart.js loaded via CDN in index.html
 */

'use strict';

let pieChart = null;
let lineChart = null;

/**
 * Render or update the two charts using the schedule data.
 * Called by calculator.js after every calculation.
 *
 * @param {object} schedule  { rows, emi, totalInterest, totalPrincipal, totalPrepayment }
 * @param {number} P         Original principal
 */
function renderCharts(schedule, P) {
  if (typeof Chart === 'undefined') {
    const note = document.getElementById('chart-runtime-note');
    if (note) note.hidden = false;
    return;
  }

  const note = document.getElementById('chart-runtime-note');
  if (note) note.hidden = true;

  const { rows, totalInterest, totalPrincipal, totalPrepayment } = schedule;

  // Thin out the line chart data for large schedules (plot every N months)
  const MAX_POINTS = 120;
  const step = Math.max(1, Math.ceil(rows.length / MAX_POINTS));
  const lineLabels = [];
  const lineData = [];
  rows.forEach((r, i) => {
    if (i % step === 0 || i === rows.length - 1) {
      lineLabels.push(`M${r.month}`);
      lineData.push(Math.round(r.closing));
    }
  });

  renderPie(totalPrincipal, totalInterest, totalPrepayment);
  renderLine(lineLabels, lineData);

  document.getElementById('charts-section').hidden = false;
}

// ─── Pie Chart ───────────────────────────────────────────────────────────────

function renderPie(principal, interest, prepayment) {
  const ctx = document.getElementById('chart-pie').getContext('2d');

  const labels = ['Principal', 'Interest'];
  const data = [Math.round(principal), Math.round(interest)];
  const colors = ['#3b82f6', '#ef4444'];

  if (prepayment > 0) {
    labels.push('Prepayment');
    data.push(Math.round(prepayment));
    colors.push('#f97316');
  }

  if (pieChart) {
    pieChart.data.labels = labels;
    pieChart.data.datasets[0].data = data;
    pieChart.data.datasets[0].backgroundColor = colors;
    pieChart.update();
    return;
  }

  pieChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: '#fff',
        hoverOffset: 8,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { padding: 16, font: { size: 13 } },
        },
        title: {
          display: true,
          text: 'Principal vs Interest',
          font: { size: 14, weight: '600' },
          padding: { bottom: 10 },
        },
        tooltip: {
          callbacks: {
            label(ctx) {
              const val = ctx.parsed;
              const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
              const pct = ((val / total) * 100).toFixed(1);
              return ` ${formatINR(val)} (${pct}%)`;
            },
          },
        },
      },
    },
  });
}

// ─── Line Chart ──────────────────────────────────────────────────────────────

function renderLine(labels, data) {
  const ctx = document.getElementById('chart-line').getContext('2d');

  if (lineChart) {
    lineChart.data.labels = labels;
    lineChart.data.datasets[0].data = data;
    lineChart.update();
    return;
  }

  lineChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Outstanding Balance',
        data,
        fill: true,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59,130,246,.12)',
        borderWidth: 2,
        pointRadius: 0,
        pointHitRadius: 8,
        tension: 0.3,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: 'Outstanding Balance Over Time',
          font: { size: 14, weight: '600' },
          padding: { bottom: 10 },
        },
        tooltip: {
          callbacks: {
            label(ctx) { return ` Balance: ${formatINR(ctx.parsed.y)}`; },
          },
        },
      },
      scales: {
        x: {
          ticks: {
            maxTicksLimit: 12,
            maxRotation: 0,
            font: { size: 11 },
          },
          grid: { display: false },
        },
        y: {
          ticks: {
            callback: v => formatINR(v),
            font: { size: 11 },
            maxTicksLimit: 6,
          },
          grid: { color: 'rgba(0,0,0,.06)' },
        },
      },
    },
  });
}

// ─── Helper ──────────────────────────────────────────────────────────────────

function formatINR(n) {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)}Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)}L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}
