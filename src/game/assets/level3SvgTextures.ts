export type Level3TextureKey =
  | 'l3_bg_sky'
  | 'l3_bg_hills'
  | 'l3_bg_orchard'
  | 'l3_trail_ground'
  | 'l3_fox_idle'
  | 'l3_fox_happy'
  | 'l3_fox_oops'
  | 'l3_fox_pocket'
  | 'l3_bin_biodegradable'
  | 'l3_bin_plastic'
  | 'l3_bin_ewaste_hazardous'
  | 'l3_bin_glass_metal'
  | 'l3_item_banana_peel'
  | 'l3_item_chip_wrapper'
  | 'l3_item_tin_can'
  | 'l3_item_aa_battery'
  | 'l3_grape_pergola'
  | 'l3_grapes_bunch'
  | 'l3_compost_pit'
  | 'l3_compost_rich'
  | 'l3_trail_sign';

function buildFoxSvg(pose: 'idle' | 'happy' | 'oops' | 'pocket'): string {
  const earTilt = pose === 'oops' ? 14 : pose === 'happy' ? -6 : 0;
  const mouthPath =
    pose === 'happy'
      ? 'M86 96 Q98 110 110 96'
      : pose === 'oops'
        ? 'M91 102 Q98 94 105 102'
        : 'M89 98 Q98 104 107 98';
  const eyeLeft =
    pose === 'happy'
      ? '<path d="M78 78 Q84 71 90 78" fill="none" stroke="#2c1608" stroke-width="4" stroke-linecap="round"/>'
      : pose === 'oops'
        ? '<circle cx="84" cy="78" r="5" fill="#2c1608"/><circle cx="82" cy="76" r="1.8" fill="#fff"/>'
        : '<circle cx="84" cy="78" r="4.5" fill="#2c1608"/><circle cx="82.5" cy="76.5" r="1.6" fill="#fff"/>';
  const eyeRight =
    pose === 'happy'
      ? '<path d="M106 78 Q112 71 118 78" fill="none" stroke="#2c1608" stroke-width="4" stroke-linecap="round"/>'
      : pose === 'oops'
        ? '<circle cx="112" cy="78" r="5" fill="#2c1608"/><circle cx="110" cy="76" r="1.8" fill="#fff"/>'
        : '<circle cx="112" cy="78" r="4.5" fill="#2c1608"/><circle cx="110.5" cy="76.5" r="1.6" fill="#fff"/>';
  const satchelBadge =
    pose === 'pocket'
      ? `<g transform="translate(114 146)">
          <rect x="0" y="0" width="28" height="24" rx="6" fill="#ffd54f" stroke="#4a220e" stroke-width="3.5"/>
          <path d="M6 8 L22 8 L18 16 L10 16 Z" fill="#1e88e5" stroke="#4a220e" stroke-width="2.5"/>
        </g>`
      : `<rect x="116" y="148" width="24" height="20" rx="6" fill="#2e8b57" stroke="#4a220e" stroke-width="3.5"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="230" viewBox="0 0 200 230">
    <!-- Ground shadow -->
    <ellipse cx="98" cy="214" rx="54" ry="10" fill="#1b3a24" opacity="0.24"/>
    <!-- Fluffy Tail -->
    <path d="M58 174 C18 166 12 118 42 104 C62 96 76 128 66 164 Z" fill="#e65c1e" stroke="#4a220e" stroke-width="4.5"/>
    <path d="M30 116 C38 100 58 102 56 122 C44 128 32 126 30 116 Z" fill="#fff8e7"/>
    <!-- Body -->
    <ellipse cx="98" cy="156" rx="40" ry="44" fill="#f06a24" stroke="#4a220e" stroke-width="4.5"/>
    <ellipse cx="98" cy="162" rx="22" ry="30" fill="#fff3dc"/>
    <!-- Green Eco Bandana -->
    <path d="M68 122 Q98 140 128 122 L116 140 Q98 150 80 140 Z" fill="#2e8b57" stroke="#4a220e" stroke-width="3.5"/>
    <circle cx="98" cy="134" r="5" fill="#ffd54f"/>
    <!-- Satchel / Pocket -->
    <line x1="74" y1="126" x2="124" y2="152" stroke="#4a220e" stroke-width="4"/>
    ${satchelBadge}
    <!-- Paws -->
    <ellipse cx="78" cy="202" rx="14" ry="9" fill="#4a220e"/>
    <ellipse cx="118" cy="202" rx="14" ry="9" fill="#4a220e"/>
    <!-- Ears -->
    <g transform="translate(68 48) rotate(${-earTilt})">
      <polygon points="0,0 -18,-36 16,-14" fill="#f06a24" stroke="#4a220e" stroke-width="4.5" stroke-linejoin="round"/>
      <polygon points="-2,-6 -11,-24 9,-12" fill="#ffe0b2"/>
    </g>
    <g transform="translate(128 48) rotate(${earTilt})">
      <polygon points="0,0 18,-36 -16,-14" fill="#f06a24" stroke="#4a220e" stroke-width="4.5" stroke-linejoin="round"/>
      <polygon points="2,-6 11,-24 -9,-12" fill="#ffe0b2"/>
    </g>
    <!-- Head -->
    <ellipse cx="98" cy="78" rx="42" ry="36" fill="#f06a24" stroke="#4a220e" stroke-width="4.5"/>
    <!-- Cream Cheeks -->
    <path d="M58 84 Q74 110 98 108 Q122 110 138 84 Q118 88 98 86 Q78 88 58 84 Z" fill="#fff8e7"/>
    <!-- Eyes & Nose -->
    ${eyeLeft}
    ${eyeRight}
    <ellipse cx="98" cy="88" rx="6.5" ry="5" fill="#2c1608"/>
    <path d="${mouthPath}" fill="none" stroke="#4a220e" stroke-width="3.5" stroke-linecap="round"/>
    ${pose === 'oops' ? '<text x="148" y="54" font-family="sans-serif" font-size="28" font-weight="900" fill="#d84315">!</text>' : ''}
    ${pose === 'happy' ? '<path d="M148 44 L152 54 L162 56 L154 62 L156 72 L148 66 L140 72 L142 62 L134 56 L144 54 Z" fill="#ffd54f" stroke="#4a220e" stroke-width="2.5"/>' : ''}
  </svg>`;
}

