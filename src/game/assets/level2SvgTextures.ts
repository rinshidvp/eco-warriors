export type Level2TextureKey =
  | 'l2_unni_run_0'
  | 'l2_unni_run_1'
  | 'l2_unni_run_2'
  | 'l2_unni_run_3'
  | 'l2_unni_run_4'
  | 'l2_unni_run_5'
  | 'l2_rival_scooter_0'
  | 'l2_rival_scooter_1'
  | 'l2_rival_scooter_2'
  | 'l2_rival_scooter_3'
  | 'l2_bg_hills'
  | 'l2_bg_roadside'
  | 'l2_road_tile'
  | 'l2_stop_home'
  | 'l2_stop_bus'
  | 'l2_stop_school'
  | 'l2_stop_swap_shop'
  | 'l2_finish_arch';

function buildUnniRunFrame(
  frontLegAngle: number,
  backLegAngle: number,
  frontArmAngle: number,
  backArmAngle: number,
  bobY: number,
  bagOffsetY: number,
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="220" viewBox="0 0 160 220">
    <g transform="translate(0 ${bobY})">
      <ellipse cx="82" cy="206" rx="34" ry="8" fill="#1b3a24" opacity="0.25"/>
      <!-- Back Arm -->
      <g transform="translate(76 100) rotate(${backArmAngle})">
        <rect x="-8" y="0" width="16" height="44" rx="8" fill="#f5c99b" stroke="#4a220e" stroke-width="4"/>
      </g>
      <!-- Back Leg -->
      <g transform="translate(78 144) rotate(${backLegAngle})">
        <rect x="-9" y="0" width="18" height="46" rx="8" fill="#1e4d8c" stroke="#4a220e" stroke-width="4"/>
        <ellipse cx="4" cy="48" rx="14" ry="8" fill="#f4511e" stroke="#4a220e" stroke-width="4"/>
      </g>
      <!-- Schoolbag -->
      <g transform="translate(0 ${bagOffsetY})">
        <rect x="34" y="88" width="32" height="48" rx="10" fill="#ffb300" stroke="#4a220e" stroke-width="4"/>
        <rect x="38" y="96" width="20" height="14" rx="4" fill="#ffe082" stroke="#4a220e" stroke-width="3"/>
      </g>
      <!-- Torso (Eco Warrior green jersey) -->
      <g transform="translate(82 114) rotate(8)">
        <rect x="-24" y="-26" width="48" height="60" rx="16" fill="#2e8b57" stroke="#4a220e" stroke-width="4"/>
        <path d="M-2 -10 C10 -10 14 4 -2 14 C-14 4 -10 -10 -2 -10 Z" fill="#c8e6c9"/>
      </g>
      <!-- Front Leg -->
      <g transform="translate(84 144) rotate(${frontLegAngle})">
        <rect x="-9" y="0" width="18" height="46" rx="8" fill="#2962b0" stroke="#4a220e" stroke-width="4"/>
        <ellipse cx="6" cy="48" rx="15" ry="8" fill="#ff7043" stroke="#4a220e" stroke-width="4"/>
      </g>
      <!-- Head -->
      <g transform="translate(92 58) rotate(5)">
        <circle cx="0" cy="0" r="30" fill="#f5c99b" stroke="#4a220e" stroke-width="4"/>
        <path d="M-30 -6 C-28 -32 22 -36 30 -8 C16 -18 -8 -18 -30 -6 Z" fill="#261710"/>
        <circle cx="11" cy="-3" r="4" fill="#261710"/>
        <path d="M4 11 Q13 18 22 10" fill="none" stroke="#4a220e" stroke-width="3.5" stroke-linecap="round"/>
      </g>
      <!-- Front Arm -->
      <g transform="translate(84 102) rotate(${frontArmAngle})">
        <rect x="-8" y="0" width="16" height="44" rx="8" fill="#f5c99b" stroke="#4a220e" stroke-width="4"/>
      </g>
    </g>
  </svg>`;
}

function buildScooterFrame(spokeAngle: number, bounceY: number, riderBobY: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="190" viewBox="0 0 220 190">
    <ellipse cx="112" cy="178" rx="74" ry="9" fill="#1b2631" opacity="0.28"/>
    <g transform="translate(0 ${bounceY})">
      <!-- Exhaust pipe -->
      <rect x="18" y="132" width="30" height="12" rx="5" fill="#546e7a" stroke="#263238" stroke-width="3.5"/>
      <!-- Cheeky Litter-Bug Rider -->
      <g transform="translate(0 ${riderBobY})">
        <rect x="74" y="64" width="44" height="54" rx="14" fill="#6a1b9a" stroke="#261710" stroke-width="4"/>
        <circle cx="100" cy="44" r="24" fill="#8e24aa" stroke="#261710" stroke-width="4"/>
        <path d="M84 36 L118 32 L114 48 L84 48 Z" fill="#ffd54f" stroke="#261710" stroke-width="3"/>
        <circle cx="107" cy="40" r="3.5" fill="#261710"/>
        <line x1="110" y1="82" x2="148" y2="86" stroke="#261710" stroke-width="8" stroke-linecap="round"/>
      </g>
      <!-- Scooter Body -->
      <path d="M44 128 C46 104 82 96 122 108 L156 108 L174 138 L44 138 Z" fill="#e53935" stroke="#261710" stroke-width="4"/>
      <rect x="66" y="96" width="46" height="14" rx="6" fill="#37474f" stroke="#261710" stroke-width="3.5"/>
      <!-- Handlebar stem & headlight -->
      <path d="M148 112 L158 68 L142 64" fill="none" stroke="#cfd8dc" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="170" cy="96" r="10" fill="#fff59d" stroke="#261710" stroke-width="3.5"/>
      <!-- Rear Wheel -->
      <g transform="translate(64 148) rotate(${spokeAngle})">
        <circle cx="0" cy="0" r="24" fill="#263238" stroke="#111" stroke-width="4"/>
        <circle cx="0" cy="0" r="12" fill="#eceff1"/>
        <line x1="-12" y1="0" x2="12" y2="0" stroke="#546e7a" stroke-width="3"/>
        <line x1="0" y1="-12" x2="0" y2="12" stroke="#546e7a" stroke-width="3"/>
      </g>
      <!-- Front Wheel -->
      <g transform="translate(166 148) rotate(${spokeAngle})">
        <circle cx="0" cy="0" r="24" fill="#263238" stroke="#111" stroke-width="4"/>
        <circle cx="0" cy="0" r="12" fill="#eceff1"/>
        <line x1="-12" y1="0" x2="12" y2="0" stroke="#546e7a" stroke-width="3"/>
        <line x1="0" y1="-12" x2="0" y2="12" stroke="#546e7a" stroke-width="3"/>
      </g>
    </g>
  </svg>`;
}

