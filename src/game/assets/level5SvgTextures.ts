export type Level5TextureKey =
  | 'l5_village_bg'
  | 'l5_village_litter'
  | 'l5_village_clean_glow'
  | 'l5_hks_hero'
  | 'l5_monster_normal'
  | 'l5_monster_surging'
  | 'l5_monster_shrinking'
  | 'l5_cleanup_pulse'
  | 'l5_sparkle'
  | 'l5_item_carry_bag'
  | 'l5_item_pet_bottles'
  | 'l5_item_glass_jar'
  | 'l5_item_milk_packet'
  | 'l5_item_banana_leaf'
  | 'l5_item_steel_flask'
  | 'l5_item_cutlery'
  | 'l5_item_cfl_bulb'
  | 'l5_item_blister_pack';

function keralaPalm(x: number, y: number, scale = 1): string {
  return `
    <g transform="translate(${x} ${y}) scale(${scale})">
      <path d="M0 140 Q-14 75 6 0" stroke="#795548" stroke-width="14" stroke-linecap="round" fill="none"/>
      <path d="M6 0 Q-48 -24 -76 18" stroke="#2e7d32" stroke-width="11" stroke-linecap="round" fill="none"/>
      <path d="M6 0 Q-26 -46 18 -56" stroke="#388e3c" stroke-width="10" stroke-linecap="round" fill="none"/>
      <path d="M6 0 Q54 -30 82 10" stroke="#2e7d32" stroke-width="11" stroke-linecap="round" fill="none"/>
      <path d="M6 0 Q44 4 64 42" stroke="#43a047" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M6 0 Q-38 10 -58 46" stroke="#43a047" stroke-width="9" stroke-linecap="round" fill="none"/>
      <circle cx="-4" cy="10" r="7" fill="#5d4037"/>
      <circle cx="10" cy="12" r="7" fill="#6d4c41"/>
    </g>
  `;
}

function keralaHouse(x: number, y: number, scale = 1): string {
  return `
    <g transform="translate(${x} ${y}) scale(${scale})">
      <rect x="18" y="64" width="164" height="92" rx="6" fill="#fff6df" stroke="#6d4c41" stroke-width="4"/>
      <!-- Terracotta sloped roof -->
      <path d="M0 72 L100 10 L200 72 Z" fill="#c84b26" stroke="#6d2312" stroke-width="4" stroke-linejoin="round"/>
      <path d="M14 68 L100 22 L186 68" fill="none" stroke="#e26a40" stroke-width="4"/>
      <!-- Veranda pillars & wooden door -->
      <rect x="82" y="102" width="36" height="54" rx="4" fill="#795548" stroke="#4e342e" stroke-width="3"/>
      <rect x="36" y="96" width="28" height="28" rx="4" fill="#81d4fa" stroke="#5d4037" stroke-width="3"/>
      <rect x="136" y="96" width="28" height="28" rx="4" fill="#81d4fa" stroke="#5d4037" stroke-width="3"/>
      <rect x="10" y="152" width="180" height="10" rx="4" fill="#b75e3c" stroke="#6d2312" stroke-width="2.5"/>
    </g>
  `;
}

