export type Level4TextureKey =
  | 'l4_room_kitchen'
  | 'l4_room_bedroom'
  | 'l4_room_bathroom'
  | 'l4_room_clutter'
  | 'l4_clean_sparkle'
  | 'l4_superhero_crest'
  | 'l4_item_veg_peels'
  | 'l4_item_milk_packet'
  | 'l4_item_broken_glass'
  | 'l4_item_phone_charger'
  | 'l4_item_leaking_battery'
  | 'l4_item_scrap_notebooks'
  | 'l4_item_sanitary_pouch'
  | 'l4_item_medicine_strip'
  | 'l4_item_shampoo_bottle';

function keralaRoofHeader(): string {
  return `
    <!-- Sloped Kerala Mangalore terracotta tile roof eaves -->
    <rect x="0" y="0" width="1280" height="58" fill="#b84323"/>
    <path d="M0 58 Q40 76 80 58 Q120 76 160 58 Q200 76 240 58 Q280 76 320 58 Q360 76 400 58 Q440 76 480 58 Q520 76 560 58 Q600 76 640 58 Q680 76 720 58 Q760 76 800 58 Q840 76 880 58 Q920 76 960 58 Q1000 76 1040 58 Q1080 76 1120 58 Q1160 76 1200 58 Q1240 76 1280 58 L1280 42 L0 42 Z" fill="#d3542d" stroke="#6d2312" stroke-width="3"/>
    <rect x="0" y="64" width="1280" height="12" fill="#6b4226"/>
  `;
}

function keralaPalmWindow(x: number, y: number, w: number, h: number): string {
  return `
    <g transform="translate(${x} ${y})">
      <rect x="0" y="0" width="${w}" height="${h}" rx="10" fill="#87d7fa" stroke="#5d3a1a" stroke-width="7"/>
      <circle cx="${Math.round(w * 0.76)}" cy="${Math.round(h * 0.28)}" r="16" fill="#ffe082"/>
      <!-- Distant coconut palm fronds -->
      <path d="M22 ${h - 4} Q36 ${Math.round(h * 0.55)} 46 ${Math.round(h * 0.42)}" stroke="#6d4c41" stroke-width="7" fill="none"/>
      <path d="M46 ${Math.round(h * 0.42)} Q18 ${Math.round(h * 0.25)} 8 ${Math.round(h * 0.45)}" stroke="#2e8b57" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M46 ${Math.round(h * 0.42)} Q50 ${Math.round(h * 0.14)} 78 ${Math.round(h * 0.24)}" stroke="#2e8b57" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M46 ${Math.round(h * 0.42)} Q76 ${Math.round(h * 0.42)} 96 ${Math.round(h * 0.58)}" stroke="#388e3c" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M0 ${h - 14} Q${Math.round(w * 0.5)} ${h - 32} ${w} ${h - 10} L${w} ${h} L0 ${h} Z" fill="#66bb6a"/>
      <!-- Wooden window muntins -->
      <line x1="${Math.round(w / 2)}" y1="0" x2="${Math.round(w / 2)}" y2="${h}" stroke="#5d3a1a" stroke-width="5"/>
      <line x1="0" y1="${Math.round(h / 2)}" x2="${w}" y2="${Math.round(h / 2)}" stroke="#5d3a1a" stroke-width="5"/>
      <!-- Wooden sill -->
      <rect x="-8" y="${h - 2}" width="${w + 16}" height="12" rx="5" fill="#795548" stroke="#4e342e" stroke-width="2.5"/>
    </g>
  `;
}

