# Manual iPad Safari Test Report

- Project: OpenOEE
- Version: v0.2.0-beta
- Test date: 2026-12-21
- Platform: iPadOS Safari
- Test data: Synthetic production records

## Test Results

| Test | Result |
| --- | --- |
| Live website loading | PASS |
| Dashboard rendering | PASS |
| OEE calculation | PASS |
| Shift record creation | PASS |
| Production loss visualization | PASS |
| CSV export | PASS |
| CSV duplicate import | PASS |
| Duplicate prevention | PASS |
| Local storage after page refresh | PASS |

## Calculation Verification

- Planned time: 480 minutes
- Downtime: 48 minutes
- Ideal cycle time: 6 seconds
- Total units: 3888
- Good units: 3888

Expected and observed results:

- Availability: 90.00%
- Performance: 90.00%
- Quality: 100.00%
- OEE: 81.00%

## Known Issues

- Date input fields show minor layout overlap on iPad Safari.

## Limitations

This is a manual smoke test using synthetic data.
Additional browser, device, CSV import scenarios,
and real-world industrial validation remain necessary.
