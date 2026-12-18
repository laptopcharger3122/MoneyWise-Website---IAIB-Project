# MoneyWise — Make Every Rupee Count

**MoneyWise** is a browser-only pocket-money, expense, and savings control room built for school students in India (classes 9–12) for the **upGrad Ignite AI Buildathon 2026 — Problem Statement 01 (Financial Literacy)**.

It runs 100% locally in the browser with no backend, no user accounts, no API keys, and zero external chart or animation libraries.

---

## Problem & Target Users

- **Problem**: School students in India often receive pocket money, festival gifts, and small cash rewards without a simple, private way to see where their money actually goes. Small daily canteen snacks, travel fares, and impulse buys add up quietly, making it hard to stick to a savings target.
- **Target Users**: Indian school students in **classes 9–12** using mobile phones or laptops who need instant feedback in Indian Rupees (`₹`), practical budgeting lessons, and a distraction-free interface without connecting bank accounts.

---

## Features Mapped to F1–F6

| ID | Requirement | Implementation |
| --- | --- | --- |
| **F1** | **Add Transaction with Validation** | Log `date`, `type` (Money In / Money Out), `category`, `amount` in `₹`, and optional `note` (max 80 chars, plain text) via the Transactions tab or the global Quick-Add modal, with inline field-level error messages. |
| **F2** | **Persistent History** | All transactions and goals persist in browser `localStorage` (`moneywise.v1.*`), sorted newest first, surviving page refreshes. |
| **F3** | **Financial Summary** | Hero Net Balance with an animated rupee counter (showing a gentle warning in coral if negative) paired with Total Money In and Total Money Out. |
| **F4** | **Visual Analytics** | Hand-built SVG **Spending-by-Category Donut Chart** and **5-Week Spending Bar Chart**, computed directly from stored transactions. |
| **F5** | **Savings Goals** | Pick a category preset (`Vehicle`, `Sport`, `Clothing`, `Travel`, `Stationery`, `Tech & Study`) or `Other` for any custom name, set target `₹` and date, and track progress %, remaining amount, days left, required `₹/day`, milestone badges (`25% / 50% / 75% / 100%`), and 5 goal states (`No Goal`, `Active`, `Due Today`, `Completed`, `Expired` with **Extend goal**). |
| **F6** | **Dynamic Alerts** | Two live computed alerts on Overview: (a) daily savings pace required for the goal, and (b) top spending category percentage share. |

### Additional Built-In Modules

- **Money Coach (Overview)**: A **"Rule-based insights"** panel showing 3–4 deterministic tips computed strictly from stored transactions (top spending category, week-over-week comparison, realistic daily savings target, and a budgeting suggestion), with graceful empty-state guidance.
- **Money School**: 7 interactive financial literacy cards with practical student `₹` examples and mini-activities (Needs vs Wants sorter, `₹500` 50/30/20 budget-split slider, habit leak calculator, daily habit multiplier, goal feasibility simulator, 24-hour pause decision) plus a 5-question quiz with instant feedback and final score.
- **Skippable Intro Screen**: A 3.5-second animated SVG trajectory launch screen for first-time visitors (skipped automatically for returning users and replayable from Settings).

---

## Tech Stack

- **UI Framework**: React 19 + TypeScript
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons**: `lucide-react`
- **Charts & Animations**: Hand-built SVG components + CSS keyframes (honouring `prefers-reduced-motion`)
- **Fonts**: Google Fonts (`Plus Jakarta Sans` and `JetBrains Mono`)

No chart libraries, no animation libraries, no 3D libraries, no backend server, and no AI APIs are used at runtime.

---

## Setup, Run & Build Commands

```bash
# Install dependencies
npm install

# Start local development server (port 3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Build production bundle into dist/
npm run build
```

---

## Data Storage & Privacy

- **Browser-Only Persistence**: All state is stored locally in `window.localStorage` under three versioned keys:
  - `moneywise.v1.transactions`
  - `moneywise.v1.goal`
  - `moneywise.v1.meta`
- **Resilience**: Every storage read and write is wrapped in `try/catch` to handle blocked storage or corrupted JSON gracefully without crashing.
- **Plain-Text Safety**: User-entered notes are rendered strictly as React text nodes (never `dangerouslySetInnerHTML`).
- **Fictional Demo Data**: On a first visit, MoneyWise loads ~5 weeks of relative-dated **fictional** student transactions and a sample goal, clearly badged **DEMO DATA – fictional**. Students can switch cleanly via **Start with empty tracker**, **Reload demo data**, or **Clear all data** in Settings (each protected by an accessible confirmation modal).
- **Zero External Tracking**: No bank connections, no personal identifiers, no telemetry, and no network API requests for user financial data.

---

## Calculation Rules

All monetary math lives in pure functions inside `src/calc.ts`, and all input validation lives in `src/validation.ts`:

- **Integer Paise Arithmetic**: Amounts are stored as integer paise (`₹1 = 100 paise`) to eliminate floating-point drift, and formatted via `Intl.NumberFormat('en-IN')` (e.g., `₹1,25,000.50`).
- **Net Balance**: `totalInPaise - totalOutPaise`. Negative balances are allowed and surfaced with a coral warning.
- **Goal Progress & Remaining**: `progressPct = clamp(balance / target, 0, 100%)` and `remaining = max(target - balance, 0)`.
- **Days Left & Daily Requirement**: Whole local calendar days from today to `targetDate` (today = `0`), computed safely from validated `YYYY-MM-DD` parts. `requiredPerDay = ceil(remaining / max(daysLeft, 1))`.
- **Category Shares**: Computed via the **largest-remainder (Hamilton) method** so displayed integer percentages across active spending categories always sum to exactly **100%**. Zero expenses safely displays `"No spending recorded yet"`.
- **Weekly Insight**: Compares spending in the last 7 days (including today) against the previous 7 days, rendered only when the prior 7-day period has recorded spending.

---

## AI Tools and Libraries Used

- **Runtime AI APIs**: **None.** MoneyWise contains zero LLM or AI API calls; all alerts, charts, and Money Coach tips are 100% deterministic rule-based TypeScript calculations.
- **Development Environment**: Built with **Google AI Studio Build** as the coding assistant for UI scaffolding, TypeScript refactoring, and verification.
- **Libraries Used**: `react`, `react-dom`, `lucide-react`, `tailwindcss`, `@tailwindcss/vite`, `@vitejs/plugin-react`, `vite`, `typescript`, and `tsx` (for local verification scripts).

---

## Screenshots

> *Add your screenshots below before final submission.*

- `[Screenshot 1 — Intro Screen]`
- `[Screenshot 2 — Overview Control Room (Desktop)]`
- `[Screenshot 3 — Transactions & Filters]`
- `[Screenshot 4 — Savings Goals & Milestones]`
- `[Screenshot 5 — Money School Interactive Lab & Quiz]`
- `[Screenshot 6 — Mobile 320px / 375px View]`