function itemBadgeCard(bg: string, border: string, inner: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <rect x="6" y="6" width="100" height="100" rx="22" fill="${bg}" stroke="${border}" stroke-width="5"/>
    ${inner}
  </svg>`;
}

export const LEVEL5_SVG_TEXTURES: Readonly<Record<Level5TextureKey, string>> = {
  // Playful cartoon Kerala village background
  l5_village_bg: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <defs>
      <linearGradient id="l5Sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#6cc7f8"/>
        <stop offset="65%" stop-color="#c9f1ff"/>
        <stop offset="100%" stop-color="#eafbe7"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#l5Sky)"/>
    <!-- Warm sun & soft clouds -->
    <circle cx="1060" cy="112" r="46" fill="#ffe082" opacity="0.95"/>
    <g fill="#ffffff" opacity="0.88">
      <ellipse cx="220" cy="115" rx="54" ry="22"/>
      <ellipse cx="264" cy="108" rx="42" ry="20"/>
      <ellipse cx="640" cy="96" rx="64" ry="24"/>
      <ellipse cx="694" cy="92" rx="46" ry="20"/>
    </g>
    <!-- Distant Western Ghats hills -->
    <path d="M0 320 Q220 205 460 285 Q720 185 980 270 Q1140 225 1280 280 L1280 430 L0 430 Z" fill="#66bb6a"/>
    <path d="M0 350 Q280 260 560 330 Q860 250 1280 335 L1280 460 L0 460 Z" fill="#4caf50"/>
    <!-- Coconut palms -->
    ${keralaPalm(112, 225, 0.92)}
    ${keralaPalm(385, 215, 0.85)}
    ${keralaPalm(895, 210, 0.9)}
    ${keralaPalm(1175, 225, 0.95)}
    <!-- Cartoon Kerala village houses & Mini-MCF kiosk -->
    ${keralaHouse(120, 232, 0.95)}
    ${keralaHouse(930, 238, 0.92)}
    <!-- Village Mini-MCF Green Signpost -->
    <g transform="translate(560 258)">
      <rect x="64" y="56" width="12" height="82" fill="#5d4037"/>
      <rect x="0" y="14" width="140" height="52" rx="10" fill="#1b5e20" stroke="#ffffff" stroke-width="4"/>
      <text x="70" y="38" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="900" fill="#ffd54f">WARD MINI-MCF</text>
      <text x="70" y="55" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="800" fill="#ffffff">HARITHA KARMA SENA</text>
    </g>
    <!-- Lush village meadow & curving paved lane -->
    <rect x="0" y="395" width="1280" height="325" fill="#7cb342"/>
    <!-- Backwater canal strip along right edge -->
    <path d="M980 420 Q1120 400 1280 424 L1280 495 Q1120 470 960 492 Z" fill="#29b6f6" stroke="#0288d1" stroke-width="3"/>
    <!-- Village road -->
    <path d="M0 445 Q420 408 820 445 Q1060 468 1280 452 L1280 620 Q840 605 420 622 L0 612 Z" fill="#d7c4a3" stroke="#9e8762" stroke-width="4"/>
    <path d="M0 528 Q420 502 820 528 Q1060 544 1280 532" fill="none" stroke="#f5eedc" stroke-width="5" stroke-dasharray="28 22" opacity="0.7"/>
  </svg>`,

  // Scattered plastic clutter overlay (fades out as village gets cleaned)
  l5_village_litter: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <!-- Crinkled plastic bags & wrappers along village lane -->
    <g opacity="0.92">
      <path d="M350 455 Q372 436 398 452 L404 484 Q375 496 346 480 Z" fill="#ff8a65" stroke="#bf360c" stroke-width="3"/>
      <rect x="442" y="486" width="44" height="22" rx="6" transform="rotate(-12 464 497)" fill="#81d4fa" stroke="#0277bd" stroke-width="3"/>
      <path d="M535 456 Q562 440 584 462 L578 490 Q548 494 530 478 Z" fill="#ce93d8" stroke="#6a1b9a" stroke-width="3"/>
      <rect x="655" y="470" width="48" height="20" rx="6" transform="rotate(14 679 480)" fill="#fff59d" stroke="#f57f17" stroke-width="3"/>
      <path d="M760 492 Q788 476 810 494 L802 522 Q774 528 756 512 Z" fill="#ef9a9a" stroke="#c62828" stroke-width="3"/>
      <rect x="920" y="458" width="46" height="22" rx="7" transform="rotate(-18 943 469)" fill="#80deea" stroke="#00838f" stroke-width="3"/>
      <circle cx="1038" cy="482" r="14" fill="#ffcc80" stroke="#e65100" stroke-width="3"/>
      <!-- Smoggy dust puffs near the monster -->
      <ellipse cx="890" cy="405" rx="76" ry="26" fill="#90a4ae" opacity="0.38"/>
      <ellipse cx="975" cy="390" rx="54" ry="20" fill="#78909c" opacity="0.32"/>
    </g>
  </svg>`,

  // Visibly cleaned Kerala village bloom & celebration overlay (fades in as cleanliness -> 100%)
  l5_village_clean_glow: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <!-- Festive village marigold & green leaf toran -->
    <path d="M180 150 Q640 218 1100 150" fill="none" stroke="#2e7d32" stroke-width="5"/>
    <g>
      <circle cx="290" cy="168" r="10" fill="#ffb300" stroke="#e65100" stroke-width="2"/>
      <circle cx="400" cy="182" r="10" fill="#ff7043" stroke="#bf360c" stroke-width="2"/>
      <circle cx="520" cy="192" r="10" fill="#ffd54f" stroke="#f57f17" stroke-width="2"/>
      <circle cx="640" cy="196" r="11" fill="#ffb300" stroke="#e65100" stroke-width="2"/>
      <circle cx="760" cy="192" r="10" fill="#ffd54f" stroke="#f57f17" stroke-width="2"/>
      <circle cx="880" cy="182" r="10" fill="#ff7043" stroke="#bf360c" stroke-width="2"/>
      <circle cx="990" cy="168" r="10" fill="#ffb300" stroke="#e65100" stroke-width="2"/>
    </g>
    <!-- Blooming roadside flowers along clean lane -->
    <g>
      <circle cx="340" cy="436" r="10" fill="#ffca28"/><circle cx="340" cy="436" r="4" fill="#e65100"/>
      <circle cx="480" cy="426" r="9" fill="#f06292"/><circle cx="480" cy="426" r="3.5" fill="#ffd54f"/>
      <circle cx="760" cy="430" r="10" fill="#ffca28"/><circle cx="760" cy="430" r="4" fill="#e65100"/>
      <circle cx="910" cy="436" r="9" fill="#ec407a"/><circle cx="910" cy="436" r="3.5" fill="#ffd54f"/>
      <circle cx="1075" cy="428" r="10" fill="#ffca28"/><circle cx="1075" cy="428" r="4" fill="#e65100"/>
    </g>
    <!-- Butterflies in clean air -->
    <g transform="translate(460 270)">
      <ellipse cx="-8" cy="-4" rx="10" ry="7" fill="#ffd54f" stroke="#e65100" stroke-width="2"/>
      <ellipse cx="8" cy="-4" rx="10" ry="7" fill="#ffd54f" stroke="#e65100" stroke-width="2"/>
    </g>
    <g transform="translate(830 250)">
      <ellipse cx="-8" cy="-4" rx="10" ry="7" fill="#81d4fa" stroke="#0277bd" stroke-width="2"/>
      <ellipse cx="8" cy="-4" rx="10" ry="7" fill="#81d4fa" stroke="#0277bd" stroke-width="2"/>
    </g>
  </svg>`,

  // Virtual Haritha Karma Sena (HKS) teen member sprite
  l5_hks_hero: `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="220" viewBox="0 0 180 220">
    <!-- Ground shadow -->
    <ellipse cx="90" cy="204" rx="48" ry="11" fill="#1b5e20" opacity="0.28"/>
    <!-- Legs & shoes -->
    <rect x="66" y="148" width="18" height="46" rx="7" fill="#283593" stroke="#1a237e" stroke-width="3"/>
    <rect x="96" y="148" width="18" height="46" rx="7" fill="#283593" stroke="#1a237e" stroke-width="3"/>
    <ellipse cx="74" cy="196" rx="14" ry="8" fill="#37474f"/>
    <ellipse cx="106" cy="196" rx="14" ry="8" fill="#37474f"/>
    <!-- Torso with green Haritha Karma Sena vest -->
    <rect x="54" y="84" width="72" height="72" rx="18" fill="#2e8b57" stroke="#103522" stroke-width="4"/>
    <rect x="78" y="84" width="24" height="72" fill="#e8f5e9"/>
    <!-- HKS Badge -->
    <rect x="96" y="98" width="24" height="16" rx="4" fill="#ffd54f" stroke="#5d3a00" stroke-width="2"/>
    <text x="108" y="110" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9" font-weight="900" fill="#103522">HKS</text>
    <!-- Cloth reusable collection tote -->
    <rect x="116" y="116" width="38" height="42" rx="8" fill="#fff3c4" stroke="#8d6e63" stroke-width="3.5"/>
    <path d="M124 116 Q135 98 146 116" fill="none" stroke="#8d6e63" stroke-width="3.5"/>
    <text x="135" y="142" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="900" fill="#2e8b57">♻</text>
    <!-- Arms -->
    <path d="M54 96 Q34 112 36 134" stroke="#d79667" stroke-width="14" stroke-linecap="round" fill="none"/>
    <path d="M126 96 Q142 110 138 128" stroke="#d79667" stroke-width="14" stroke-linecap="round" fill="none"/>
    <!-- Head & friendly expression -->
    <circle cx="90" cy="52" r="30" fill="#d79667" stroke="#5d3a1a" stroke-width="3.5"/>
    <path d="M60 48 Q64 16 92 18 Q120 18 120 48 Q106 34 90 36 Q74 34 60 48 Z" fill="#263238"/>
    <!-- Green HKS cap brim -->
    <path d="M62 34 Q90 22 122 36" stroke="#1b5e20" stroke-width="8" stroke-linecap="round" fill="none"/>
    <circle cx="80" cy="52" r="4" fill="#1a237e"/>
    <circle cx="100" cy="52" r="4" fill="#1a237e"/>
    <path d="M78 65 Q90 74 102 65" fill="none" stroke="#4e342e" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,

  // Playful cartoon Plastic Monster (normal)
  l5_monster_normal: `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260">
    <ellipse cx="130" cy="238" rx="84" ry="16" fill="#263238" opacity="0.24"/>
    <!-- Tangled plastic bag & bottle body -->
    <path d="M48 168 Q34 104 78 66 Q104 34 148 44 Q202 44 214 98 Q232 148 202 198 Q174 234 128 232 Q74 234 48 168 Z" fill="#7e57c2" stroke="#311b92" stroke-width="5"/>
    <!-- Embedded crinkled plastic bottles & carry bag ears -->
    <path d="M64 68 L44 30 L84 48 Z" fill="#4fc3f7" stroke="#01579b" stroke-width="4" stroke-linejoin="round"/>
    <path d="M188 64 L216 28 L174 44 Z" fill="#ff8a65" stroke="#bf360c" stroke-width="4" stroke-linejoin="round"/>
    <rect x="66" y="148" width="38" height="58" rx="10" transform="rotate(-14 85 177)" fill="#81d4fa" stroke="#0277bd" stroke-width="3.5"/>
    <rect x="156" y="144" width="36" height="54" rx="10" transform="rotate(16 174 171)" fill="#ffcc80" stroke="#e65100" stroke-width="3.5"/>
    <rect x="112" y="168" width="42" height="30" rx="8" fill="#a5d6a7" stroke="#2e7d32" stroke-width="3"/>
    <!-- Wobbly plastic-bag arms -->
    <path d="M46 136 Q16 126 18 158" stroke="#9575cd" stroke-width="16" stroke-linecap="round" fill="none"/>
    <path d="M214 136 Q244 126 242 158" stroke="#9575cd" stroke-width="16" stroke-linecap="round" fill="none"/>
    <!-- Goofy expressive cartoon eyes & mischievous grin -->
    <circle cx="102" cy="108" r="20" fill="#ffffff" stroke="#311b92" stroke-width="4"/>
    <circle cx="158" cy="108" r="20" fill="#ffffff" stroke="#311b92" stroke-width="4"/>
    <circle cx="106" cy="110" r="8" fill="#1a237e"/>
    <circle cx="154" cy="110" r="8" fill="#1a237e"/>
    <path d="M96 144 Q130 162 164 144" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
    <!-- Crinkled cup crown -->
    <path d="M108 44 L116 18 L146 18 L152 44 Z" fill="#ef5350" stroke="#b71c1c" stroke-width="3.5"/>
  </svg>`,

  // Playful Plastic Monster surging (when strengthened by a mistake)
  l5_monster_surging: `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260">
    <ellipse cx="130" cy="240" rx="94" ry="16" fill="#bf360c" opacity="0.28"/>
    <path d="M36 172 Q22 96 74 54 Q108 24 156 34 Q214 38 226 96 Q244 154 210 206 Q180 238 128 236 Q66 238 36 172 Z" fill="#ab47bc" stroke="#4a148c" stroke-width="6"/>
    <path d="M62 60 L34 18 L86 42 Z" fill="#29b6f6" stroke="#01579b" stroke-width="4"/>
    <path d="M192 58 L226 18 L174 40 Z" fill="#ff7043" stroke="#bf360c" stroke-width="4"/>
    <rect x="60" y="148" width="42" height="62" rx="10" transform="rotate(-16 81 179)" fill="#4fc3f7" stroke="#0277bd" stroke-width="3.5"/>
    <rect x="160" y="146" width="40" height="58" rx="10" transform="rotate(18 180 175)" fill="#ffb74d" stroke="#e65100" stroke-width="3.5"/>
    <!-- Raised arms & goofy boastful face -->
    <path d="M38 124 Q10 88 26 70" stroke="#ce93d8" stroke-width="18" stroke-linecap="round" fill="none"/>
    <path d="M222 124 Q250 88 234 70" stroke="#ce93d8" stroke-width="18" stroke-linecap="round" fill="none"/>
    <circle cx="100" cy="106" r="22" fill="#fff9c4" stroke="#4a148c" stroke-width="4"/>
    <circle cx="160" cy="106" r="22" fill="#fff9c4" stroke="#4a148c" stroke-width="4"/>
    <circle cx="104" cy="108" r="9" fill="#b71c1c"/>
    <circle cx="156" cy="108" r="9" fill="#b71c1c"/>
    <path d="M90 144 Q130 172 170 144 Z" fill="#ffffff" stroke="#4a148c" stroke-width="4"/>
  </svg>`,

  // Playful Plastic Monster shrinking (when weakened by Cleanup Power)
  l5_monster_shrinking: `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260">
    <ellipse cx="130" cy="224" rx="60" ry="12" fill="#2e7d32" opacity="0.22"/>
    <path d="M74 172 Q66 122 96 94 Q130 74 166 94 Q194 122 184 172 Q166 208 130 208 Q92 208 74 172 Z" fill="#9575cd" stroke="#4527a0" stroke-width="5"/>
    <rect x="86" y="156" width="28" height="40" rx="8" fill="#81d4fa" stroke="#0277bd" stroke-width="3"/>
    <rect x="144" y="156" width="28" height="40" rx="8" fill="#ffcc80" stroke="#e65100" stroke-width="3"/>
    <!-- Surprised wide eyes & tiny O-mouth -->
    <circle cx="108" cy="126" r="16" fill="#ffffff" stroke="#4527a0" stroke-width="3.5"/>
    <circle cx="152" cy="126" r="16" fill="#ffffff" stroke="#4527a0" stroke-width="3.5"/>
    <circle cx="108" cy="126" r="6" fill="#1a237e"/>
    <circle cx="152" cy="126" r="6" fill="#1a237e"/>
    <circle cx="130" cy="154" r="9" fill="#ffffff" stroke="#4527a0" stroke-width="3.5"/>
    <!-- Sparkles peeling plastic away -->
    <circle cx="64" cy="96" r="7" fill="#ffd54f"/>
    <circle cx="198" cy="102" r="8" fill="#66bb6a"/>
    <circle cx="130" cy="64" r="6" fill="#ffd54f"/>
  </svg>`,

  // Non-violent Cleanup Power eco-wave aura
  l5_cleanup_pulse: `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
    <circle cx="90" cy="90" r="72" fill="none" stroke="#66bb6a" stroke-width="10" stroke-dasharray="22 12"/>
    <circle cx="90" cy="90" r="46" fill="#e8f5e9" fill-opacity="0.65" stroke="#ffd54f" stroke-width="6"/>
    <text x="90" y="102" text-anchor="middle" font-family="system-ui, sans-serif" font-size="38" font-weight="900" fill="#1b5e20">♻</text>
  </svg>`,

  // Clean village sparkle
  l5_sparkle: `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72">
    <path d="M36 4 L43 27 L66 36 L43 45 L36 68 L29 45 L6 36 L29 27 Z" fill="#ffd54f" stroke="#f57f17" stroke-width="3"/>
    <circle cx="36" cy="36" r="6" fill="#ffffff"/>
  </svg>`,

  // 9 Village Wave Item Icons
  l5_item_carry_bag: itemBadgeCard(
    '#fff3e0',
    '#e65100',
    `<path d="M34 42 L78 42 L84 86 Q56 94 28 86 Z" fill="#ff8a65" stroke="#bf360c" stroke-width="4"/>
     <path d="M44 42 Q44 24 56 24 Q68 24 68 42" fill="none" stroke="#bf360c" stroke-width="4"/>
     <line x1="40" y1="62" x2="72" y2="62" stroke="#ffffff" stroke-width="3" stroke-dasharray="6 4"/>`,
  ),

  l5_item_pet_bottles: itemBadgeCard(
    '#e3f2fd',
    '#1565c0',
    `<rect x="34" y="34" width="22" height="54" rx="8" fill="#81d4fa" stroke="#0277bd" stroke-width="3.5"/>
     <rect x="39" y="24" width="12" height="10" rx="3" fill="#0288d1"/>
     <rect x="60" y="40" width="20" height="48" rx="8" fill="#b3e5fc" stroke="#0277bd" stroke-width="3.5"/>
     <rect x="65" y="30" width="10" height="10" rx="3" fill="#0288d1"/>
     <path d="M40 56 L50 56 M66 60 L74 60" stroke="#ffffff" stroke-width="3"/>`,
  ),

  l5_item_glass_jar: itemBadgeCard(
    '#e8f5e9',
    '#2e7d32',
    `<rect x="34" y="36" width="44" height="52" rx="12" fill="#c8e6c9" stroke="#2e7d32" stroke-width="4"/>
     <rect x="38" y="24" width="36" height="12" rx="4" fill="#ffb300" stroke="#8d6e63" stroke-width="3"/>
     <path d="M44 48 L44 76" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>`,
  ),

  l5_item_milk_packet: itemBadgeCard(
    '#e1f5fe',
    '#0288d1',
    `<rect x="30" y="26" width="52" height="60" rx="8" fill="#ffffff" stroke="#0277bd" stroke-width="4"/>
     <rect x="30" y="46" width="52" height="20" fill="#29b6f6"/>
     <text x="56" y="60" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="900" fill="#ffffff">MILK</text>
     <path d="M30 26 L44 26 L30 40 Z" fill="#b3e5fc"/>`,
  ),

  l5_item_banana_leaf: itemBadgeCard(
    '#f1f8e9',
    '#558b2f',
    `<path d="M24 72 Q36 28 88 32 Q78 78 24 72 Z" fill="#66bb6a" stroke="#2e7d32" stroke-width="4"/>
     <path d="M28 70 Q56 50 84 36" fill="none" stroke="#c8e6c9" stroke-width="3.5" stroke-linecap="round"/>
     <circle cx="52" cy="64" r="7" fill="#ffd54f" stroke="#f57f17" stroke-width="2.5"/>`,
  ),

  l5_item_steel_flask: itemBadgeCard(
    '#eceff1',
    '#455a64',
    `<rect x="40" y="34" width="32" height="54" rx="10" fill="#b0bec5" stroke="#37474f" stroke-width="4"/>
     <rect x="44" y="22" width="24" height="12" rx="4" fill="#2e8b57" stroke="#103522" stroke-width="3"/>
     <path d="M48 44 L48 76" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>`,
  ),

  l5_item_cutlery: itemBadgeCard(
    '#fce4ec',
    '#c2185b',
    `<line x1="36" y1="84" x2="46" y2="28" stroke="#ec407a" stroke-width="7" stroke-linecap="round"/>
     <line x1="46" y1="28" x2="62" y2="24" stroke="#ec407a" stroke-width="7" stroke-linecap="round"/>
     <ellipse cx="72" cy="40" rx="10" ry="14" fill="#ffffff" stroke="#ad1457" stroke-width="3.5"/>
     <line x1="72" y1="54" x2="72" y2="86" stroke="#ad1457" stroke-width="5" stroke-linecap="round"/>`,
  ),

  l5_item_cfl_bulb: itemBadgeCard(
    '#fff8e1',
    '#d84315',
    `<rect x="44" y="68" width="24" height="18" rx="4" fill="#90a4ae" stroke="#37474f" stroke-width="3"/>
     <path d="M42 66 L42 36 Q42 26 50 26 Q58 26 58 36 L58 66 M58 36 Q58 26 66 26 Q72 26 72 36 L72 66" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>
     <path d="M42 66 L42 36 Q42 26 50 26 Q58 26 58 36 L58 66 M58 36 Q58 26 66 26 Q72 26 72 36 L72 66" fill="none" stroke="#d84315" stroke-width="2" stroke-linecap="round"/>
     <circle cx="82" cy="30" r="10" fill="#d84315"/>
     <text x="82" y="34" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="900" fill="#ffffff">!</text>`,
  ),

  l5_item_blister_pack: itemBadgeCard(
    '#ffebee',
    '#c62828',
    `<rect x="28" y="32" width="56" height="48" rx="8" fill="#cfd8dc" stroke="#546e7a" stroke-width="3.5"/>
     <circle cx="44" cy="48" r="7" fill="#ef5350" stroke="#b71c1c" stroke-width="2"/>
     <circle cx="68" cy="48" r="7" fill="#ef5350" stroke="#b71c1c" stroke-width="2"/>
     <circle cx="44" cy="66" r="7" fill="#ffb300" stroke="#e65100" stroke-width="2"/>
     <circle cx="68" cy="66" r="7" fill="#ffb300" stroke="#e65100" stroke-width="2"/>
     <circle cx="82" cy="30" r="10" fill="#c62828"/>
     <text x="82" y="34" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="900" fill="#ffffff">!</text>`,
  ),
};

export const LEVEL5_TEXTURE_KEYS = Object.keys(LEVEL5_SVG_TEXTURES) as Level5TextureKey[];

export function toLevel5SvgDataUri(key: Level5TextureKey): string {
  const svg = LEVEL5_SVG_TEXTURES[key].trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
