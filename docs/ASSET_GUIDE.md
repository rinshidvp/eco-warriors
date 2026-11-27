# Eco Warriors — Level 1 Asset Guide

Complete catalog of the **Level 1 (Bin Master Challenge)** 2D cartoon asset pack stored under `public/assets/`.

## Art Direction & Technical Spec

- **Style:** Vibrant flat-shaded 2D children's storybook cartoon with bold clean warm-brown outlines (`#4A220E`), crisp cel-shading bands, and warm sunlit Kerala colors.
- **No Text in Images:** Every bin and waste item relies strictly on color-coding and iconic visual symbols so copy remains 100% localized via `src/game/systems/i18n/` (English / Malayalam).
- **Transparency & Cropping:** All character poses, bins, waste items, and upper/mid/ground parallax layers are tightly cropped transparent `RGBA` PNGs (with `4px` uniform edge padding on sprites); only `bg_sky.png` is an opaque `RGB` full-bleed backdrop.
- **Mobile Performance Budget:** All **22 PNG assets total 867.8 KB** (~0.85 MB), sized cleanly for crisp rendering on `1280×720` landscape mobile viewports without bloated sprite sheets.
- **Licence:** Original custom project artwork created for **Eco Warriors** — **CC0 1.0 Universal (Public Domain Dedication) / Project-Owned** (free for commercial, educational, and redistribution use within Eco Warriors with zero third-party attribution or copyright restrictions).

---

## 1. Characters — Unni Kuttan (`public/assets/characters/`)

Young Kerala cartoon boy in a leaf-green eco-vest (with yellow leaf emblem), cream-yellow t-shirt, dark navy shorts, and green-and-white sneakers. Designed for Phaser 3 tween-based animations (idle breathing, happy squash-and-stretch, gentle `oops` horizontal shake).

| Filename | Dimensions | Size | Purpose | Licence |
|---|---:|---:|---|---|
| `public/assets/characters/unni_idle.png` | `166×360` | 59.8 KB | Default welcoming/standing pose with gentle wave; used with continuous idle breathing tween in menu & Level 1. | Project-Owned / CC0 1.0 |
| `public/assets/characters/unni_happy.png` | `163×360` | 59.1 KB | Joyful open-mouth laugh & celebratory lean; shown with squash-and-stretch + star burst on correct sort or level win. | Project-Owned / CC0 1.0 |
| `public/assets/characters/unni_thinking.png` | `135×360` | 58.1 KB | Curious hand-on-chin pose; shown while the player is dragging or selecting a waste item. | Project-Owned / CC0 1.0 |
| `public/assets/characters/unni_oops.png` | `141×360` | 60.0 KB | Gentle empathetic surprise pose; shown with soft horizontal shake and educational hint on wrong bin drop. | Project-Owned / CC0 1.0 |

---

## 2. Color-Coded Waste Bins (`public/assets/bins/`)

Distinct color-coded + symbol-coded bins aligned with `docs/WASTE_RULES.md` (color-blind friendly, no embedded text).

| Filename | Dimensions | Size | Purpose | Licence |
|---|---:|---:|---|---|
| `public/assets/bins/bin_biodegradable.png` | `197×256` | 48.0 KB | **Biodegradable (Wet / Organic)** bin — leaf-green body with cream leaf symbol. | Project-Owned / CC0 1.0 |
| `public/assets/bins/bin_plastic.png` | `208×256` | 49.0 KB | **Plastic (Dry — HKS Monthly)** bin — sky-blue body with white bottle-in-recycle-triangle icon. | Project-Owned / CC0 1.0 |
| `public/assets/bins/bin_ewaste_hazardous.png` | `216×256` | 56.6 KB | **E-Waste & Special Hazardous** bin — crimson-red body, amber-yellow lid, lightning-bolt warning triangle icon. | Project-Owned / CC0 1.0 |
| `public/assets/bins/bin_glass_metal.png` | `220×255` | 52.4 KB | **Glass & Metal (Dry Recyclables)** bin — golden-yellow body, teal lid, white glass-jar & tin-can icon. | Project-Owned / CC0 1.0 |

---

## 3. Waste Item Sprites (`public/assets/items/`)

Ten instantly recognizable Level 1 items fitted within a `160×160` max bounding box for crisp mobile drag-and-drop and tap-to-select gameplay.

