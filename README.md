# MedLink — Last-Mile Healthcare Supply-Chain Intelligence

MedLink is an AI-powered medicine supply intelligence platform built to prevent essential medicine stockouts and expiry wastage across multi-facility healthcare networks before shortages occur.

## Problem Solved

Hospital and regional clinic pharmacies frequently experience simultaneous stockouts at one facility and unused surplus or near-expiry batches at nearby facilities due to fragmented visibility and reactive procurement. MedLink unifies facility inventory records, consumption burn rates, batch expiry horizons, and inter-facility transit constraints into a proactive coordination console.

## Core Capabilities

1. **Predictive Stockout Intelligence**
   - Computes effective daily consumption (`dailyConsumption * (1 + demandSurgePercent / 100)`) and exact days-to-stockout (`currentStock / effectiveDailyBurn`).
   - Classifies each facility batch as `Critical` (< 7 days or <= 60% of safety stock), `Warning` (7–14 days or below safety stock), `Optimal`, or `Surplus`.
2. **Medicine Expiry Intelligence**
   - Tracks batches expiring within `<= 30`, `<= 60`, and `<= 90` days.
   - Projects unconsumed units before expiry (`currentStock - floor(effectiveDailyBurn * expiryDays)`) and recommends priority FEFO dispensing or outbound transfer.
3. **Smart Resource Redistribution**
   - Matches surplus and near-expiry donor facilities to shortage-facing recipients while enforcing donor minimum safety-stock floors and maximum transit distance thresholds.
   - Provides an interactive **Generate & Approve Transfer Proposal** workflow that atomically updates donor and recipient stock levels, announces the update via `aria-live="polite"`, and records an authorized audit log.
4. **Intelligent Procurement Planning**
   - Calculates lead-time-adjusted reorder points (`ceil(effectiveDailyBurn * effectiveLeadTimeDays) + minSafetyStock`) and net recommended purchase order quantities after factoring planned transfers, with formula-safe RFC 4180 CSV export.
5. **Explainable AI Decision Intelligence**
   - Generates transparent root-cause explanations detailing *why* each risk occurs, *which* facilities are affected, and *what* mitigating action resolves it.
   - Auto-generates an **Executive AI Supply-Chain Briefing** using the server-side Express route (`POST /api/ai/briefing` with `@google/genai` `gemini-4-hydrogen`) when configured, with seamless deterministic browser intelligence fallback on static deployments.

## Benchmark Scenario Included

Pre-loaded in `src/data/initialInventory.ts` across **Facility A — City General Hospital**, **Facility B — Metro Health Center**, and **Facility C — District Rural Clinic**:

- **Medicine X · Amoxicillin 500mg**: Facility A (`5` units, `~4.0` days critical), Facility B (`100` units surplus, `35` days to expiry), Facility C (`20` units).
- **Medicine Y · Insulin Glargine**: Facility A (`80` units surplus), Facility B (`10` units critical), Facility C (`15` units warning).
- **Medicine Z · Ceftriaxone 1g**: Facility A (`20` units warning), Facility B (`15` units critical), Facility C (`120` units surplus, `48` days to expiry).
- Additional essential medicines (**Epinephrine 1mg/mL**, **Metformin 850mg**, **Azithromycin 250mg**) demonstrating 30-day expiry risk and pure external procurement scenarios.

## Architecture Overview

- `src/types/supplyChain.ts`: Strict TypeScript domain contracts (zero `any` types).
- `src/data/initialInventory.ts`: Benchmark facilities, transit routes, catalog, and baseline inventory batches.
- `src/utils/supplyChainEngine.ts`: Pure supply-chain prediction, expiry waste, redistribution matching, procurement, and deterministic briefing functions.
- `src/utils/supplyChainFilters.ts` & `src/utils/formatters.ts`: Pure workspace filter selectors and CSV/display formatters.
- `src/utils/validation.ts`: Input sanitization and numeric/text form validation.
- `src/hooks/useSupplyChain.ts`: Memoized reactive simulation state and atomic transfer/inventory handlers.
- `src/components/*`: Single-responsibility WCAG 2.1 AA accessible React components.
- `server.ts`: Express server hosting Vite middleware in dev and `/api/ai/briefing` for server-side Gemini synthesis.

## Accessibility & Security Standards

- **WCAG 2.1 AA/AAA**: Semantic HTML5 landmarks and `<table>` headers, visible `<label htmlFor>` associations, minimum 4.5:1 color contrast paired with icons and text labels, keyboard tab navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`), focus-trapped modals with `Escape` closure, and `aria-live="polite"` notifications.
- **Security**: Strict numeric/plain-text input sanitization, formula-safe CSV exports, React Error Boundary without stack traces, and server-side-only `GEMINI_API_KEY` handling via `.env.example`.

## Commands

```bash
# Install dependencies
npm install

# Run full-stack development server (Express + Vite on port 3000)
npm run dev

# Run TypeScript type check
npm run lint

# Run Vitest unit, integration, and jest-axe accessibility tests
npm test

# Build production frontend bundle and start production server
npm run build
npm start
```
