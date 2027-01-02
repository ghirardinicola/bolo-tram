// Punteggio della corsa: ogni fermata vale 100 punti (60 per la precisione, 40 per l'orario), gli errori di guida si tolgono dal totale.
export const LATE = 4, FAST = 1.5, HARD = 4, WALKER = 15; // punti persi: per secondo di ritardo, per secondo oltre il limite, per frenata brusca, per pedone non avvisato

// Secondi concessi fra due fermate: il tratto fatto al limite, più partenza, frenata e poco margine.
export function legTime(from, to, limitAt) { let t = 12; for (let a = from; a < to; a += 5) t += Math.min(5, to - a) / (limitAt(a) / 3.6 * .9); return Math.round(t); }

// err: metri dal punto giusto, con segno; left: secondi avanzati, negativi se in ritardo
export function stopPoints(err, left) {
  const prec = Math.max(0, Math.round(100 - Math.max(0, Math.abs(err) - .4) * 14)), punt = Math.abs(err) > 8 ? 0 : Math.max(0, Math.round(100 + Math.min(0, Math.ceil(left)) * LATE));
  return { prec, punt, tot: Math.round(prec * .6 + punt * .4) };
}

export function total({ res, over, hard, hit }) {
  const mean = k => res.length ? Math.round(res.reduce((s, r) => s + r[k], 0) / res.length) : 0, lost = { over: Math.round(over * FAST), hard: hard * HARD, hit: hit * WALKER };
  return { prec: mean('prec'), punt: mean('punt'), lost, tot: Math.max(0, mean('tot') - lost.over - lost.hard - lost.hit) };
}

const KEY = 'record'; // il punteggio migliore resta sul telefono
export function best(tot) { let b = null; try { b = Number(localStorage.getItem(KEY) ?? NaN); if (!(b >= tot)) localStorage.setItem(KEY, tot); } catch { /* senza memoria niente record */ } return { old: Number.isFinite(b) ? b : null, isNew: Number.isFinite(b) && tot > b }; }
