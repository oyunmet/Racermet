export const UPGRADE_DEFS = [
 { key: "engine", name: "Motor", desc: "Azami hız ve ivme", perLevel: 4 },
 { key: "nitro", name: "Nitro", desc: "Nitro gücü ve tank", perLevel: 5 },
 { key: "tires", name: "Lastik", desc: "Tutuş ve stabilite", perLevel: 4 },
 { key: "brakes", name: "Fren", desc: "Daha geç savrulma", perLevel: 2 },
];
export const MAX_LEVEL = 5;
// Seviye 0->1 maliyeti 600, her seviye ~1.7x artar
export const upgradeCost = (level) => Math.round(600 * Math.pow(1.7, level));
// Profil + araç -> o araç için seviye haritası
export function carUpgrades(profile, carId) {
 return profile?.upgrades?.[carId] || { engine: 0, nitro: 0, tires: 0, brakes: 0 };
}
// Taban stat (0-100) + yükseltme seviyeleri -> efektif stat
export function effectiveStats(baseStats, up) {
 const u = up || {};
 const cl = (v) => Math.max(0, Math.min(120, v));
 return {
 speed: cl(baseStats.speed + (u.engine || 0) * 4),
 accel: cl(baseStats.accel + (u.engine || 0) * 3),
 grip: cl(baseStats.grip + (u.tires || 0) * 4 + (u.brakes || 0) * 2),
 nitro: cl(baseStats.nitro + (u.nitro || 0) * 5),
 };
}