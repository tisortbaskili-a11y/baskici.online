# Baskılı Tshirt — Website

Premium charcoal/gold storefront for Baskılı Tshirt Ankara.

## Included
- Responsive homepage and navigation
- User-provided transparent brand logo
- Interactive 3D T-shirt preview (Three.js via CDN)
- Front/back print canvases; upload artwork and add editable text
- Drag artwork on the 3D shirt, resize, rotate, delete
- Exact 9 T-shirt color sequence: black, white, gray, turquoise, saks blue, navy, yellow, orange, red
- Product catalog modal/carousel, color details, WhatsApp order actions
- WhatsApp, Instagram, Google Maps and address contact details

## Run locally
Open `index.html` from a local web server (recommended) because the 3D engine is loaded as an ES module:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploy to Vercel
1. Upload all files and the `assets` folder to the root of your GitHub repository.
2. In Vercel, import the repository.
3. Framework preset: **Other**. Build command: leave empty. Output directory: `.`.
4. Deploy. The domain `baskici.online` can then be connected in Vercel project settings.

## Notes
- Three.js is loaded from unpkg CDN; the browser needs internet access for the 3D studio.
- Catalog image files are retained as supplied source images and shown as full images, not cropped into pieces.
- T-shirt price shown in the editor is an illustrative starting price; confirm final print size and quantity before taking payment.
