# StockPilot

Offline-first inventory and point-of-sale app by Phantom.exe.

## Features
- Product registration with barcode field, price, stock and low-stock level
- Inventory management (admin: add, edit, delete; cashier: view)
- Point of sale: barcode scan or search, shopping cart, cash / mobile money / card, change calculation
- Sales recording that reduces stock in a single all-or-nothing transaction
- Printable receipts
- Low-stock notifications
- Daily sales summary with payment breakdown and CSV export
- Admin and Cashier roles (interface-level demo, no passwords)
- Works offline: data lives in IndexedDB and a service worker caches the app

## Barcode scanners
USB and Bluetooth scanners act as keyboards: click the search box, scan, and the item is added to the cart when the scanner sends Enter.

## Stack
React, Tailwind CSS v4, IndexedDB (no backend), Vite.

## Run
```bash
npm install
npm run dev
```
The service worker only runs in the production build. To test offline: `npm run build`, `npm run preview`, open the app once online, then switch the browser to offline in DevTools → Network.

## Deploy
Push to `main`, set Settings → Pages → Source to GitHub Actions. Live at `https://<username>.github.io/stockpilot/`. After a redeploy, reload twice to pick up the new version (the service worker serves the cached copy first).

## Limits
- Data is stored per browser and device. There is no cloud sync yet, so two tills do not share stock. Supabase sync is the planned next step.
- Roles control what the interface shows; they are not real security because there is no server.
- Receipts are demo receipts, not tax invoices.
