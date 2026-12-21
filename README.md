# OpenOEE
[![CI](https://github.com/nadinesapphireneil/open-oee-controller/actions/workflows/ci.yml/badge.svg)](https://github.com/nadinesapphireneil/open-oee-controller/actions/workflows/ci.yml)

[**Live Demo — Try OpenOEE**](https://nadinesapphireneil.github.io/open-oee-controller/)

**Hardware-independent production performance analytics**

OpenOEE is a local-first, open-source tool for measuring Overall Equipment Effectiveness (OEE), understanding production losses, and comparing equipment across manufacturing processes. It is intended for engineering students, process improvement teams, and small manufacturers.

**Status: v0.2.0-beta — early-access analytical software.** The core calculation engine is covered by automated tests. Full browser, device, and real-world process validation are still required before production deployment.

## Quick start

No account, paid service, server or hardware is required. Open `index.html` in a modern browser, or serve the repository locally:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000 and explore the synthetic demo workspace. Select **Open my workspace** to create your own records. The demo is separate from user data. You may also deploy the static files using a static website host such as GitHub Pages.

## Capabilities

- Planned-time-weighted OEE across equipment, periods and products.
- Availability, Performance, Quality (ideal-time weighted), and unit yield.
- Daily trend, equipment comparison, and productive/lost machine-minutes.
- Filter by equipment and date; search, edit, and remove records.
- Configurable process-specific OEE target.
- CSV template, validation, deduplication, conflict detection, export, and backward compatibility with v0.1.
- Explicit flags for performance above 100%; flagged records are excluded from summaries, not silently capped.
- 21 fictional records across three equipment types for demonstration.
- Local browser storage; no tracking, network transmission, or cloud dependency in the application.

## Measurement model

Each record describes one non-overlapping measurement period for one machine and one product/ideal cycle time. Split the period if its ideal rate changes. Only include the time during which production is scheduled when defining planned production time. First-pass good units exclude units that require rework.

For a single record, use:
- Availability = runtime / planned production time.
- Performance = (ideal cycle time × total count) / runtime.
- Quality = first-pass good count / total count.
- OEE = (ideal cycle time × first-pass good count) / planned production time.

All durations are converted to seconds before calculation. Reference: [Vorne, OEE calculation methodology](https://www.oee.com/calculating-oee/).

For multiple valid records with different ideal cycle times, OpenOEE explicitly aggregates the ideal productive time rather than averaging percentages:

| Metric | Aggregation |
| --- | --- |
| Availability | Sum runtime / sum planned time |
| Performance | Sum ideal time of all units / sum runtime |
| Quality (time weighted) | Sum ideal time of first-pass good units / sum ideal time of all units |
| Unit yield | Sum first-pass good units / sum total units |
| OEE | Sum ideal time of first-pass good units / sum planned time |

This mixed-rate extension keeps the three-factor product consistent with the aggregate OEE identity. Time-weighted quality and unit yield can differ when ideal cycle times differ. Across equipment, the time totals are additive machine-seconds, not elapsed wall-clock time.

If there is no output, quality is undefined; if runtime is zero, performance is undefined. OEE is zero when valid planned time exists but good output is zero. When there are no eligible records, all ratios with empty denominators display “—”. A record with performance above 100% is retained in its raw form and flagged for measurement review; it is excluded from the aggregate metrics, with an explicit count. A user must verify machine rates and counters before trusting any result.

## Data format

See [DATA_FORMAT.md](DATA_FORMAT.md), or download a CSV template in the interface. The header is:

```csv
name,date,shift,product,planned,stop,cycle,total,good
Assembly 01,2026-01-01,Day,Module A,480,30,4,6200,6050
```

CSV imports are atomic; an invalid or conflicting row rejects the batch. Exact duplicates are ignored. The same equipment/date/period/product key cannot be saved twice. The previous header from v0.1 is accepted with default shift and product fields. CSV uses UTF-8 and supports quoted fields. Spreadsheet-formula-like text prefixes and control characters are rejected.

## Architecture

`index.html` — semantic application shell; `style.css` — responsive and printable layouts; `app.js` — UI, local persistence, charts and file exchange; `core.js` — pure calculator, aggregation, import and validation. Device integration is intentionally decoupled. Use at most 10,000 records in this beta workspace; export backups regularly. The browser may clear local storage, and file-origin storage behavior is browser-dependent. No file is automatically synchronized.

## Quality assurance

Requires Node.js 20 or later for development tests only.

```sh
node --test tests/core.test.cjs tests/ui-contract.test.cjs
```

For an end-to-end browser test (optional; requires internet installation):

```sh
npm install --no-save --no-package-lock playwright@1.62.1
npx playwright install chromium
node tests/browser.smoke.cjs
```

GitHub Actions runs the core and UI contract tests and a Playwright Chromium smoke test on pushes and pull requests. The initial CI run passed.

A manual iPad Safari smoke test also passed the documented cases. A minor date-input layout issue was observed.

- [Manual iPad Safari Test Report](tests/manual-ipad-test.md)
- [Known Issue #1](https://github.com/nadinesapphireneil/open-oee-controller/issues/1)

Broader browser, device, accessibility, and real-world process validation is still required before production deployment.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Please use synthetic examples and never submit private factory data, proprietary university materials, credentials or personal information.

## Roadmap

- Equipment adapters for external CSV exports and validated sensor/event ingestion.
- Optional REST/MQTT gateway and a persistent multi-user backend.
- Shift calendars, time zone handling, downtime classifications, event overlap checks and loss Pareto charts.
- Independent process validation, accessibility checks, and internationalization.

The roadmap is not implemented in this release. OpenOEE is an analytical beta, not a machine controller, safety system, certified industrial measurement instrument, or substitute for site-specific engineering validation.

## License

MIT — see [LICENSE](LICENSE). Only publish contributions you have the right to distribute.