| Filename | Dimensions | Size | Correct Bin (`BinId`) | Purpose | Licence |
|---|---:|---:|---|---|---|
| `public/assets/items/item_banana_peel.png` | `160×130` | 23.6 KB | `biodegradable` | Yellow curled banana peel organic waste sprite. | Project-Owned / CC0 1.0 |
| `public/assets/items/item_veg_scraps.png` | `150×160` | 35.3 KB | `biodegradable` | Carrot top, curly cucumber peel & tomato slice organic scraps sprite. | Project-Owned / CC0 1.0 |
| `public/assets/items/item_dry_leaves.png` | `160×148` | 32.7 KB | `biodegradable` | Cluster of 3 dried brown & amber leaves organic waste sprite. | Project-Owned / CC0 1.0 |
| `public/assets/items/item_plastic_bottle.png` | `101×160` | 18.3 KB | `plastic` | Clean empty light-blue PET water bottle with blue screw cap (no text). | Project-Owned / CC0 1.0 |
| `public/assets/items/item_chip_wrapper.png` | `127×160` | 21.2 KB | `plastic` | Crinkled empty orange-and-yellow foil snack pouch with chip graphic (no text). | Project-Owned / CC0 1.0 |
| `public/assets/items/item_plastic_bag.png` | `130×160` | 19.3 KB | `plastic` | Translucent sky-blue plastic carry bag with two loop handles (no text). | Project-Owned / CC0 1.0 |
| `public/assets/items/item_aa_battery.png` | `121×160` | 16.2 KB | `ewaste_hazardous` | Copper-top & charcoal cylindrical AA battery with lightning symbol (child-safety item). | Project-Owned / CC0 1.0 |
| `public/assets/items/item_medicine_strip.png` | `140×160` | 29.9 KB | `ewaste_hazardous` | Silver foil blister pack with 5 capsules & 1 popped cavity (child-safety item). | Project-Owned / CC0 1.0 |
| `public/assets/items/item_glass_jar.png` | `115×160` | 15.7 KB | `glass_metal` | Clean empty pale-aqua glass mason jar with gold metal lid (child-safety item). | Project-Owned / CC0 1.0 |
| `public/assets/items/item_tin_can.png` | `126×160` | 22.9 KB | `glass_metal` | Clean empty ribbed silver tin food can with teal-and-cream blank band. | Project-Owned / CC0 1.0 |

---

## 4. Layered Parallax Park Background (`public/assets/backgrounds/`)

Four 1280px-wide layers designed for `1280×720` landscape parallax (`TileSprite` horizontal scrolling supported cleanly on `bg_clouds`, `bg_trees_mid`, and `bg_grass_ground` with seamless left/right edges).

| Filename | Dimensions | Size | Depth / Placement (`1280×720`) | Purpose | Licence |
|---|---:|---:|---|---|---|
| `public/assets/backgrounds/bg_sky.png` | `1280×720` | 29.1 KB | Depth `0`, `y = 0` (static) | Full-bleed tropical Kerala morning sky with soft horizon bands and stylized golden sun. | Project-Owned / CC0 1.0 |
| `public/assets/backgrounds/bg_clouds.png` | `1280×260` | 21.1 KB | Depth `1`, `y = 24` (slow drift) | 4 fluffy flat-shaded cartoon clouds on transparent background for gentle horizontal `TileSprite` drift. | Project-Owned / CC0 1.0 |
| `public/assets/backgrounds/bg_trees_mid.png` | `1280×420` | 96.2 KB | Depth `2`, `y = 140` (mid parallax) | Layered Kerala hills, 4 curved coconut palm trees, and rounded sunlit park bushes (transparent above treetops). | Project-Owned / CC0 1.0 |
| `public/assets/backgrounds/bg_grass_ground.png` | `1280×320` | 43.2 KB | Depth `3`, `y = 400` (foreground) | Sunlit emerald park lawn, meandering sandy footpath, grass tufts, and daisies (transparent above grass edge). | Project-Owned / CC0 1.0 |

---

## Production & Swapping Notes

- All 22 assets share the same `#4A220E` dark warm-brown outline weight, cel-shaded highlight grammar, and sunlit Kerala color palette.
- `unni_idle`, `unni_thinking`, `unni_oops`, the 4 waste bins, and the 3 biodegradable items were generated with AI illustration and cleanly chroma-keyed/cropped to transparent RGBA PNGs; `unni_happy` was composited directly from `unni_idle` for exact character continuity; the remaining 7 waste items and 4 seamless parallax background layers were vector-illustrated to the exact same style specification and rasterized to optimized PNGs.
- Phaser 3 can load these directly in `BootScene.preload()` via `this.load.image(key, 'assets/...')`.
