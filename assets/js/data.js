/* =====================================================================
   TRII HOMES — SITE CONTENT
   Everything editable lives in this file: products, finishes, customer
   projects, gallery images, specs and contact details.

   PHOTOS: any item with a `shot` is rendered from the 3D model. Add
   `src: 'assets/images/...jpg'` to that item and the real photo is used
   instead. See README.md for full instructions.
   ===================================================================== */

export const CONTACT = {
  phone: '+91 00000 00000',          // TODO: replace
  whatsapp: '910000000000',          // TODO: country code + number, digits only
  email: 'hello@triihomes.com',      // TODO: replace
  address: 'Trii Homes Workshop, Your City, India', // TODO: replace
  instagram: 'https://instagram.com/',
};

/* Wood finishes — used by the 360° swatches */
export const FINISHES = [
  { id: 'walnut', tint: '#8c7563', name: 'Royal Walnut', base: '#6a432a', grain: '#3a2316', rough: 0.5, seed: 11 },
  { id: 'teak', tint: '#e2ad78',   name: 'Golden Teak',  base: '#a8723f', grain: '#6f4521', rough: 0.52, seed: 23 },
  { id: 'oak', tint: '#ffffff',    name: 'Natural Oak',  base: '#cfae84', grain: '#9d7a52', rough: 0.58, seed: 37 },
  { id: 'ebony', tint: '#4e4038',  name: 'Smoked Ebony', base: '#33291f', grain: '#15100c', rough: 0.45, seed: 41 },
];

/* Headboard / upholstery fabrics */
export const FABRICS = [
  { id: 'linen',      name: 'Oat Linen',     color: '#d8cdbb' },
  { id: 'sage',       name: 'Sage Velvet',   color: '#8c9b82' },
  { id: 'navy',       name: 'Midnight Navy', color: '#323d55' },
  { id: 'terracotta', name: 'Terracotta',    color: '#b4664b' },
  { id: 'blush',      name: 'Dusty Blush',   color: '#c9a39a' },
];

/* Products shown in the 360° showroom.

   ▶ YOUR OWN 3D MODELS (.glb)
     1. Put the file in  assets/models/   e.g. assets/models/aara-bed.glb
     2. Set  glb: 'assets/models/aara-bed.glb'  on that product below.
     It then replaces the demo model everywhere (hero, 360° view,
     customer rooms, gallery images).
     Optional settings per product:
       rotateY: 90        → turn the model if its front doesn't face the camera
       widthMeters: 1.98  → real width; leave null to auto-fit
       keepMaterials: true→ keep the model's own colours/textures exactly
                            (wood/fabric swatches are hidden for it)
     With keepMaterials false, meshes/materials whose names contain
     "wood", "frame", "leg"…  follow the wood swatch, and
     "fabric", "headboard", "cushion"… follow the fabric swatch.

   ▶ REAL-PHOTO 360 instead: shoot 24–36 photos around the product and
     list them per finish, e.g. frames: { walnut: ['assets/360/aara-walnut/01.jpg', ...] } */
