# Baskılı T-Shirt — Premium storefront + 360° T-shirt configurator

This is a static website starter. It includes a responsive Turkish landing page and a procedural Three.js T-shirt model that can be rotated with mouse/touch drag.

## Run locally

Because the 3D editor uses JavaScript modules, serve the folder through a local web server (do not open `index.html` directly as a file).

With Python:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` from this folder.

## Deploy to Vercel

1. Create a new project/repository and upload the contents of this folder.
2. Import the repository in Vercel.
3. Framework Preset: **Other**.
4. Build Command: leave empty.
5. Output Directory: `.`
6. Deploy.

The Three.js engine and fonts are loaded from public CDNs, so visitors need an internet connection.

## What works in this starter

- Responsive minimal/premium storefront design.
- 3D T-shirt model built in Three.js; drag to rotate around the garment.
- Front, back and side camera presets.
- Shirt color selection.
- PNG/JPG/WEBP artwork upload to the selected face.
- Add text to the selected face.
- Print-width slider with demo price calculation.
- Size selection and demo cart counter.

## Important before taking real orders

The current cart is a front-end demonstration, not a live checkout. There is no inventory, customer account, payment gateway, order database, shipping integration, admin dashboard, or print-production export yet. Prices are demo values in `app.js` (`getUnitPrice`). Connect these parts to your chosen e-commerce/backend provider before accepting payments.

Only the T-shirt has a working 3D model in this starter. The product category cards for polo shirts, fleece, beanies, caps, hoodies, vests, neck warmers and tote bags are visual category navigation; each needs its own production-ready 3D model and print-zone mapping before its editor can be enabled.

For print production, add a separate high-resolution artwork export pipeline with calibrated physical dimensions and per-product print-area limits. The visual preview is not a print-ready production file.