function buildNamedBinSvg(
  bodyHex: string,
  lidHex: string,
  labelLine1: string,
  labelLine2: string,
  symbolPath: string,
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="164" height="196" viewBox="0 0 164 196">
    <ellipse cx="82" cy="186" rx="54" ry="8" fill="#1b3a24" opacity="0.25"/>
    <!-- Lid -->
    <rect x="20" y="18" width="124" height="22" rx="10" fill="${lidHex}" stroke="#3e2723" stroke-width="4.5"/>
    <rect x="60" y="8" width="44" height="14" rx="7" fill="${lidHex}" stroke="#3e2723" stroke-width="4"/>
    <!-- Bin Body -->
    <path d="M28 40 L136 40 L126 176 Q125 184 116 184 L48 184 Q39 184 38 176 Z" fill="${bodyHex}" stroke="#3e2723" stroke-width="4.5"/>
    <!-- Label Plate -->
    <rect x="34" y="60" width="96" height="58" rx="12" fill="#ffffff" opacity="0.95" stroke="#3e2723" stroke-width="3"/>
    <text x="82" y="84" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="900" fill="#103522">${labelLine1}</text>
    <text x="82" y="104" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="800" fill="#264d39">${labelLine2}</text>
    <!-- Symbol -->
    <g transform="translate(82 146)">${symbolPath}</g>
  </svg>`;
}

export const LEVEL3_SVG_TEXTURES: Readonly<Record<Level3TextureKey, string>> = {
  // Golden-morning Kerala sky
  l3_bg_sky: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <defs>
      <linearGradient id="orchardSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#64c7f5"/>
        <stop offset="58%" stop-color="#bfe9ff"/>
        <stop offset="100%" stop-color="#fff4c7"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#orchardSky)"/>
    <circle cx="1060" cy="116" r="54" fill="#ffe082" opacity="0.95"/>
    <circle cx="1060" cy="116" r="76" fill="#ffe082" opacity="0.28"/>
  </svg>`,

  // Western Ghats emerald hills
  l3_bg_hills: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="280" viewBox="0 0 1280 280">
    <path d="M0 280 L0 148 Q180 54 360 132 Q560 36 780 128 Q980 58 1140 122 Q1220 96 1280 142 L1280 280 Z" fill="#63b572"/>
    <path d="M0 280 L0 186 Q220 112 450 182 Q680 96 920 176 Q1110 120 1280 186 L1280 280 Z" fill="#439657"/>
  </svg>`,

  // Kerala Orchard Midground: coconut palms, banana leaves, mango trees, terracotta garden wall
  l3_bg_orchard: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="300" viewBox="0 0 1280 300">
    <!-- Orchard Low Terracotta Wall -->
    <rect x="0" y="232" width="1280" height="68" fill="#4caf50"/>
    <rect x="0" y="216" width="1280" height="26" fill="#d98a6c" stroke="#6d4c41" stroke-width="3"/>
    <!-- Coconut Palm Left -->
    <path d="M110 236 Q126 146 146 66" fill="none" stroke="#795548" stroke-width="15" stroke-linecap="round"/>
    <path d="M146 66 Q102 44 68 78 M146 66 Q124 28 88 32 M146 66 Q184 30 218 52 M146 66 Q192 64 218 96" fill="none" stroke="#2e7d32" stroke-width="13" stroke-linecap="round"/>
    <!-- Mango Tree -->
    <rect x="348" y="142" width="24" height="94" rx="8" fill="#6d4c41"/>
    <circle cx="360" cy="116" r="56" fill="#2e8b57"/>
    <circle cx="326" cy="128" r="38" fill="#388e3c"/>
    <circle cx="394" cy="128" r="38" fill="#43a047"/>
    <circle cx="342" cy="114" r="8" fill="#ffb300"/>
    <circle cx="378" cy="130" r="8" fill="#ffa000"/>
    <circle cx="364" cy="96" r="7" fill="#ffd54f"/>
    <!-- Banana Tree Clump -->
    <rect x="640" y="164" width="16" height="72" rx="6" fill="#7cb342"/>
    <path d="M648 170 Q598 130 572 156 Q610 166 648 176 Z" fill="#558b2f"/>
    <path d="M648 166 Q698 124 726 154 Q688 168 648 174 Z" fill="#689f38"/>
    <path d="M648 160 Q638 112 668 104 Q664 138 648 164 Z" fill="#7cb342"/>
    <!-- Coconut Palm Right -->
    <path d="M1080 236 Q1066 146 1048 68" fill="none" stroke="#795548" stroke-width="15" stroke-linecap="round"/>
    <path d="M1048 68 Q1004 46 972 78 M1048 68 Q1028 30 992 34 M1048 68 Q1086 32 1120 56 M1048 68 Q1092 66 1118 98" fill="none" stroke="#1b5e20" stroke-width="13" stroke-linecap="round"/>
    <!-- Orchard House Silhouette -->
    <rect x="820" y="148" width="120" height="74" rx="6" fill="#fff8e1" stroke="#5d4037" stroke-width="4"/>
    <polygon points="806,152 880,100 954,152" fill="#c64b2c" stroke="#5d4037" stroke-width="4"/>
    <rect x="866" y="178" width="28" height="44" fill="#6d4c41"/>
  </svg>`,

  // Sunlit Earthen Orchard Trail
  l3_trail_ground: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="280" viewBox="0 0 512 280">
    <rect x="0" y="0" width="512" height="46" fill="#58b957"/>
    <rect x="0" y="46" width="512" height="168" fill="#d9a66c"/>
    <path d="M0 54 Q128 44 256 54 Q384 64 512 54 L512 72 L0 72 Z" fill="#e5ba85"/>
    <ellipse cx="90" cy="128" rx="22" ry="7" fill="#c48f55" opacity="0.55"/>
    <ellipse cx="278" cy="162" rx="30" ry="8" fill="#c48f55" opacity="0.5"/>
    <ellipse cx="430" cy="112" rx="20" ry="6" fill="#c48f55" opacity="0.5"/>
    <rect x="0" y="214" width="512" height="66" fill="#388e3c"/>
    <circle cx="64" cy="242" r="8" fill="#ffd54f" opacity="0.8"/>
    <circle cx="240" cy="252" r="7" fill="#ff8a65" opacity="0.8"/>
    <circle cx="412" cy="238" r="8" fill="#fff59d" opacity="0.8"/>
  </svg>`,

  // Fox Poses
  l3_fox_idle: buildFoxSvg('idle'),
  l3_fox_happy: buildFoxSvg('happy'),
  l3_fox_oops: buildFoxSvg('oops'),
  l3_fox_pocket: buildFoxSvg('pocket'),

  // Named Kerala Waste Bins
  l3_bin_biodegradable: buildNamedBinSvg(
    '#2e8b57',
    '#1f6d43',
    'BIODEGRADABLE',
    'WET / COMPOST',
    '<path d="M0 -16 C12 -14 18 -2 0 16 C-18 -2 -12 -14 0 -16 Z" fill="#c8e6c9" stroke="#1b5e20" stroke-width="2.5"/>',
  ),
  l3_bin_plastic: buildNamedBinSvg(
    '#1e88e5',
    '#1565c0',
    'PLASTIC',
    'DRY · HKS',
    '<polygon points="0,-16 16,12 -16,12" fill="none" stroke="#e3f2fd" stroke-width="4" stroke-linejoin="round"/>',
  ),
  l3_bin_ewaste_hazardous: buildNamedBinSvg(
    '#d84315',
    '#b71c1c',
    'E-WASTE',
    'HAZARD · ADULT',
    '<polygon points="0,-16 18,14 -18,14" fill="#ffd54f" stroke="#4a220e" stroke-width="3"/><text x="0" y="10" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="900" fill="#4a220e">!</text>',
  ),
  l3_bin_glass_metal: buildNamedBinSvg(
    '#f9a825',
    '#ef6c00',
    'GLASS &amp; METAL',
    'DRY RECYCLE',
    '<rect x="-12" y="-14" width="24" height="28" rx="6" fill="#fff8e1" stroke="#4a220e" stroke-width="3"/>',
  ),

  // Trail Litter Items
  l3_item_banana_peel: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#ffffff" fill-opacity="0.92" stroke="#2e8b57" stroke-width="4"/>
    <path d="M56 26 C52 46 34 62 24 72 C42 74 52 62 56 54 C60 64 72 76 88 70 C76 58 64 46 56 26 Z" fill="#fdd835" stroke="#5d4037" stroke-width="4" stroke-linejoin="round"/>
    <path d="M56 26 C58 48 56 68 48 82 C62 80 68 66 64 52" fill="#ffee58" stroke="#5d4037" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="52" y="18" width="8" height="10" rx="3" fill="#5d4037"/>
  </svg>`,

  l3_item_chip_wrapper: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#ffffff" fill-opacity="0.92" stroke="#1e88e5" stroke-width="4"/>
    <path d="M30 28 L82 28 L76 84 L36 84 Z" fill="#ef5350" stroke="#4a220e" stroke-width="4" stroke-linejoin="round"/>
    <rect x="35" y="44" width="42" height="22" rx="4" fill="#ffd54f" stroke="#4a220e" stroke-width="3"/>
    <line x1="42" y1="55" x2="70" y2="55" stroke="#4a220e" stroke-width="3" stroke-linecap="round"/>
    <path d="M30 28 L38 20 L48 28 L56 20 L64 28 L74 20 L82 28" fill="none" stroke="#4a220e" stroke-width="3"/>
  </svg>`,

  l3_item_tin_can: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#ffffff" fill-opacity="0.92" stroke="#f9a825" stroke-width="4"/>
    <rect x="34" y="28" width="44" height="56" rx="8" fill="#cfd8dc" stroke="#37474f" stroke-width="4"/>
    <ellipse cx="56" cy="28" rx="22" ry="7" fill="#eceff1" stroke="#37474f" stroke-width="3.5"/>
    <rect x="34" y="44" width="44" height="24" fill="#26a69a" stroke="#37474f" stroke-width="3"/>
    <line x1="42" y1="56" x2="70" y2="56" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,

  l3_item_aa_battery: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#ffffff" fill-opacity="0.92" stroke="#d84315" stroke-width="4"/>
    <rect x="40" y="28" width="32" height="60" rx="7" fill="#37474f" stroke="#212121" stroke-width="4"/>
    <rect x="49" y="20" width="14" height="8" rx="2" fill="#cfd8dc" stroke="#212121" stroke-width="3"/>
    <rect x="40" y="28" width="32" height="22" rx="5" fill="#ff7043" stroke="#212121" stroke-width="3"/>
    <text x="56" y="44" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="900" fill="#ffffff">+</text>
    <text x="56" y="75" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="900" fill="#ffd54f">-</text>
  </svg>`,

  // Grapevine Pergola
  l3_grape_pergola: `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="320" viewBox="0 0 440 320">
    <!-- Wooden Posts & Trellis Beam -->
    <rect x="42" y="74" width="24" height="238" rx="6" fill="#795548" stroke="#4e342e" stroke-width="4"/>
    <rect x="374" y="74" width="24" height="238" rx="6" fill="#795548" stroke="#4e342e" stroke-width="4"/>
    <rect x="18" y="48" width="404" height="32" rx="10" fill="#8d6e63" stroke="#4e342e" stroke-width="4.5"/>
    <!-- Lush Vine Canopy -->
    <ellipse cx="110" cy="54" rx="68" ry="34" fill="#2e8b57" stroke="#1b5e20" stroke-width="4"/>
    <ellipse cx="220" cy="46" rx="88" ry="38" fill="#388e3c" stroke="#1b5e20" stroke-width="4"/>
    <ellipse cx="332" cy="56" rx="68" ry="34" fill="#2e8b57" stroke="#1b5e20" stroke-width="4"/>
    <!-- Vine Leaves -->
    <circle cx="152" cy="84" r="18" fill="#4caf50" stroke="#1b5e20" stroke-width="3"/>
    <circle cx="290" cy="84" r="18" fill="#4caf50" stroke="#1b5e20" stroke-width="3"/>
  </svg>`,

  // Ripe Purple Grapes Bunch
  l3_grapes_bunch: `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="140" viewBox="0 0 120 140">
    <path d="M60 12 L60 36" stroke="#4e342e" stroke-width="6" stroke-linecap="round"/>
    <path d="M60 24 Q84 12 94 28 Q78 38 60 28 Z" fill="#4caf50" stroke="#1b5e20" stroke-width="3"/>
    <circle cx="42" cy="48" r="15" fill="#7b1fa2" stroke="#311b92" stroke-width="3.5"/>
    <circle cx="62" cy="46" r="15" fill="#8e24aa" stroke="#311b92" stroke-width="3.5"/>
    <circle cx="80" cy="50" r="15" fill="#7b1fa2" stroke="#311b92" stroke-width="3.5"/>
    <circle cx="48" cy="70" r="15" fill="#8e24aa" stroke="#311b92" stroke-width="3.5"/>
    <circle cx="72" cy="70" r="15" fill="#7b1fa2" stroke="#311b92" stroke-width="3.5"/>
    <circle cx="60" cy="92" r="15" fill="#9c27b0" stroke="#311b92" stroke-width="3.5"/>
    <circle cx="60" cy="112" r="13" fill="#7b1fa2" stroke="#311b92" stroke-width="3.5"/>
    <!-- Highlights -->
    <circle cx="38" cy="43" r="4" fill="#e1bee7" opacity="0.8"/>
    <circle cx="58" cy="41" r="4" fill="#e1bee7" opacity="0.8"/>
    <circle cx="56" cy="87" r="4" fill="#e1bee7" opacity="0.8"/>
  </svg>`,

  // Compost Pit (Initial with grape scraps)
  l3_compost_pit: `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="150" viewBox="0 0 210 150">
    <ellipse cx="105" cy="114" rx="88" ry="28" fill="#5d4037" stroke="#3e2723" stroke-width="5"/>
    <ellipse cx="105" cy="110" rx="74" ry="20" fill="#795548"/>
    <!-- Fallen Grape Scraps & Dry Leaves -->
    <circle cx="74" cy="108" r="9" fill="#8e24aa" stroke="#3e2723" stroke-width="2.5"/>
    <circle cx="88" cy="114" r="8" fill="#7b1fa2" stroke="#3e2723" stroke-width="2.5"/>
    <path d="M114 106 Q132 96 144 110 Q128 122 114 106 Z" fill="#c0ca33" stroke="#4e342e" stroke-width="2.5"/>
    <rect x="44" y="24" width="122" height="32" rx="12" fill="#2e8b57" stroke="#1b3a24" stroke-width="3.5"/>
    <text x="105" y="45" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="900" fill="#ffffff">COMPOST PIT</text>
  </svg>`,

  // Rich Compost Pit (Ready!)
  l3_compost_rich: `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="150" viewBox="0 0 210 150">
    <ellipse cx="105" cy="114" rx="88" ry="28" fill="#3e2723" stroke="#1b3a24" stroke-width="5"/>
    <path d="M40 112 Q105 68 170 112 Z" fill="#4e342e" stroke="#2c1608" stroke-width="4"/>
    <!-- Sprouting Green Shoot -->
    <path d="M105 84 L105 56" stroke="#2e7d32" stroke-width="5" stroke-linecap="round"/>
    <path d="M105 64 Q82 48 84 68 Q94 74 105 68 Z" fill="#66bb6a" stroke="#1b5e20" stroke-width="2.5"/>
    <path d="M105 62 Q128 46 126 66 Q116 72 105 66 Z" fill="#81c784" stroke="#1b5e20" stroke-width="2.5"/>
    <rect x="40" y="16" width="130" height="30" rx="12" fill="#ffd54f" stroke="#4a220e" stroke-width="3.5"/>
    <text x="105" y="36" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="900" fill="#4a220e">RICH COMPOST!</text>
  </svg>`,

  // Orchard Trail Sign ("NO BIN YET")
  l3_trail_sign: `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="170" viewBox="0 0 160 170">
    <rect x="72" y="72" width="16" height="90" rx="4" fill="#6d4c41" stroke="#3e2723" stroke-width="4"/>
    <rect x="14" y="24" width="132" height="58" rx="12" fill="#fff8e1" stroke="#5d4037" stroke-width="4.5"/>
    <text x="80" y="50" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="900" fill="#b71c1c">NO BIN HERE</text>
    <text x="80" y="70" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="800" fill="#4e342e">GATE AHEAD →</text>
  </svg>`,
};

export const LEVEL3_TEXTURE_KEYS = Object.keys(LEVEL3_SVG_TEXTURES) as readonly Level3TextureKey[];

export function toLevel3SvgDataUri(key: Level3TextureKey): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(LEVEL3_SVG_TEXTURES[key])}`;
}