export const PRODUCTS = [
  // ── your own models ──
  { id: 'bed',        model: 'bed',        name: 'Aara Bed',            category: 'Beds',        hasFabric: false, glb: 'assets/models/aara-bed.glb',            rotateY: -90, widthMeters: 1.8,  keepMaterials: true,  frames: {}, view360: true,
    price: 32999, sizes: [{ id: 'queen', label: 'Queen', note: '60" × 78"', price: 32999 }, { id: 'king', label: 'King', note: '72" × 78"', price: 36999 }],
    assembly: '25 min', people: 2, boxes: 3, warranty: '10 yr', isNew: true,
    desc: 'A low, clean platform bed in solid Sheesham. It arrives flat-packed in three boxes and goes together with one Allen key.',
    highlights: ['Solid Sheesham frame, no particle board', 'Slatted base, load-tested to 450 kg', 'Pre-drilled cam-lock joints', 'Rounded, child-safe corners'],
    dims: [['Queen (W × L × H)', '166 × 212 × 92 cm'], ['King (W × L × H)', '198 × 212 × 92 cm'], ['Floor clearance', '12 cm']],
    inBox: ['Headboard panel', '2 side rails + foot rail', 'Slatted base (rolled)', 'Bolts, dowels & cam-locks (numbered)', 'Allen key + picture guide'] },
  { id: 'noor',       model: 'bed2', ref: 'bed', name: 'Noor Upholstered Bed', category: 'Beds', hasFabric: false, glb: 'assets/models/noor-bed.glb',         rotateY: 0,   widthMeters: 1.98, keepMaterials: true,  frames: {}, view360: true,
    price: 38999, sizes: [{ id: 'queen', label: 'Queen', note: '60" × 78"', price: 38999 }, { id: 'king', label: 'King', note: '72" × 78"', price: 42999 }],
    assembly: '35 min', people: 2, boxes: 3, warranty: '10 yr',
    desc: 'A soft, upholstered bed with a padded headboard on a solid wood frame. Ready to assemble, and the cover comes off for cleaning.',
    highlights: ['Padded headboard, removable cover', 'Solid wood inner frame', 'Tool-light assembly', 'Optional hydraulic storage'],
    dims: [['Queen (W × L × H)', '172 × 216 × 110 cm'], ['King (W × L × H)', '204 × 216 × 110 cm'], ['Floor clearance', '10 cm']],
    inBox: ['Upholstered headboard', 'Side rails + foot rail', 'Slatted base', 'Numbered hardware pack', 'Allen key + picture guide'] },
  // ── free CC0 models from Poly Haven (polyhaven.com) ──
  { id: 'nightstand', model: 'nightstand', name: 'Kosa Bedside Table',  category: 'Side Tables', hasFabric: false, glb: 'assets/models/polyhaven/side_table_01/side_table_01_1k.gltf',                   rotateY: 0,  widthMeters: 0.55, keepMaterials: true, tint: true,  frames: {},
    price: 7499, assembly: '10 min', people: 1, boxes: 1, warranty: '5 yr',
    desc: 'A compact bedside table with an open shelf, made in the same wood and finishes as our beds.',
    highlights: ['Solid Sheesham top and legs', 'Choose from 4 wood tones', 'Screw-in legs, no tools beyond the key'],
    dims: [['W × D × H', '55 × 40 × 52 cm'], ['Top load', '25 kg']],
    inBox: ['Top + shelf', '4 screw-in legs', 'Hardware pack', 'Allen key'] },
  { id: 'sidetable',  model: 'sidetable',  name: 'Bindu Carved Side Table', category: 'Side Tables', hasFabric: false, glb: 'assets/models/polyhaven/ClassicNightstand_01/ClassicNightstand_01_1k.gltf', rotateY: 0,  widthMeters: 0.57, keepMaterials: true, frames: {},
    price: 8999, assembly: '15 min', people: 1, boxes: 1, warranty: '5 yr',
    desc: 'A classic side table with a drawer, for a bedside or beside a reading chair.',
    highlights: ['Drawer on smooth runners', 'Solid wood carcass', 'Comes pre-finished, just assemble'],
    dims: [['W × D × H', '57 × 42 × 60 cm']],
    inBox: ['Carcass panels', 'Drawer (assembled)', 'Hardware pack', 'Allen key'] },
  { id: 'coffee',     model: 'coffee',     name: 'Rumi Coffee Table',   category: 'Living',      hasFabric: false, glb: 'assets/models/polyhaven/modern_coffee_table_01/modern_coffee_table_01_1k.gltf', rotateY: 90, widthMeters: 1.2,  keepMaterials: true, frames: {},
    price: 12499, assembly: '15 min', people: 1, boxes: 1, warranty: '5 yr',
    desc: 'A low coffee table with a lower shelf for books and baskets.',
    highlights: ['Solid wood top', 'Lower shelf for storage', 'Legs bolt on in minutes'],
    dims: [['W × D × H', '120 × 60 × 42 cm']],
    inBox: ['Top', 'Shelf', '4 legs', 'Hardware pack', 'Allen key'] },
  { id: 'console',    model: 'console',    name: 'Lahar TV Console',    category: 'Living',      hasFabric: false, glb: 'assets/models/polyhaven/modern_wooden_cabinet/modern_wooden_cabinet_1k.gltf',   rotateY: 0,  widthMeters: 2.0,  keepMaterials: true, tint: true,  frames: {},
    price: 18999, assembly: '40 min', people: 2, boxes: 2, warranty: '5 yr',
    desc: 'A long, low TV console with closed storage and a hidden cable channel.',
    highlights: ['Fits TVs up to 75"', 'Hidden cable channel', 'Choose from 4 wood tones'],
    dims: [['W × D × H', '200 × 42 × 55 cm'], ['Top load', '60 kg']],
    inBox: ['Carcass panels', 'Doors + hinges', 'Shelves', 'Numbered hardware pack', 'Allen key + picture guide'] },
  // ── your own models ──
  { id: 'armchair',   model: 'armchair',   name: 'Sukoon Lounge Chair', category: 'Living',      hasFabric: true,  glb: 'assets/models/sukoon-lounge-chair.glb', rotateY: 0,   widthMeters: 0.86, keepMaterials: true,  frames: {}, view360: true,
    price: 21999, assembly: '10 min', people: 1, boxes: 1, warranty: '5 yr', isNew: true,
    desc: 'A deep, low lounge chair with a solid wood frame and loose cushions.',
    highlights: ['Solid wood frame', 'Deep-seat cushions', 'Arms and back bolt on'],
    dims: [['W × D × H', '86 × 84 × 76 cm'], ['Seat height', '40 cm']],
    inBox: ['Seat frame', '2 arms + back', 'Cushions', 'Hardware pack', 'Allen key'] },
  { id: 'tara',       model: 'chair2', ref: 'armchair', name: 'Tara Accent Chair', category: 'Living', hasFabric: false, glb: 'assets/models/tara-accent-chair.glb', rotateY: 0, widthMeters: 0.62, keepMaterials: true, frames: {},
    price: 14999, assembly: '10 min', people: 1, boxes: 1, warranty: '5 yr',
    desc: 'A compact accent chair for a bedroom corner or a small living room.',
    highlights: ['Compact footprint', 'Padded seat and back', 'Screw-in legs'],
    dims: [['W × D × H', '62 × 66 × 80 cm'], ['Seat height', '44 cm']],
    inBox: ['Seat + back (assembled)', '4 legs', 'Hardware pack', 'Allen key'] },
];
/* `ref`      = demo model used for sizing/fallback for new products (bed2, chair2…).
   `tint`     = wood-finish swatches tint the model's own wood texture (for all-wood models).
   `view360`  = also show this product in the 3D showroom. Every product opens in the
                product popup either way (photos from every side + details).
   `photos`   = real product photos, e.g. photos: ['assets/images/products/kosa-1.jpg', ...].
                When set, these replace the rendered angles in the popup and the card.
   price / sizes / assembly / boxes / dims / inBox = shown in the popup. TODO: sample values, replace. */

