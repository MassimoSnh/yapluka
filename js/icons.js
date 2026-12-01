// Petites illustrations utilisées quand un plat n'a pas encore de photo
const S = (inner) => `<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#1C2620" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

export const ICONS = {
  plats: S(`<path d="M14 50h72c0 18-16 30-36 30S14 68 14 50z" fill="#fff"/><path d="M38 40c-3-6 3-9 0-16M50 40c-3-6 3-9 0-16M62 40c-3-6 3-9 0-16"/><path d="M8 50h84"/>`),
  salades: S(`<path d="M12 46h76c-2 20-18 34-38 34S14 66 12 46z" fill="#fff"/><circle cx="34" cy="40" r="9" fill="#7DB37F"/><circle cx="52" cy="36" r="10" fill="#E8553D"/><circle cx="68" cy="41" r="8" fill="#F2B544"/>`),
  snacking: S(`<path d="M14 58c0-12 16-22 36-22s36 10 36 22z" fill="#F2B544"/><path d="M12 60h76" stroke="#7DB37F" stroke-width="7"/><path d="M14 66h72c0 6-4 10-10 10H24c-6 0-10-4-10-10z" fill="#EBD5BC"/>`),
  boulangerie: S(`<path d="M18 62c-6-14 10-34 32-34s38 20 32 34c-10 8-54 8-64 0z" fill="#EBC28F"/><path d="M36 36l6 26M50 30v32M64 36l-6 26"/>`),
  desserts: S(`<path d="M22 50l28-26 28 26z" fill="#F6C9C0"/><path d="M22 50h56v26H22z" fill="#fff"/><path d="M22 62h56"/><circle cx="50" cy="20" r="5" fill="#E8553D"/>`),
  boissons: S(`<path d="M30 26h40l-5 54H35z" fill="#fff"/><path d="M32 44h36" /><path d="M58 26l8-14" /><circle cx="44" cy="58" r="3" fill="#1C2620"/><circle cx="54" cy="66" r="3" fill="#1C2620"/>`),
  traiteur: S(`<rect x="14" y="34" width="72" height="44" rx="6" fill="#fff"/><rect x="20" y="40" width="28" height="32" rx="3" fill="#CFE3D0"/><rect x="52" y="40" width="28" height="14" rx="3" fill="#F6C9C0"/><rect x="52" y="58" width="28" height="14" rx="3" fill="#F2B544"/><path d="M30 24h40"/>`)
};

export const iconFor = (cat) => ICONS[cat] || ICONS.plats;
