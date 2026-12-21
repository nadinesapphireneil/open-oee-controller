# Data contract v0.2

Each record describes one non-overlapping observation period for one piece of equipment and one product or consistent ideal cycle time. Date and period labels identify entries but do not enforce time boundaries. Avoid double-counting concurrent or overlapping observations of the same equipment.

| Column | Type / range | Unit and semantics |
|---|---|---|
| name | 1–120 characters | Equipment identifier |
| date | YYYY-MM-DD | Local production date |
| shift | 1–120 characters | Shift/period identifier (e.g. Day segment 1) |
| product | 1–120 characters | Product or rate identifier |
| planned | finite > 0 | Scheduled production time, minutes |
| stop | finite 0–planned | Stop time during scheduled production, minutes |
| cycle | finite > 0 | Ideal seconds/unit (not observed average cycle time) |
| total | non-negative safe integer | All produced units |
| good | non-negative safe integer <= total | First-pass acceptable units |

Input must not contain control characters or text starting with =, +, -, or @. The compound key is case-insensitive for equipment, period and product, with the exact calendar date. An import with identical values is skipped; a differing record with the same key is a conflict. Numeric data uses a dot decimal separator and no thousands separators. Input file limit is 5 MB; workspace limit 10,000 records.

A CSV converter from any PLC, sensor logger, MES, ERP or spreadsheet may emit these fields; device connection itself is not implemented. An adapter must independently account for resets, data gaps, overlapping events and unit conversions before creating records.

Legacy v0.1 headers `name,date,planned,stop,cycle,total,good` are accepted. Missing shift/product get defaults. Multiple v0.1 records with the same key and different values require adding distinct period identifiers before import.

All durations are internally converted to seconds. Flagged performance >100% is excluded from aggregate KPIs and loss decomposition. Reports distinguish time-weighted quality and count-based unit yield.
