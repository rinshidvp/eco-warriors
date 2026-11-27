export type TextureKey =
  | 'bin_biodegradable'
  | 'bin_plastic'
  | 'bin_ewaste_hazardous'
  | 'bin_glass_metal'
  | 'item_banana_peel'
  | 'item_veg_scraps'
  | 'item_dry_leaves'
  | 'item_pet_bottle'
  | 'item_chip_wrapper'
  | 'item_milk_packet'
  | 'item_aa_battery'
  | 'item_medicine_strip'
  | 'item_glass_jar'
  | 'item_tin_can'
  | 'unni_idle'
  | 'unni_happy'
  | 'unni_thinking'
  | 'unni_oops'
  | 'particle_star';

export const SVG_TEXTURES: Readonly<Record<TextureKey, string>> = {
  bin_biodegradable: `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="220" viewBox="0 0 180 220"><rect x="18" y="42" width="144" height="164" rx="18" fill="#2e8b57" stroke="#4a220e" stroke-width="6"/><rect x="10" y="20" width="160" height="30" rx="10" fill="#43a047" stroke="#4a220e" stroke-width="6"/><path d="M90 88 C118 88 128 118 90 150 C52 118 62 88 90 88 Z" fill="#fff8e1" stroke="#4a220e" stroke-width="4"/></svg>`,
  bin_plastic: `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="220" viewBox="0 0 180 220"><rect x="18" y="42" width="144" height="164" rx="18" fill="#1e88e5" stroke="#4a220e" stroke-width="6"/><rect x="10" y="20" width="160" height="30" rx="10" fill="#42a5f5" stroke="#4a220e" stroke-width="6"/><rect x="76" y="88" width="28" height="62" rx="8" fill="#ffffff" stroke="#4a220e" stroke-width="4"/></svg>`,
  bin_ewaste_hazardous: `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="220" viewBox="0 0 180 220"><rect x="18" y="42" width="144" height="164" rx="18" fill="#d93829" stroke="#4a220e" stroke-width="6"/><rect x="10" y="20" width="160" height="30" rx="10" fill="#ffb300" stroke="#4a220e" stroke-width="6"/><polygon points="90,82 126,148 54,148" fill="#ffd54f" stroke="#4a220e" stroke-width="4"/></svg>`,
  bin_glass_metal: `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="220" viewBox="0 0 180 220"><rect x="18" y="42" width="144" height="164" rx="18" fill="#e0a800" stroke="#4a220e" stroke-width="6"/><rect x="10" y="20" width="160" height="30" rx="10" fill="#26a69a" stroke="#4a220e" stroke-width="6"/><rect x="66" y="92" width="48" height="58" rx="10" fill="#e0f7fa" stroke="#4a220e" stroke-width="4"/></svg>`,
  item_banana_peel: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><path d="M70 28 C96 50 112 84 96 106 C76 92 64 92 44 106 C28 84 44 50 70 28 Z" fill="#fdd835" stroke="#4a220e" stroke-width="6"/></svg>`,
  item_veg_scraps: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><circle cx="54" cy="84" r="28" fill="#ef5350" stroke="#4a220e" stroke-width="5"/><polygon points="74,40 112,96 66,104" fill="#fb8c00" stroke="#4a220e" stroke-width="5"/></svg>`,
  item_dry_leaves: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><ellipse cx="56" cy="76" rx="30" ry="18" transform="rotate(-28 56 76)" fill="#a1622a" stroke="#4a220e" stroke-width="5"/><ellipse cx="86" cy="78" rx="28" ry="16" transform="rotate(24 86 78)" fill="#c87d32" stroke="#4a220e" stroke-width="5"/></svg>`,
  item_pet_bottle: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><rect x="58" y="16" width="24" height="14" rx="4" fill="#1565c0" stroke="#4a220e" stroke-width="4"/><rect x="46" y="34" width="48" height="88" rx="14" fill="#81d4fa" stroke="#4a220e" stroke-width="5"/></svg>`,
  item_chip_wrapper: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><rect x="34" y="24" width="72" height="92" rx="10" fill="#ff7043" stroke="#4a220e" stroke-width="5"/><circle cx="70" cy="70" r="20" fill="#ffca28" stroke="#4a220e" stroke-width="4"/></svg>`,
  item_milk_packet: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><rect x="28" y="22" width="84" height="96" rx="12" fill="#e3f2fd" stroke="#4a220e" stroke-width="6"/><rect x="28" y="22" width="84" height="18" rx="6" fill="#1e88e5" stroke="#4a220e" stroke-width="5"/><rect x="28" y="100" width="84" height="18" rx="6" fill="#1e88e5" stroke="#4a220e" stroke-width="5"/><path d="M70 50 C84 68 88 80 70 88 C52 80 56 68 70 50 Z" fill="#ffffff" stroke="#1e88e5" stroke-width="5"/></svg>`,
  item_aa_battery: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><rect x="58" y="16" width="24" height="10" rx="3" fill="#cfd8dc" stroke="#4a220e" stroke-width="4"/><rect x="44" y="26" width="52" height="94" rx="10" fill="#37474f" stroke="#4a220e" stroke-width="5"/><rect x="44" y="26" width="52" height="28" rx="6" fill="#d84315" stroke="#4a220e" stroke-width="5"/></svg>`,
  item_medicine_strip: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><rect x="28" y="26" width="84" height="88" rx="10" fill="#cfd8dc" stroke="#4a220e" stroke-width="5"/><circle cx="52" cy="52" r="11" fill="#ef5350" stroke="#4a220e" stroke-width="4"/><circle cx="88" cy="52" r="11" fill="#42a5f5" stroke="#4a220e" stroke-width="4"/><circle cx="52" cy="88" r="11" fill="#42a5f5" stroke="#4a220e" stroke-width="4"/><circle cx="88" cy="88" r="11" fill="#ef5350" stroke="#4a220e" stroke-width="4"/></svg>`,
  item_glass_jar: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><rect x="46" y="18" width="48" height="16" rx="5" fill="#fbc02d" stroke="#4a220e" stroke-width="5"/><rect x="38" y="34" width="64" height="86" rx="16" fill="#b2ebf2" stroke="#4a220e" stroke-width="5"/></svg>`,
  item_tin_can: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><rect x="38" y="24" width="64" height="92" rx="10" fill="#b0bec5" stroke="#4a220e" stroke-width="5"/><rect x="38" y="48" width="64" height="44" fill="#26a69a" stroke="#4a220e" stroke-width="4"/></svg>`,
  unni_idle: `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="320" viewBox="0 0 160 320"><rect x="42" y="130" width="76" height="110" rx="22" fill="#2e8b57" stroke="#4a220e" stroke-width="6"/><circle cx="80" cy="76" r="44" fill="#f5c99b" stroke="#4a220e" stroke-width="6"/><path d="M64 88 Q80 100 96 88" fill="none" stroke="#4a220e" stroke-width="5" stroke-linecap="round"/></svg>`,
  unni_happy: `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="320" viewBox="0 0 160 320"><rect x="42" y="130" width="76" height="110" rx="22" fill="#2e8b57" stroke="#4a220e" stroke-width="6"/><circle cx="80" cy="76" r="44" fill="#f5c99b" stroke="#4a220e" stroke-width="6"/><path d="M60 84 Q80 108 100 84 Z" fill="#ffffff" stroke="#4a220e" stroke-width="5"/></svg>`,
  unni_thinking: `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="320" viewBox="0 0 160 320"><rect x="42" y="130" width="76" height="110" rx="22" fill="#2e8b57" stroke="#4a220e" stroke-width="6"/><circle cx="80" cy="76" r="44" fill="#f5c99b" stroke="#4a220e" stroke-width="6"/><line x1="66" y1="92" x2="94" y2="90" stroke="#4a220e" stroke-width="5" stroke-linecap="round"/></svg>`,
  unni_oops: `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="320" viewBox="0 0 160 320"><rect x="42" y="130" width="76" height="110" rx="22" fill="#2e8b57" stroke="#4a220e" stroke-width="6"/><circle cx="80" cy="76" r="44" fill="#f5c99b" stroke="#4a220e" stroke-width="6"/><circle cx="80" cy="92" r="9" fill="#4a220e"/></svg>`,
  particle_star: `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><polygon points="18,2 22.8,12.2 34,13.6 25.8,21.2 28,32.4 18,26.8 8,32.4 10.2,21.2 2,13.6 13.2,12.2" fill="#ffd54f" stroke="#f57f17" stroke-width="2"/></svg>`,
};

export function toSvgDataUri(key: TextureKey): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(SVG_TEXTURES[key])}`;
}
