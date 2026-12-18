# Payment Fee Calculator by CheckoutFee (Chrome Extension)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-brightgreen.svg)](manifest.json)
[![Permissions: None](https://img.shields.io/badge/Permissions-None-success.svg)](manifest.json)

A fast, zero-permission Manifest V3 Chrome extension to calculate **Stripe, PayPal, Square, and Shopify Payments** processing fees, net payouts, and exact **reverse pricing** ("charge buyer to net $X").

Powered by the verified payment fee schedules at **[checkoutfee.com](https://checkoutfee.com/)**.

## Features

- **Net Payout Calculator**: Enter any USD sale amount to see exact fee, net payout, and effective fee % across 8 US online & POS channels.
- **Reverse Pricing (Gross-Up)**: Enter the target net amount you want to keep and get the exact buyer charge amount, guaranteed to cover processor fee rounding.
- **International & FX Toggles**: Add cross-border card (+1.0%–1.5%) and currency conversion (+1.0%–3.5%) surcharges in one click.
- **Zero Permissions (`permissions: []`)**: 100% offline local calculation, zero remote JS, zero tracking.

## Formulas

**Forward Fee (Gross → Net):**
```text
effectiveRate = basePct + (isIntl ? intlPct : 0) + (needsFx ? fxPct : 0)
fee           = roundCents(gross × effectiveRate + fixedFee)
net           = roundCents(gross - fee)
```

**Reverse Pricing (Charge Buyer to Net Target):**
```text
charge = ceilCents((targetNet + fixedFee) / (1 - effectiveRate))
// verified so charge - roundCents(charge × effectiveRate + fixedFee) >= targetNet
```

## Build & Test Locally

Requires Node.js >= 20 and `zip`/`unzip`.

```bash
npm run build   # Builds dist/ and release/checkoutfee-extension-v1.0.0.zip
npm test        # Runs unit tests + MV3 manifest & zip verification
```

### Load Unpacked in Chrome / Edge
1. Run `npm run build`.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the `dist/` directory.

## Links

- Full Payment Fee & FX Comparator: [https://checkoutfee.com/](https://checkoutfee.com/)
- Privacy Policy: [https://checkoutfee.com/privacy](https://checkoutfee.com/privacy)
- License: [MIT](LICENSE)
