# FlowLens — Frontend Performance Study

Advanced Frontend, Assignment 2. A React/TypeScript study of rendering and loading performance in a network-log investigation dashboard related to **Anomaly Detection Methods for Identifying Behavioral Indicators of Compromise in Network Logs**.

Both versions process the same **5,000 synthetic records**. The baseline mounts every row; the optimized version combines memoization, virtualization and lazy modules. Search, dataset/status/category filters, sorting, evidence details, status updates, JSON export and the three user roles are preserved.

## Run

Requires **Node.js 22.19+ or 24 LTS**, npm and a modern browser. All commands run from this `assignment 2` directory. This is a standalone package with no imports from Assignment 1 or NIRM.

```powershell
npm.cmd ci
npm.cmd run dev:baseline
```

In a second terminal in the same directory:

```powershell
npm.cmd run dev:optimized
```

| Version   | Development           | Production preview after build |
| --------- | --------------------- | ------------------------------ |
| Baseline  | http://127.0.0.1:5174 | http://127.0.0.1:6174          |
| Optimized | http://127.0.0.1:5175 | http://127.0.0.1:6175          |

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview:baseline
# Separate terminal:
npm.cmd run preview:optimized
```

Vite serves the mock REST API in development and preview. Serving only the generated static `dist` files does not supply `/api`. API changes persist in the server process and reset on restart. Each version uses its own session cookie and in-memory state.

| User    | Password    | Permissions                                  |
| ------- | ----------- | -------------------------------------------- |
| admin   | Admin123!   | Read, investigate, manage other users' roles |
| analyst | Analyst123! | Read and change investigation status         |
| viewer  | Viewer123!  | Read only                                    |

## Data and research scope

`data/alerts.json` is a fixed synthetic fixture: IDs FL-10000 through FL-14999, two labeled groups of 2,500 events, a 15-value activity history and illustrative scores/categories/statuses. The group names CICIDS2017 and CSE-CIC-IDS2018 provide UI context; the 5,000 records are not observations downloaded from those datasets. The fixture was generated with a fixed seed (42); its exact SHA-256 is `b85b6aa16d912943b31c2e1c8b17a7e3dd22a88ac804440aba15564e7ab950d5`.

Addresses, bytes, counts, history and scores are illustrative values, not validated behavioral evidence. Packet timing is absent. A category or high anomaly score does not establish compromise. The app demonstrates an analyst workflow over network flows as one kind of network log; it does not run or validate an anomaly detector.

`data/experiments.json` reuses the 12 saved metric rows from Assignment 1. Their recorded origin is the supporting study _Evaluating Connection History for Network Flow Anomaly Detection_, `NIRM/conference/results/history_ablation/matched_feature_metrics.csv` (two datasets, two detector families, Flow/History/Flow + History, five seeds, 1% calibration target). These earlier scientific metrics are separate from the frontend measurements in this assignment and were not recomputed here.

## Implementation

```text
baseline/src/       initial complete application; full DOM table, eager features
optimized/src/      memoized rows/calculations/callbacks, virtual list, lazy modules
shared/domain/      shared types, permissions and pure filtering
shared/server/      authenticated mock REST API shared by both versions
data/               fixed alerts and saved research metrics
tests/              domain and HTTP access-control tests
tools/              profiling, benchmark and bundle-analysis tools
docs/               six-page DOCX report and measured evidence
```

App composes feature pages; StoreProvider owns effects and mutations; the reducer applies immutable state changes; domain functions compute derived values. The optimized row consumes props rather than the store. Stable event IDs and cached style/callback props preserve `React.memo` comparisons.

| Technique             | Location                                   | Effect                                                           |
| --------------------- | ------------------------------------------ | ---------------------------------------------------------------- |
| React.memo            | `optimized/src/features/alerts/LogRow.tsx` | Skip unchanged row bodies                                        |
| useMemo               | `optimized/src/features/alerts/Alerts.tsx` | Cache filtered/sorted selection, categories and styles           |
| useCallback           | `optimized/src/app/App.tsx`, `Alerts.tsx`  | Stabilize callbacks and item keys                                |
| Virtualization        | `Alerts.tsx`, @tanstack/react-virtual      | 48 px rows, overscan 8; all records remain searchable/exportable |
| React.lazy / Suspense | `App.tsx`, `Alerts.tsx`                    | Load feature pages and evidence details on first use             |

`http://127.0.0.1:5175/?stage=memo` keeps memoization and lazy modules but disables virtualization. It is the intermediate rendering stage, not a separate third source tree.

## Measured results

Production interaction medians, **five runs per stage**, milliseconds; reduction = `(baseline - optimized) / baseline * 100`.