export const LEVEL2_SVG_TEXTURES: Readonly<Record<Level2TextureKey, string>> = {
  // 6-frame Unni Kuttan run cycle
  l2_unni_run_0: buildUnniRunFrame(34, -32, -30, 34, 0, -2),
  l2_unni_run_1: buildUnniRunFrame(18, -14, -14, 18, -5, -4),
  l2_unni_run_2: buildUnniRunFrame(-6, 8, 10, -8, -8, -3),
  l2_unni_run_3: buildUnniRunFrame(-32, 34, 34, -30, 0, -1),
  l2_unni_run_4: buildUnniRunFrame(-14, 18, 16, -16, -5, -4),
  l2_unni_run_5: buildUnniRunFrame(10, -8, -10, 12, -7, -2),

  // 4-frame Litter-Bug Scooter cycle
  l2_rival_scooter_0: buildScooterFrame(0, 0, 0),
  l2_rival_scooter_1: buildScooterFrame(45, -3, -2),
  l2_rival_scooter_2: buildScooterFrame(90, 1, 1),
  l2_rival_scooter_3: buildScooterFrame(135, -2, -1),

  // Parallax: Western Ghats misty green hills
  l2_bg_hills: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="280" viewBox="0 0 1280 280">
    <path d="M0 280 L0 160 Q140 70 300 140 Q480 40 680 135 Q860 55 1040 130 Q1170 85 1280 160 L1280 280 Z" fill="#5aa469"/>
    <path d="M0 280 L0 195 Q210 115 410 185 Q620 100 840 180 Q1060 115 1280 195 L1280 280 Z" fill="#3f8f54"/>
  </svg>`,

  // Parallax: Kerala roadside coconut palms, terracotta houses & yellow-white milestone
  l2_bg_roadside: `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="260" viewBox="0 0 1280 260">
    <!-- Ground grass strip -->
    <rect x="0" y="210" width="1280" height="50" fill="#43a047"/>
    <!-- Coconut Palm 1 -->
    <path d="M130 220 Q142 140 162 72" fill="none" stroke="#795548" stroke-width="14" stroke-linecap="round"/>
    <path d="M162 72 Q122 50 92 78 M162 72 Q144 36 112 36 M162 72 Q196 36 226 54 M162 72 Q204 66 228 96" fill="none" stroke="#2e7d32" stroke-width="12" stroke-linecap="round"/>
    <!-- Kerala House -->
    <rect x="330" y="138" width="128" height="82" rx="4" fill="#fff8e1" stroke="#5d4037" stroke-width="4"/>
    <polygon points="316,142 394,88 472,142" fill="#c64b2c" stroke="#5d4037" stroke-width="4"/>
    <rect x="378" y="168" width="32" height="52" fill="#6d4c41" stroke="#4e342e" stroke-width="3"/>
    <rect x="344" y="160" width="22" height="24" fill="#81d4fa" stroke="#5d4037" stroke-width="3"/>
    <rect x="422" y="160" width="22" height="24" fill="#81d4fa" stroke="#5d4037" stroke-width="3"/>
    <!-- Coconut Palm 2 -->
    <path d="M620 220 Q608 138 594 68" fill="none" stroke="#795548" stroke-width="14" stroke-linecap="round"/>
    <path d="M594 68 Q554 46 528 74 M594 68 Q576 32 544 34 M594 68 Q628 34 656 54 M594 68 Q638 64 662 94" fill="none" stroke="#1b5e20" stroke-width="12" stroke-linecap="round"/>
    <!-- Yellow-white Kerala Milestone -->
    <path d="M780 222 L780 182 Q796 168 812 182 L812 222 Z" fill="#ffffff" stroke="#455a64" stroke-width="3"/>
    <path d="M780 192 L780 182 Q796 168 812 182 L812 192 Z" fill="#fdd835"/>
    <!-- Small Kerala Tea Shop / House -->
    <rect x="930" y="148" width="114" height="72" rx="4" fill="#e8f5e9" stroke="#4e342e" stroke-width="4"/>
    <polygon points="918,150 987,104 1056,150" fill="#d84315" stroke="#4e342e" stroke-width="4"/>
    <rect x="970" y="172" width="34" height="48" fill="#8d6e63"/>
    <!-- Coconut Palm 3 -->
    <path d="M1160 220 Q1174 142 1190 74" fill="none" stroke="#795548" stroke-width="14" stroke-linecap="round"/>
    <path d="M1190 74 Q1152 52 1124 80 M1190 74 Q1174 36 1142 38 M1190 74 Q1226 36 1252 58 M1190 74 Q1230 68 1256 98" fill="none" stroke="#2e7d32" stroke-width="12" stroke-linecap="round"/>
  </svg>`,

  // Paved Kerala Road with green verge & dashed center divider
  l2_road_tile: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="280" viewBox="0 0 512 280">
    <rect x="0" y="0" width="512" height="24" fill="#4caf50"/>
    <rect x="0" y="24" width="512" height="10" fill="#d7ccc8"/>
    <rect x="0" y="34" width="512" height="206" fill="#455a64"/>
    <rect x="0" y="38" width="512" height="6" fill="#eceff1" opacity="0.85"/>
    <rect x="28" y="132" width="92" height="12" rx="6" fill="#ffd54f"/>
    <rect x="196" y="132" width="92" height="12" rx="6" fill="#ffd54f"/>
    <rect x="364" y="132" width="92" height="12" rx="6" fill="#ffd54f"/>
    <rect x="0" y="232" width="512" height="8" fill="#eceff1" opacity="0.85"/>
    <rect x="0" y="240" width="512" height="40" fill="#2e7d32"/>
  </svg>`,

  // Stop Landmarks
  l2_stop_home: `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="220" viewBox="0 0 240 220">
    <rect x="38" y="96" width="164" height="114" rx="8" fill="#fff8e1" stroke="#4a220e" stroke-width="5"/>
    <polygon points="22,102 120,30 218,102" fill="#d84315" stroke="#4a220e" stroke-width="5"/>
    <rect x="102" y="144" width="36" height="66" rx="4" fill="#6d4c41" stroke="#4a220e" stroke-width="4"/>
    <rect x="54" y="126" width="32" height="32" rx="4" fill="#81d4fa" stroke="#4a220e" stroke-width="4"/>
    <rect x="154" y="126" width="32" height="32" rx="4" fill="#81d4fa" stroke="#4a220e" stroke-width="4"/>
    <rect x="76" y="12" width="88" height="24" rx="10" fill="#2e8b57" stroke="#4a220e" stroke-width="3"/>
    <text x="120" y="29" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#ffffff">HOME</text>
  </svg>`,

  l2_stop_bus: `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="200" viewBox="0 0 260 200">
    <rect x="20" y="54" width="220" height="106" rx="18" fill="#fbc02d" stroke="#4a220e" stroke-width="5"/>
    <rect x="20" y="114" width="220" height="16" fill="#1565c0"/>
    <rect x="38" y="70" width="40" height="34" rx="6" fill="#e1f5fe" stroke="#4a220e" stroke-width="3"/>
    <rect x="90" y="70" width="40" height="34" rx="6" fill="#e1f5fe" stroke="#4a220e" stroke-width="3"/>
    <rect x="142" y="70" width="40" height="34" rx="6" fill="#e1f5fe" stroke="#4a220e" stroke-width="3"/>
    <rect x="194" y="70" width="34" height="44" rx="6" fill="#e1f5fe" stroke="#4a220e" stroke-width="3"/>
    <circle cx="72" cy="164" r="22" fill="#263238" stroke="#111" stroke-width="4"/>
    <circle cx="72" cy="164" r="9" fill="#cfd8dc"/>
    <circle cx="190" cy="164" r="22" fill="#263238" stroke="#111" stroke-width="4"/>
    <circle cx="190" cy="164" r="9" fill="#cfd8dc"/>
    <rect x="74" y="18" width="112" height="24" rx="10" fill="#1565c0" stroke="#4a220e" stroke-width="3"/>
    <text x="130" y="35" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#ffffff">SCHOOL BUS</text>
  </svg>`,

  l2_stop_school: `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="220" viewBox="0 0 260 220">
    <rect x="26" y="88" width="208" height="122" rx="8" fill="#ffe0b2" stroke="#4a220e" stroke-width="5"/>
    <polygon points="14,94 130,28 246,94" fill="#c62828" stroke="#4a220e" stroke-width="5"/>
    <rect x="108" y="142" width="44" height="68" rx="4" fill="#5d4037" stroke="#4a220e" stroke-width="4"/>
    <rect x="44" y="116" width="42" height="36" rx="4" fill="#b3e5fc" stroke="#4a220e" stroke-width="4"/>
    <rect x="174" y="116" width="42" height="36" rx="4" fill="#b3e5fc" stroke="#4a220e" stroke-width="4"/>
    <rect x="76" y="10" width="108" height="24" rx="10" fill="#ef6c00" stroke="#4a220e" stroke-width="3"/>
    <text x="130" y="27" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#ffffff">SCHOOL</text>
  </svg>`,

  l2_stop_swap_shop: `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="220" viewBox="0 0 260 220">
    <rect x="30" y="90" width="200" height="120" rx="10" fill="#e8f5e9" stroke="#1b5e20" stroke-width="5"/>
    <path d="M20 96 L38 56 L222 56 L240 96 Z" fill="#2e8b57" stroke="#1b5e20" stroke-width="5"/>
    <rect x="52" y="116" width="66" height="58" rx="6" fill="#ffffff" stroke="#2e8b57" stroke-width="4"/>
    <rect x="142" y="128" width="52" height="82" rx="6" fill="#66bb6a" stroke="#1b5e20" stroke-width="4"/>
    <rect x="64" y="16" width="132" height="28" rx="12" fill="#ffd54f" stroke="#4a220e" stroke-width="3.5"/>
    <text x="130" y="35" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#4a220e">SWAP SHOP</text>
  </svg>`,

  // Swap Shop Finish Arch
  l2_finish_arch: `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="320" viewBox="0 0 280 320">
    <rect x="26" y="56" width="24" height="256" rx="8" fill="#2e8b57" stroke="#1b3a24" stroke-width="4"/>
    <rect x="230" y="56" width="24" height="256" rx="8" fill="#2e8b57" stroke="#1b3a24" stroke-width="4"/>
    <rect x="14" y="20" width="252" height="58" rx="16" fill="#ffd54f" stroke="#4a220e" stroke-width="5"/>
    <rect x="24" y="64" width="232" height="12" fill="#263238" opacity="0.2"/>
    <text x="140" y="56" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="900" fill="#1b3a24">SWAP SHOP FINISH</text>
  </svg>`,
};

export const LEVEL2_TEXTURE_KEYS = Object.keys(LEVEL2_SVG_TEXTURES) as readonly Level2TextureKey[];

export function toLevel2SvgDataUri(key: Level2TextureKey): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(LEVEL2_SVG_TEXTURES[key])}`;
}
