# Home Loan Calculator

A fully client-side home loan / EMI calculator built with vanilla HTML, CSS, and JavaScript. No build tools or server required — just open `index.html` in any browser.

## Features

- **EMI Calculator** — compute monthly installment from principal, interest rate, and tenure
- **Amortization Schedule** — month-by-month breakdown of principal vs interest paid and remaining balance
- **Charts** — pie chart (principal vs interest split) and line chart (balance over time) powered by Chart.js
- **Prepayment Simulation** — model one-time lump-sum or recurring extra payments and see interest saved & tenure reduced

## Quick Start

```bash
git clone <repo-url>
cd homeloan-calculator
open index.html          # macOS
# or double-click index.html on Windows/Linux
```

No `npm install`. No dev server. It just works.

## Inputs

| Field                      | Description                                       |
| -------------------------- | ------------------------------------------------- |
| Loan Amount (₹)            | Principal borrowed                                |
| Annual Interest Rate (%)   | Yearly interest rate                              |
| Loan Tenure                | Duration in years or months                       |
| Prepayment — Lump Sum      | One-time extra payment at a chosen month          |
| Prepayment — Monthly Extra | Fixed extra amount added to principal every month |

## Sample Calculation

- Principal: ₹50,00,000
- Rate: 8.5% p.a.
- Tenure: 20 years

Expected EMI: **≈ ₹43,391**
Total Interest: **≈ ₹55,13,843**

## Project Structure

```
homeloan-calculator/
├── index.html        # UI layout and markup
├── style.css         # Styling and responsive layout
├── calculator.js     # EMI logic, amortization, prepayment math
├── charts.js         # Chart.js chart rendering
├── README.md         # This file
└── DECISIONS.md      # Log of architectural and design decisions
```

## Development

Each feature lives on its own branch and is merged into `main` via `--no-ff`:

```
feat/project-setup    → main
feat/emi-calculator   → main
feat/amortization-table → main
feat/charts           → main
feat/prepayment       → main
feat/ui-polish        → main
```

See `DECISIONS.md` for the rationale behind key choices.

## Production Deployment (Free)

This project is productionized as a static site on GitHub Pages using the free default github.io domain.

### 1. Enable Hosting

1. Push this repository to GitHub.
2. Open repository settings -> Pages.
3. Under Build and deployment, set Source to Deploy from a branch.
4. Select `main` branch and `/ (root)` folder.
5. Save, then wait for deployment to complete.

GitHub will publish the site at:

`https://<your-github-username>.github.io/<repository-name>/`

### 2. CI Checks

This repository includes a free GitHub Actions workflow at `.github/workflows/ci.yml` that runs on pushes and pull requests to `main`.

The workflow performs:

- Basic HTML sanity check (`<!DOCTYPE html>` exists in `index.html`)
- JavaScript syntax checks for `calculator.js` and `charts.js`

### 3. Go-Live Checklist

- Verify sample case: `₹50,00,000` at `8.5%` for `20 years` gives EMI around `₹43,391`
- Verify prepayment scenarios (lump sum and monthly extra) reduce total interest/tenure
- Verify yearly view toggle and CSV export
- Verify charts load and update on calculate
- Verify mobile layout and readability
- Verify behavior in latest Chrome, Safari, Firefox, and Edge

### 4. Rollback

If a deployment introduces issues:

1. Revert the faulty commit on `main`
2. Push the revert commit
3. GitHub Pages auto-redeploys to the last good version

### 5. Production Limitations

- Chart rendering depends on Chart.js CDN availability
- No analytics or error monitoring in v1
- No custom domain in v1
- For educational/estimation purposes only (not financial advice)