| Scenario                     | Baseline ms | Optimized ms | Reduction |
| ---------------------------- | ----------: | -----------: | --------: |
| Workspace help               |       117.7 |          6.1 |     94.8% |
| Search FL-100                |        98.2 |          9.7 |     90.1% |
| Destination diversity filter |       134.0 |         12.0 |     91.0% |
| Score sorting                |     1,056.1 |         14.6 |     98.6% |
| 20-step scrolling            |     1,527.3 |        343.1 |     77.5% |
| First evidence dialog        |       284.5 |        236.2 |     17.0% |

The mounted row count falls from 5,000 to 19 at the top of the measured viewport. Median JavaScript heap after garbage collection falls from 17.97 to 4.64 MiB; this is not total browser RAM. Workspace help renders 5,000 row bodies in baseline and zero in both memoized stages.

Initial JavaScript is 251.32 → 235.34 KiB (6.4% smaller), while total JavaScript is 251.32 → 301.05 KiB (19.8% larger). Initial refers to the unauthenticated shell; authenticated Alerts also loads its table chunk. Gzip figures in the manifests are estimates; the mock server does not compress responses.

Lighthouse authenticated cold-cache desktop performance medians are **67 → 92 / 100**, a 25-point change. Rendering and loading both contribute; this is not an isolated lazy-loading effect.

Environment: Intel(R) Core(TM) i7-10750H CPU @ 2.60GHz, Windows, Edge 159.0.4402.72, Node v24.19.0, interaction viewport 1440 × 1050. Interaction tests are unthrottled; Lighthouse uses its recorded desktop simulation. Both versions have the same 50 ms API delay and fixture. Alternating order, fresh contexts, medians and min/max reduce—but do not eliminate—measurement variability. Event-to-second-animation-frame is a paint approximation, not INP. First-dialog timing includes automation and cold lazy loading. React render durations are reported only from development builds.

Virtualization has the largest additional effect on sorting and DOM/memory cost. Memoization helps unrelated updates but preserves the full DOM in the intermediate stage. More code, dependency maintenance, fixed-height assumptions and first-use module latency are the main costs. Filtering remains on the main thread and the API still transfers every record. The report discusses these limits and the noisier first-dialog result.

## Evidence and reproduction

The [technical report](docs/Technical_Report.docx) contains six pages. The [comparison CSV](docs/measurements/comparison.csv) contains the before/after table, and [summary JSON](docs/measurements/summary.json) includes median/min/max values. Raw results and Browser DevTools traces are in `docs/measurements/`; official React DevTools screenshots/exports and browser screenshots are in `docs/profiling/`; original Lighthouse HTML/JSON reports are in `docs/lighthouse/`; bundle manifests are in `docs/bundles/`.

Browser automation requires Microsoft Edge installed on Windows. Lighthouse tooling uses its standard Program Files (x86) path. Run one benchmark at a time, keep both required servers open, and avoid source edits or other browser workloads during a series.

```powershell
# With both development servers running:
npm.cmd run test:functional
npm.cmd run profile
npm.cmd run measure

# With both production preview servers running:
npm.cmd run measure:production
npm.cmd run measure:loading
npm.cmd run profile:browser
npm.cmd run measure:results
```

The official React DevTools interface is also available at `/profiler.html` on either development server. Its record control profiles the embedded application and exports standard DevTools JSON. This host and its dependencies are absent from the production bundle. Browser traces can be imported into Edge/Chrome DevTools Performance. `profile:browser` captures those traces in the installed browser's actual DevTools interface.

`npm test` covers data uniqueness/group sizes, filter intersections, immutable sorting, empty/exact lookup and HTTP authentication/roles/logout. `test:functional` checks both tables, the final record, status changes, empty search, complete filtered export, 503/Retry and a 390 px viewport. `build` checks TypeScript and creates both production variants. Generated dependencies, builds and verification intermediates are ignored by Git.

## Assignment coverage

| Criterion                   | Implementation and evidence                                                                        |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| Bottleneck analysis · 4     | Baseline, React DevTools recordings, Browser DevTools traces/screenshots, baseline Lighthouse runs |
| Rendering optimization · 6  | React.memo, useMemo, useCallback, virtual list and intermediate-stage measurements                 |
| Lazy loading / bundles · 4  | Lazy feature/detail chunks, Suspense, chunk manifests, initial/total byte comparison               |
| Experimental evaluation · 4 | Five repeated runs, medians/ranges, percentages, memory results and trade-offs                     |
| Quality / documentation · 2 | Typed modules, tests, standalone package, README and six-page DOCX report                          |

## References

- [React memo](https://react.dev/reference/react/memo), [useMemo](https://react.dev/reference/react/useMemo), [useCallback](https://react.dev/reference/react/useCallback), [lazy](https://react.dev/reference/react/lazy), [Profiler](https://react.dev/reference/react/Profiler).
- [TanStack Virtual API](https://tanstack.com/virtual/latest/docs/api/virtualizer).
- [Lighthouse performance scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring).