/* Show prices on cards and in the product popup. Set false to hide them everywhere. */
export const SHOW_PRICES = true;

/* Room decoration — free CC0 models from Poly Haven, used at their real size */
export const DECOR = [
  { model: 'plant_tall',  glb: 'assets/models/polyhaven/potted_plant_01/potted_plant_01_1k.gltf', native: true, keepMaterials: true },
  { model: 'plant_round', glb: 'assets/models/polyhaven/potted_plant_02/potted_plant_02_1k.gltf', native: true, keepMaterials: true },
  { model: 'pendant',     glb: 'assets/models/polyhaven/modern_ceiling_lamp_01/modern_ceiling_lamp_01_1k.gltf', native: true, keepMaterials: true },
  { model: 'vase',        glb: 'assets/models/polyhaven/ceramic_vase_02/ceramic_vase_02_1k.gltf', native: true, keepMaterials: true },
];

/* Studio lighting: CC0 HDRI from Poly Haven gives real-world reflections */
export const HDRI = 'assets/hdri/studio_small_09_1k.hdr';
/* `ref` = which demo model to use for sizing/fallback when a product is new (bed2, chair2…). */

/* Customer projects — "Homes We've Furnished" 360° rooms.
   TODO: replace these sample entries with your real deliveries.
   Each room is rebuilt in 3D from its finish/fabric/wall colour.
   If you have a real 360° panorama photo (phone panorama / Insta360,
   equirectangular 2:1 JPG), set `panorama: 'assets/360/room.jpg'`
   and that photo is shown instead of the 3D room.
   Add `photos: ['assets/images/projects/...jpg']` for a real photo strip. */
