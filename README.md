# Trii Homes — 360° Showroom Website

A static site (HTML/CSS/JS + Three.js from a CDN). It has no build step.

## Run it locally
ES modules don't load from `file://`, so serve the folder:

```bash
cd "trihomes website"
python3 dev-server.py            # then open http://localhost:5180 (never caches, always shows latest)
# or: npx serve .
```

## Editing content
Everything is in **`assets/js/data.js`**: contact details, products, finishes, fabrics, customer projects, gallery, features and specs. Items marked `TODO` are placeholders. **Replace the sample customer projects and stats with real ones before going live.**

## Products, prices and the product popup
Every product in `PRODUCTS` (in `assets/js/data.js`) gets a card in the **Shop**. Clicking the card opens a popup with photos from 6 angles, sizes, assembly time, what's in the box and a WhatsApp button. Each product also has its own link, e.g. `yoursite.com/#product/noor`.

| Field | What it does |
|---|---|
| `price`, `sizes` | Price on the card and in the popup. Set `SHOW_PRICES = false` to hide all prices. |
| `assembly`, `people`, `boxes`, `warranty` | The four fact tiles in the popup |
| `desc`, `highlights`, `dims`, `inBox` | Description and the expandable sections |
| `view360: true` | Also shows the product in the 3D showroom, plus a "3D · 360°" tab in its popup. Leave it off for products that don't need 3D. |
| `photos: ['assets/images/products/kosa-1.jpg', …]` | Real photos. These replace the rendered angles in the popup and on the card. |

The prices and dimensions in the file are **sample values**. Replace them before going live.

## Using your own 3D models (.glb)
1. Copy your files into **`assets/models/`**, e.g. `assets/models/aara-bed.glb`.
2. In `assets/js/data.js`, find the product in `PRODUCTS` and set `glb: 'assets/models/aara-bed.glb'`.
3. Refresh the page (Cmd+Shift+R).

The model replaces the demo model everywhere: the hero, the 360° showroom, the customer rooms and the rendered gallery photos. It is automatically centred, placed on the floor and scaled to the demo model's width.

| Setting | Use it when |
|---|---|
| `rotateY: 90` (or 180, -90) | the front of the model doesn't face the viewer |
| `widthMeters: 1.98` | you want the exact real width instead of auto-fit |
| `keepMaterials: true` | you want the model's own colours/textures exactly (the swatches are hidden for that product) |

**Swatches on your models:** with `keepMaterials: false`, parts whose material or mesh name contains *wood, frame, leg, oak, teak, walnut, sheesham, drawer…* follow the wood swatch, and parts containing *fabric, headboard, cushion, velvet, linen, upholstery…* follow the fabric swatch. Name your materials like that in Blender/SketchUp before exporting.

**Export tips:** use glTF Binary (.glb), Y-up, metres; aim for under 10 MB per model (Draco or Meshopt compression are both supported, e.g. `npx gltf-transform optimize in.glb out.glb`). If a file fails to load, the demo model is used and the browser console says why.

## Using real photos (recommended once you have them)
The site works today using 3D-rendered images. You can switch to real photos one item at a time:

| What | How |
|---|---|
| Gallery / feature image | Add `src: 'assets/images/products/aara-front.jpg'` to the item. It replaces the render. |
| Collection card | Add `photo: 'assets/images/products/kosa.jpg'` to the product in `PRODUCTS`. |
| Real-photo 360° product spin | Shoot **36 photos** (one every 10°) on a turntable or by walking around the bed, keeping the camera height and distance fixed. Save them as `assets/360/aara-walnut/01.jpg … 36.jpg` and set `frames: { walnut: [ ...36 paths ] }` on the product. That finish then shows the photo spin instead of 3D. |
| Real 360° customer room | Take a 360° panorama (phone panorama mode, Insta360, Ricoh Theta). Export it as an **equirectangular 2:1 JPG** (e.g. 6000×3000) and set `panorama: 'assets/360/jaipur-master.jpg'` on the project. |
| Customer room photo strip | `photos: ['assets/images/projects/jaipur-1.jpg', ...]` on the project. |

Compress images first (≤ 300 KB for regular photos, ≤ 2 MB for panoramas). https://squoosh.app works well.

## Files
- `index.html`: page structure
- `assets/css/style.css`: all styling
- `assets/js/data.js`: content
- `assets/js/models.js`: 3D furniture and furnished room
- `assets/js/viewer.js`: 360° turntable, room look-around, photo-sequence player, snapshot renderer
- `assets/js/textures.js`: procedural wood/fabric/floor textures
- `assets/js/main.js`: page interactions
