# Princorr storefront

Run npm run dev for editing. Run npm run build and npm start for a production preview. The build generates the catalogue ahead of time. The first development request may compile a route.

## Style

Use the header palette to preview Clay, Forest and Indigo. The sun or moon button switches light and dark modes. Each browser saves its own choice. Set the default data-palette in app/layout.tsx and the matching initial state in components/palette-switch.tsx. Edit app/brand.css for accent colours, backgrounds, typography and corner radius. Wall layout rules live in app/wallpaper/wall.css.

## Products

- /wallpaper contains the artwork catalogue. app/wallpaper/catalog.ts holds print names, prices, widths, materials and frame fees. The prices are estimates. Keep existing array IDs stable when adding art. Supply the matching numbered WebP and small thumbnail in public/princorr.
- /wallpaper/crimson-ronin shows the product configurator. The on-demand 3D viewer uses public/princorr/wall-model.js and viewer.js. Test vertical AR on a supported phone using HTTPS. The supplied images are previews and need print-ready licensed replacements.
- /wallpaper/studio supports one shape, size, frame and material per arrangement. Layouts are defined in configurator.tsx. Personal photos are local previews only. Bag descriptions persist in the browser. Send actual files separately.
- Quote requests use the current business number in the new configurator and components/product-configurator.tsx. Confirm that number is enabled for WhatsApp. The customer reviews and sends the message. No payment is taken.
- Original business product definitions remain in lib/products.ts. Review the existing stock photos before launch. Three unreachable photo URLs have fallback imagery.
- Authentication requires DATABASE_URL, JWT_SECRET and a provisioned database. Keep these out of source control. The inherited contact form simulates submission and still needs a delivery integration.
