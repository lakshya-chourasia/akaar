# Aakaar · Precision Objects & Studio Hardware

[Live store](https://lakshya-chourasia.github.io/akaar/) · [Source](https://github.com/lakshya-chourasia/akaar)

A responsive checkout prototype for Quickeee by Lakshya Chourasia. Fourteen objects span audio, lighting and everyday desk tools. Choose a finish, edit quantities, compare offers, select delivery and complete a simulated payment. Use fictional details only.

## Submission materials

- [Download the narrated checkout demo (MP4, 64 seconds)](https://raw.githubusercontent.com/lakshya-chourasia/akaar/main/Aakaar-Narrated.mp4)
- [English captions](./Aakaar-English.srt)
- [Download all ten screenshots](https://raw.githubusercontent.com/lakshya-chourasia/akaar/main/Aakaar-Screenshots.zip)

The recording follows the desktop checkout with a synthetic Indian English voiceover and optional subtitles. The screenshots show all five screens at 1440 px and 360 px. For the full-page stills, sticky controls sit in the document flow to avoid covering content.

## Run locally

Use Node 22.12+ and Bun 1.4. From the repository root run

    bun install --frozen-lockfile
    bun run dev

Open http://localhost:3000. The guest shopping flow needs no secrets. The storefront entry point uses local state and browser storage. The older Firebase account modules are outside this flow. No payment gateway is connected.

    bun test src/utils
    bun run lint
    bun run build
    bun run preview

The lint script runs TypeScript. Vite builds a static dist directory for deployment at the origin root. For GitHub Pages use PAGES_BASE=/akaar/ bun run build. Test in a fresh browser profile to avoid older service workers and saved bags.

## A walkthrough with checkable totals

1. Search for the Hex-01 Machined Brass Pen. Add the default finish. At ₹749, standard delivery costs ₹49.
2. Increase the quantity to two. Refresh to check persistence. Standard delivery is now free and the subtotal is ₹1,498.
3. Try an invalid coupon, then apply FIRST200 while available. The payable amount should become ₹1,298.
4. Keep the sample address and standard delivery. Use fail@upi to try a decline, then demo@upi to succeed. Check the order ID, amount and delivery estimate before returning to the catalogue.

Delivery eligibility uses the product subtotal before the coupon. Standard delivery is free above ₹999. Express delivery adds its own surcharge. One offer applies at a time. Percentage savings round to whole rupees before the cap. Cash on delivery requires a final amount below ₹5,000.

## Design and engineering decisions

The catalogue borrows from printed equipment catalogues. The oversized serif headline and halftone texture give the opening screen character. Small monospaced numbers help shoppers compare prices. Checkout uses the same type and palette with less decoration so the address, payment method and total take priority.

React and TypeScript keep the five screens separate while sharing one bag. The catalogue lives in src/data/catalog.ts. The functions in src/utils/commerce.ts resolve variants and calculate offers and totals. The persistent store retains the last receipt so clearing a successful bag does not erase the confirmation. A failed payment keeps the bag available for retry.

Local storage makes the demo easy to reset, but offers no cross-device consistency or authoritative inventory. With more time I would test keyboard and screen reader navigation with shoppers, measure first-load performance on slower phones and expand automated coverage around the midnight expiry boundary.

## Browser walkthrough

Run the following in a second terminal with the development server running. The script writes screenshots and a desktop WebM to media/ using fresh browser profiles and sample information.

    bun add --dev playwright
    bunx playwright install chromium
    node walkthrough.mjs