export const PROJECTS = [
  {
    id: 'p1', title: 'Master Bedroom', place: 'Jaipur', year: '2026',
    items: 'Aara King Bed · 2 × Kosa Bedside · Lahar Console',
    finish: 'walnut', fabric: 'linen', wall: '#e8e0d3', floor: 'oak', rug: '#d6cab8', rugAccent: '#9b7b5c',
    panorama: null, photos: [],
  },
  {
    id: 'p2', title: 'Garden-facing Suite', place: 'Udaipur', year: '2026',
    items: 'Aara Queen Bed · Kosa Bedside · Sukoon Chair',
    finish: 'teak', fabric: 'sage', wall: '#dfe2d6', floor: 'oak', rug: '#e4dccd', rugAccent: '#7f8f73',
    panorama: null, photos: [],
  },
  {
    id: 'p3', title: 'City Apartment', place: 'Bengaluru', year: '2025',
    items: 'Aara King Bed · 2 × Kosa Bedside · Bindu Side Table',
    finish: 'ebony', fabric: 'navy', wall: '#d9dbdf', floor: 'teak', rug: '#cfd0d2', rugAccent: '#3b4660',
    panorama: null, photos: [],
  },
  {
    id: 'p4', title: 'Heritage Home', place: 'Jodhpur', year: '2025',
    items: 'Aara King Bed · Kosa Bedside · Rumi Coffee Table',
    finish: 'teak', fabric: 'terracotta', wall: '#efe1cf', floor: 'walnut', rug: '#e7d6bf', rugAccent: '#a85b40',
    panorama: null, photos: [],
  },
];

/* Feature cards */
export const FEATURES = [
  { title: 'Solid Sheesham, not particle board', text: 'Every load-bearing part is cut from seasoned solid wood, kiln-dried to 10–12% moisture so it won\'t warp in Indian summers.', shot: { model: 'bed', yaw: 62, elev: 10, dist: 1.6, target: [0.7, 0.3, 0.3] } },
  { title: 'Pre-drilled, cam-lock joints',       text: 'Steel cam-locks and threaded inserts pull every joint tight. It goes together in minutes and comes apart cleanly when you move.', shot: { model: 'bed', yaw: 40, elev: 4, dist: 1.05, target: [0.85, 0.2, 0.9] } },
  { title: 'Hydraulic storage option',           text: 'Lift the base with one hand to reach a full-size storage bay for quilts and luggage.', shot: { model: 'bed', yaw: 120, elev: 30 } },
  { title: 'Rounded, child-safe edges',          text: 'Every corner is sanded to a soft radius. No sharp edges at shin height.', shot: { model: 'bed', yaw: 48, elev: 28, dist: 1.3, target: [0.9, 0.4, 1.0] } },
  { title: 'Made to match',                      text: 'Bedside tables, consoles and side tables in the same wood and finish, so the whole room feels designed.', shot: { model: 'nightstand', yaw: 32, elev: 14 } },
  { title: 'Flat-packed, delivered free',        text: 'Compact boxes that fit any lift or stairway. Rather not build it yourself? Book our assembly team.', shot: { model: 'coffee', yaw: 20, elev: 26 } },
];

