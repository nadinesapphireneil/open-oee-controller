# OpenOEE Test Suite

Automated quality assurance for OpenOEE.

## Test Coverage

- OEE calculation accuracy
- Multi-equipment aggregation
- Input validation
- CSV import and export
- User interface structure
- End-to-end browser functionality

## Run Core Tests

```bash
node --test tests/core.test.cjs tests/ui-contract.test.cjs
```

## Run Browser Tests

```bash
node tests/browser.smoke.cjs
```

Browser tests require Playwright and Chromium.