export const LEVEL4_SVG_TEXTURES: Readonly<Record<Level4TextureKey, string>> = {
  // Room 1: Playful Cartoon Kerala Kitchen
  l4_room_kitchen: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <rect width="1280" height="720" fill="#fff6e0"/>
    <!-- Subtle warm wall wainscoting -->
    <rect x="0" y="76" width="1280" height="364" fill="#fff5db"/>
    <rect x="0" y="340" width="1280" height="100" fill="#f7e3bc"/>
    <!-- Red oxide Kerala kitchen floor -->
    <rect x="0" y="440" width="1280" height="280" fill="#c96b4b"/>
    <line x1="0" y1="440" x2="1280" y2="440" stroke="#7d3b24" stroke-width="5"/>
    <g stroke="#b2583a" stroke-width="2" opacity="0.6">
      <line x1="0" y1="500" x2="1280" y2="500"/>
      <line x1="0" y1="565" x2="1280" y2="565"/>
      <line x1="180" y1="440" x2="120" y2="720"/>
      <line x1="420" y1="440" x2="380" y2="720"/>
      <line x1="640" y1="440" x2="640" y2="720"/>
      <line x1="860" y1="440" x2="900" y2="720"/>
      <line x1="1100" y1="440" x2="1160" y2="720"/>
    </g>
    ${keralaRoofHeader()}
    <!-- Window with coconut palms -->
    ${keralaPalmWindow(150, 118, 220, 148)}
    <!-- Wooden spice shelf & jars -->
    <rect x="460" y="148" width="290" height="14" rx="5" fill="#795548" stroke="#4e342e" stroke-width="3"/>
    <rect x="488" y="108" width="38" height="40" rx="8" fill="#ffb74d" stroke="#4e342e" stroke-width="3"/>
    <rect x="542" y="114" width="34" height="34" rx="8" fill="#81c784" stroke="#4e342e" stroke-width="3"/>
    <rect x="592" y="104" width="40" height="44" rx="8" fill="#e57373" stroke="#4e342e" stroke-width="3"/>
    <rect x="652" y="116" width="38" height="32" rx="8" fill="#ffd54f" stroke="#4e342e" stroke-width="3"/>
    <!-- Kitchen counter with ceramic backsplash & brass uruli -->
    <rect x="430" y="254" width="760" height="186" rx="12" fill="#e8d4b0" stroke="#6d4c41" stroke-width="4"/>
    <rect x="422" y="244" width="776" height="24" rx="8" fill="#5d4037" stroke="#3e2723" stroke-width="3"/>
    <!-- Cabinet doors -->
    <rect x="454" y="286" width="160" height="130" rx="8" fill="#d7b889" stroke="#6d4c41" stroke-width="3"/>
    <circle cx="596" cy="350" r="6" fill="#5d4037"/>
    <rect x="634" y="286" width="160" height="130" rx="8" fill="#d7b889" stroke="#6d4c41" stroke-width="3"/>
    <circle cx="652" cy="350" r="6" fill="#5d4037"/>
    <rect x="814" y="286" width="160" height="130" rx="8" fill="#d7b889" stroke="#6d4c41" stroke-width="3"/>
    <circle cx="956" cy="350" r="6" fill="#5d4037"/>
    <rect x="994" y="286" width="172" height="130" rx="8" fill="#d7b889" stroke="#6d4c41" stroke-width="3"/>
    <circle cx="1012" cy="350" r="6" fill="#5d4037"/>
    <!-- Clay chatti & brass pot on counter -->
    <ellipse cx="965" cy="232" rx="44" ry="20" fill="#c65d2e" stroke="#4e2310" stroke-width="3.5"/>
    <ellipse cx="965" cy="218" rx="34" ry="8" fill="#8d3d19" stroke="#4e2310" stroke-width="3"/>
    <path d="M1060 242 Q1054 202 1086 202 Q1118 202 1112 242 Z" fill="#f9a825" stroke="#5d3a1a" stroke-width="3.5"/>
    <rect x="1072" y="192" width="28" height="12" rx="4" fill="#fbc02d" stroke="#5d3a1a" stroke-width="3"/>
    <!-- Woven floor mat -->
    <ellipse cx="640" cy="518" rx="220" ry="34" fill="#f5deb3" stroke="#9e7b47" stroke-width="4"/>
    <ellipse cx="640" cy="518" rx="180" ry="22" fill="none" stroke="#2e8b57" stroke-width="3" stroke-dasharray="12 8"/>
  </svg>`,

  // Room 2: Playful Cartoon Kerala Bedroom
  l4_room_bedroom: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <rect width="1280" height="720" fill="#eef6ff"/>
    <rect x="0" y="76" width="1280" height="364" fill="#edf6ff"/>
    <!-- Warm timber bedroom floor -->
    <rect x="0" y="440" width="1280" height="280" fill="#d8a268"/>
    <line x1="0" y1="440" x2="1280" y2="440" stroke="#7d4f24" stroke-width="5"/>
    <g stroke="#c0884f" stroke-width="2" opacity="0.65">
      <line x1="0" y1="495" x2="1280" y2="495"/>
      <line x1="0" y1="555" x2="1280" y2="555"/>
      <line x1="0" y1="620" x2="1280" y2="620"/>
    </g>
    ${keralaRoofHeader()}
    <!-- Ceiling fan -->
    <line x1="640" y1="76" x2="640" y2="124" stroke="#5d4037" stroke-width="6"/>
    <ellipse cx="565" cy="126" rx="68" ry="10" fill="#8d6e63" stroke="#4e342e" stroke-width="3"/>
    <ellipse cx="715" cy="126" rx="68" ry="10" fill="#8d6e63" stroke="#4e342e" stroke-width="3"/>
    <circle cx="640" cy="126" r="14" fill="#ffd54f" stroke="#4e342e" stroke-width="3"/>
    <!-- Window with palms -->
    ${keralaPalmWindow(920, 120, 220, 148)}
    <!-- Wooden Kerala bed with colourful quilt -->
    <rect x="140" y="250" width="380" height="190" rx="14" fill="#8d5524" stroke="#4e2c11" stroke-width="4"/>
    <rect x="140" y="220" width="28" height="220" rx="8" fill="#6d3e17" stroke="#4e2c11" stroke-width="3.5"/>
    <rect x="492" y="264" width="28" height="176" rx="8" fill="#6d3e17" stroke="#4e2c11" stroke-width="3.5"/>
    <rect x="168" y="286" width="324" height="114" rx="12" fill="#4fc3f7" stroke="#1565c0" stroke-width="3.5"/>
    <!-- Pillow -->
    <rect x="178" y="262" width="104" height="44" rx="14" fill="#ffffff" stroke="#90caf9" stroke-width="3"/>
    <!-- Study desk & lamp -->
    <rect x="640" y="286" width="230" height="22" rx="6" fill="#795548" stroke="#4e342e" stroke-width="3"/>
    <rect x="656" y="308" width="18" height="132" fill="#6d4c41" stroke="#4e342e" stroke-width="3"/>
    <rect x="836" y="308" width="18" height="132" fill="#6d4c41" stroke="#4e342e" stroke-width="3"/>
    <rect x="750" y="318" width="84" height="72" rx="6" fill="#a1887f" stroke="#4e342e" stroke-width="3"/>
    <!-- Desk lamp -->
    <path d="M810 286 L810 242 L786 226" stroke="#37474f" stroke-width="5" fill="none" stroke-linecap="round"/>
    <polygon points="772,228 806,216 802,244" fill="#ffd54f" stroke="#5d3a1a" stroke-width="3"/>
    <!-- Bookshelf -->
    <rect x="550" y="138" width="160" height="86" rx="8" fill="#a1887f" stroke="#4e342e" stroke-width="3.5"/>
    <rect x="564" y="156" width="22" height="58" rx="3" fill="#66bb6a" stroke="#2e5c31" stroke-width="2"/>
    <rect x="590" y="164" width="22" height="50" rx="3" fill="#ffca28" stroke="#7c5600" stroke-width="2"/>
    <rect x="616" y="152" width="24" height="62" rx="3" fill="#ef5350" stroke="#7f1d1d" stroke-width="2"/>
    <rect x="644" y="162" width="20" height="52" rx="3" fill="#42a5f5" stroke="#1565c0" stroke-width="2"/>
    <!-- Woven round rug -->
    <ellipse cx="640" cy="522" rx="230" ry="34" fill="#e1f5fe" stroke="#0288d1" stroke-width="4"/>
  </svg>`,

  // Room 3: Playful Cartoon Kerala Bathroom
  l4_room_bathroom: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <rect width="1280" height="720" fill="#e6faf8"/>
    <!-- Ceramic wall tiles -->
    <rect x="0" y="76" width="1280" height="364" fill="#d8f5f2"/>
    <g stroke="#a8e1db" stroke-width="2" opacity="0.75">
      <line x1="0" y1="148" x2="1280" y2="148"/>
      <line x1="0" y1="220" x2="1280" y2="220"/>
      <line x1="0" y1="292" x2="1280" y2="292"/>
      <line x1="0" y1="364" x2="1280" y2="364"/>
      <line x1="160" y1="76" x2="160" y2="440"/>
      <line x1="320" y1="76" x2="320" y2="440"/>
      <line x1="480" y1="76" x2="480" y2="440"/>
      <line x1="640" y1="76" x2="640" y2="440"/>
      <line x1="800" y1="76" x2="800" y2="440"/>
      <line x1="960" y1="76" x2="960" y2="440"/>
      <line x1="1120" y1="76" x2="1120" y2="440"/>
    </g>
    <!-- Non-slip tiled bathroom floor -->
    <rect x="0" y="440" width="1280" height="280" fill="#80cbc4"/>
    <line x1="0" y1="440" x2="1280" y2="440" stroke="#00695c" stroke-width="5"/>
    ${keralaRoofHeader()}
    <!-- High ventilation window -->
    ${keralaPalmWindow(930, 108, 210, 120)}
    <!-- Ceramic Mirror & Washbasin -->
    <rect x="260" y="114" width="170" height="148" rx="22" fill="#e1f5fe" stroke="#00796b" stroke-width="6"/>
    <path d="M292 142 L338 188 M312 132 L348 168" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.8"/>
    <!-- Washbasin & pedestal -->
    <path d="M250 288 Q345 344 440 288 Z" fill="#ffffff" stroke="#00796b" stroke-width="4"/>
    <rect x="242" y="276" width="206" height="18" rx="8" fill="#ffffff" stroke="#00796b" stroke-width="3.5"/>
    <rect x="318" y="318" width="54" height="122" rx="10" fill="#ffffff" stroke="#00796b" stroke-width="4"/>
    <!-- Faucet -->
    <path d="M345 276 L345 256 Q345 244 362 248" stroke="#546e7a" stroke-width="7" fill="none" stroke-linecap="round"/>
    <!-- Towel rail -->
    <line x1="560" y1="210" x2="730" y2="210" stroke="#546e7a" stroke-width="7" stroke-linecap="round"/>
    <rect x="590" y="210" width="110" height="106" rx="10" fill="#ffab91" stroke="#bf360c" stroke-width="3.5"/>
    <line x1="590" y1="292" x2="700" y2="292" stroke="#ffffff" stroke-width="4"/>
    <!-- Bucket & mug -->
    <path d="M980 344 L1068 344 L1056 438 L992 438 Z" fill="#29b6f6" stroke="#01579b" stroke-width="4"/>
    <ellipse cx="1024" cy="344" rx="44" ry="10" fill="#81d4fa" stroke="#01579b" stroke-width="3.5"/>
    <rect x="1084" y="388" width="42" height="48" rx="8" fill="#ffd54f" stroke="#8d6e63" stroke-width="3.5"/>
    <!-- Bath mat -->
    <rect x="460" y="492" width="360" height="58" rx="22" fill="#b2dfdb" stroke="#00796b" stroke-width="4"/>
  </svg>`,

  // Playful room dust/clutter overlay that fades away as each item is sorted
  l4_room_clutter: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <!-- Subtle dust smudges on floor -->
    <ellipse cx="420" cy="510" rx="82" ry="20" fill="#795548" opacity="0.22"/>
    <ellipse cx="640" cy="534" rx="104" ry="24" fill="#6d4c41" opacity="0.24"/>
    <ellipse cx="860" cy="506" rx="84" ry="20" fill="#795548" opacity="0.22"/>
    <!-- Corner cobweb wisps -->
    <path d="M0 76 L94 76 L0 162 Z" fill="#ffffff" opacity="0.32"/>
    <path d="M0 100 Q44 96 64 76 M0 132 Q58 118 82 76" stroke="#b0bec5" stroke-width="2" fill="none" opacity="0.55"/>
    <path d="M1280 76 L1186 76 L1280 162 Z" fill="#ffffff" opacity="0.32"/>
    <path d="M1280 100 Q1236 96 1216 76 M1280 132 Q1222 118 1198 76" stroke="#b0bec5" stroke-width="2" fill="none" opacity="0.55"/>
    <!-- Floating dust puffs -->
    <circle cx="320" cy="462" r="14" fill="#bcaaa4" opacity="0.35"/>
    <circle cx="338" cy="456" r="10" fill="#bcaaa4" opacity="0.3"/>
    <circle cx="940" cy="468" r="16" fill="#bcaaa4" opacity="0.35"/>
    <circle cx="960" cy="462" r="11" fill="#bcaaa4" opacity="0.3"/>
  </svg>`,

  // Crisp four-point clean sparkle cluster
  l4_clean_sparkle: `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <path d="M60 12 Q64 48 100 52 Q64 56 60 92 Q56 56 20 52 Q56 48 60 12 Z" fill="#fff176" stroke="#f9a825" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M24 18 Q26 30 38 32 Q26 34 24 46 Q22 34 10 32 Q22 30 24 18 Z" fill="#b9f6ca" stroke="#2e8b57" stroke-width="2.5"/>
    <path d="M96 72 Q98 84 110 86 Q98 88 96 100 Q94 88 82 86 Q94 84 96 72 Z" fill="#80d8ff" stroke="#0288d1" stroke-width="2.5"/>
  </svg>`,

  // Super Hero Crest badge illustration
  l4_superhero_crest: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140">
    <path d="M70 10 L122 30 L114 86 Q106 116 70 130 Q34 116 26 86 L18 30 Z" fill="#ffd54f" stroke="#6d2312" stroke-width="5" stroke-linejoin="round"/>
    <path d="M70 22 L110 38 L104 82 Q98 106 70 118 Q42 106 36 82 L30 38 Z" fill="#2e8b57" stroke="#103522" stroke-width="3"/>
    <polygon points="70,38 78,58 100,60 83,74 88,96 70,84 52,96 57,74 40,60 62,58" fill="#fff176" stroke="#6d2312" stroke-width="3" stroke-linejoin="round"/>
  </svg>`,

  // Item 1: Vegetable Peels & Tea Leaves
  l4_item_veg_peels: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#e8f5e9" stroke="#2e8b57" stroke-width="4"/>
    <path d="M28 68 Q48 36 78 44 Q64 74 36 78 Z" fill="#ff7043" stroke="#5d2c18" stroke-width="3.5"/>
    <path d="M74 42 Q84 28 92 36 Q84 48 76 48 Z" fill="#43a047" stroke="#1b5e20" stroke-width="3"/>
    <path d="M30 46 Q44 30 62 42 Q50 56 32 58 Z" fill="#81c784" stroke="#1b5e20" stroke-width="3"/>
    <circle cx="52" cy="76" r="8" fill="#6d4c41" stroke="#3e2723" stroke-width="2.5"/>
    <circle cx="68" cy="74" r="7" fill="#5d4037" stroke="#3e2723" stroke-width="2.5"/>
  </svg>`,

  // Item 2: Rinsed & Dried Milk Packet
  l4_item_milk_packet: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#e3f2fd" stroke="#1e88e5" stroke-width="4"/>
    <rect x="28" y="24" width="56" height="64" rx="10" fill="#ffffff" stroke="#1565c0" stroke-width="4"/>
    <rect x="28" y="42" width="56" height="26" fill="#42a5f5"/>
    <text x="56" y="60" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="900" fill="#ffffff">MILK</text>
    <path d="M36 32 L76 32 M36 78 L76 78" stroke="#90caf9" stroke-width="3" stroke-linecap="round"/>
    <!-- Clean sparkle -->
    <path d="M84 24 L87 31 L94 34 L87 37 L84 44 L81 37 L74 34 L81 31 Z" fill="#ffd54f" stroke="#f57f17" stroke-width="2"/>
  </svg>`,

  // Item 3: Broken Glass Cup (Safe Adult Handling)
  l4_item_broken_glass: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#fff3e0" stroke="#d84315" stroke-width="4"/>
    <path d="M32 34 L48 34 L54 50 L64 42 L78 34 L72 82 L38 82 Z" fill="#b3e5fc" stroke="#0277bd" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M48 34 L54 50 L46 66" fill="none" stroke="#01579b" stroke-width="3"/>
    <polygon points="78,56 94,76 72,78" fill="#81d4fa" stroke="#0277bd" stroke-width="2.5"/>
    <!-- Adult help shield badge -->
    <polygon points="84,16 98,40 70,40" fill="#ffca28" stroke="#bf360c" stroke-width="3" stroke-linejoin="round"/>
    <text x="84" y="36" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="900" fill="#bf360c">!</text>
  </svg>`,

  // Item 4: Broken Phone Charger (E-Waste)
  l4_item_phone_charger: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#fff8e1" stroke="#ef6c00" stroke-width="4"/>
    <rect x="34" y="28" width="44" height="32" rx="8" fill="#eceff1" stroke="#37474f" stroke-width="3.5"/>
    <rect x="44" y="18" width="6" height="12" rx="2" fill="#78909c" stroke="#37474f" stroke-width="2"/>
    <rect x="62" y="18" width="6" height="12" rx="2" fill="#78909c" stroke="#37474f" stroke-width="2"/>
    <path d="M56 60 Q56 80 38 78 Q28 76 34 66 M56 60 Q68 82 82 74" fill="none" stroke="#37474f" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M74 68 L84 62 L78 74 L86 78" fill="none" stroke="#ef6c00" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  // Item 5: Leaking Battery (Safe Adult Handling)
  l4_item_leaking_battery: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#fbe9e7" stroke="#d84315" stroke-width="4"/>
    <rect x="38" y="30" width="36" height="54" rx="6" fill="#455a64" stroke="#263238" stroke-width="3.5"/>
    <rect x="48" y="22" width="16" height="10" rx="3" fill="#cfd8dc" stroke="#263238" stroke-width="3"/>
    <rect x="38" y="30" width="36" height="20" rx="4" fill="#ffb300" stroke="#263238" stroke-width="3"/>
    <!-- Corroded drop indicator -->
    <circle cx="42" cy="76" r="7" fill="#aed581" stroke="#558b2f" stroke-width="2"/>
    <circle cx="72" cy="68" r="6" fill="#aed581" stroke="#558b2f" stroke-width="2"/>
    <polygon points="84,18 98,42 70,42" fill="#ffca28" stroke="#bf360c" stroke-width="3" stroke-linejoin="round"/>
    <text x="84" y="38" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="900" fill="#bf360c">!</text>
  </svg>`,

  // Item 6: Old Scrap Notebooks & Cardboard
  l4_item_scrap_notebooks: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#e3f2fd" stroke="#1e88e5" stroke-width="4"/>
    <rect x="26" y="42" width="58" height="42" rx="6" fill="#90caf9" stroke="#1565c0" stroke-width="3.5"/>
    <rect x="32" y="30" width="54" height="40" rx="6" fill="#ffffff" stroke="#1565c0" stroke-width="3.5"/>
    <line x1="42" y1="42" x2="76" y2="42" stroke="#64b5f6" stroke-width="3"/>
    <line x1="42" y1="52" x2="72" y2="52" stroke="#64b5f6" stroke-width="3"/>
    <line x1="42" y1="62" x2="66" y2="62" stroke="#64b5f6" stroke-width="3"/>
  </svg>`,

  // Item 7: Wrapped & Sealed Sanitary Disposal Pouch
  l4_item_sanitary_pouch: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#f3e5f5" stroke="#8e24aa" stroke-width="4"/>
    <!-- Neatly wrapped sealed paper/pouch packet -->
    <rect x="26" y="34" width="60" height="46" rx="10" fill="#ede7f6" stroke="#6a1b9a" stroke-width="3.5"/>
    <path d="M26 44 L56 60 L86 44" fill="none" stroke="#6a1b9a" stroke-width="3.5" stroke-linejoin="round"/>
    <!-- Seal tape -->
    <rect x="44" y="52" width="24" height="14" rx="5" fill="#ab47bc" stroke="#4a148c" stroke-width="2.5"/>
    <text x="56" y="62" text-anchor="middle" font-family="sans-serif" font-size="9" font-weight="900" fill="#ffffff">SEAL</text>
  </svg>`,

  // Item 8: Expired Medicine Strip (Safe Adult Handling)
  l4_item_medicine_strip: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#fbe9e7" stroke="#d84315" stroke-width="4"/>
    <rect x="28" y="34" width="54" height="46" rx="8" fill="#cfd8dc" stroke="#455a64" stroke-width="3.5"/>
    <ellipse cx="44" cy="48" rx="8" ry="6" fill="#ef5350" stroke="#7f1d1d" stroke-width="2"/>
    <ellipse cx="66" cy="48" rx="8" ry="6" fill="#ef5350" stroke="#7f1d1d" stroke-width="2"/>
    <ellipse cx="44" cy="66" rx="8" ry="6" fill="#ffffff" stroke="#546e7a" stroke-width="2"/>
    <ellipse cx="66" cy="66" rx="8" ry="6" fill="#ef5350" stroke="#7f1d1d" stroke-width="2"/>
    <polygon points="84,18 98,42 70,42" fill="#ffca28" stroke="#bf360c" stroke-width="3" stroke-linejoin="round"/>
    <text x="84" y="38" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="900" fill="#bf360c">!</text>
  </svg>`,

  // Item 9: Rinsed Empty Shampoo Bottle
  l4_item_shampoo_bottle: `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112">
    <circle cx="56" cy="56" r="46" fill="#e0f7fa" stroke="#1e88e5" stroke-width="4"/>
    <rect x="46" y="20" width="20" height="14" rx="4" fill="#0277bd" stroke="#01579b" stroke-width="3"/>
    <rect x="36" y="34" width="40" height="54" rx="12" fill="#26c6da" stroke="#006064" stroke-width="3.5"/>
    <rect x="42" y="48" width="28" height="24" rx="6" fill="#ffffff" opacity="0.9"/>
    <path d="M84 26 L87 33 L94 36 L87 39 L84 46 L81 39 L74 36 L81 33 Z" fill="#ffd54f" stroke="#f57f17" stroke-width="2"/>
  </svg>`,
};

export const LEVEL4_TEXTURE_KEYS = Object.keys(LEVEL4_SVG_TEXTURES) as Level4TextureKey[];

export function toLevel4SvgDataUri(key: Level4TextureKey): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(LEVEL4_SVG_TEXTURES[key])}`;
}