/* Specifications by size */
export const SPECS = {
  queen: {
    label: 'Queen', mattress: '60" × 78"',
    dims: [
      ['Overall (W × L × H)', '166 × 212 × 118 cm'],
      ['Mattress size', '152 × 198 cm (60" × 78")'],
      ['Floor clearance', '12 cm'],
      ['Headboard height', '118 cm'],
    ],
  },
  king: {
    label: 'King', mattress: '72" × 78"',
    dims: [
      ['Overall (W × L × H)', '198 × 212 × 118 cm'],
      ['Mattress size', '183 × 198 cm (72" × 78")'],
      ['Floor clearance', '12 cm'],
      ['Headboard height', '118 cm'],
    ],
  },
  common: [
    { title: 'Material & finish', rows: [
      ['Primary wood', 'Solid Sheesham (Indian Rosewood)'],
      ['Headboard', 'Channel-tufted, removable fabric cover'],
      ['Finish', 'Hand-rubbed PU matte, 4 tones'],
      ['Hardware', 'Steel cam-locks & threaded inserts, pre-drilled'],
    ]},
    { title: 'Storage options', rows: [
      ['Standard', 'Open base with slatted support'],
      ['Hydraulic', 'Full-bed lift-up storage'],
      ['Drawers', '2 side box drawers on soft-close runners'],
    ]},
    { title: 'Assembly & delivery', rows: [
      ['Assembly time', 'About 25 minutes, 2 people'],
      ['Tools', 'One Allen key, included'],
      ['Ships as', '3 flat-pack boxes'],
      ['Delivery', 'Free, to your door'],
      ['Assembly service', 'Optional, on request'],
    ]},
    { title: 'Warranty & care', rows: [
      ['Frame warranty', '10 years structural'],
      ['Finish warranty', '1 year'],
      ['Care', 'Dry microfibre cloth; avoid direct water'],
    ]},
  ],
};

/* "From box to bedroom" sticky story — each step swaps the image on the left */
export const CRAFT = [
  { title: 'Pick your piece', text: 'Choose a size and wood tone on the site or on WhatsApp. Every piece is cut from seasoned solid Sheesham.', shot: { model: 'bed', yaw: 70, elev: 8, dist: 1.25, target: [0.85, 0.28, 0.5], finish: 'oak' } },
  { title: 'It arrives flat-packed', text: 'Two or three sturdy boxes that fit through any lift, stairway or narrow door, delivered free to your doorstep.', shot: { model: 'console', yaw: 24, elev: 10, dist: 1.4, target: [0.3, 0.36, 0.2], finish: 'teak' } },
  { title: 'Every part is numbered', text: 'Panels, bolts and dowels are labelled to match a picture-only guide. Nothing to measure, nothing to guess.', shot: { model: 'bed', yaw: 40, elev: 4, dist: 1.05, target: [0.85, 0.2, 0.9] } },
  { title: 'One key, about 25 minutes', text: 'Pre-drilled joints and steel cam-locks pull everything tight. Two people, no drill, no carpenter.', shot: { model: 'bed', yaw: 28, elev: 6, dist: 1.7, target: [0.35, 0.86, -0.9] } },
  { title: 'Sleep on it for decades', text: 'A 10-year frame warranty. When you move, take it apart and it packs flat again.', shot: { room: 'p1', pos: [1.9, 1.45, 1.4], target: [-0.2, 0.75, -1.6], fov: 58 } },
];
