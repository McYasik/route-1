// Générateur pseudo-aléatoire à graine (mulberry32). Il sert à la carte : une même graine redonne
// la même Route, quelle que soit la façon dont on joue (ARCHITECTURE.md 3.2). Le combat, lui,
// garde Math.random.
function makeRng(seed){
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: n => Math.floor(next() * n),           // entier de 0 à n-1
    pick: arr => arr[Math.floor(next() * arr.length)],
    chance: p => next() < p,
    // table = [[valeur, poids], ...] ; les poids nuls ou négatifs ne sortent jamais.
    weighted(table){
      const t = table.filter(([, w]) => w > 0);
      let r = next() * t.reduce((s, [, w]) => s + w, 0);
      for(const [v, w] of t){ r -= w; if(r < 0) return v; }
      return t[t.length - 1][0];
    },
  };
}
