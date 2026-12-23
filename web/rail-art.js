/* Drawings for Line Clear 40: subject icons, the train and the railway scene.
   railScene(done, total) puts the train as far along the line as the days you have cleared. */
const SIC = Object.fromEntries(Object.entries({
  A: '<path d="M4.500 7.500C6 6 7.500 6 9 6h11M9 6v12M15.500 6v9a3 3 0 0 0 3 3"/>',
  B: '<path d="M4 20h16M7 20v-7M12 20V5M17 20v-11"/>',
  C: '<path d="M4 5.500C7 4 10 4.500 12 6.500c2-2 5-2.500 8-1V19c-3-1.500-6-1-8 1-2-2-5-2.500-8-1zM12 6.500V20"/>',
  D: '<path d="M9 18h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.6.5-.9 1.300-1 2h-5c-.1-.7-.4-1.500-1-2z"/>',
  book: '<path d="M6 4h12v16H8a2 2 0 0 1-2-2zM6 18a2 2 0 0 1 2-2h10M10 9l4 3M14 9l-4 3"/>', mark: '<path d="M6 3.500h12v17l-6-4.500-6 4.500z"/>'
}).map(([k, d]) => [k, `<span class="sic s${k}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`]));
const TRAIN = (() => {
  const wheel = x => `<circle cx="${x}" cy="62" r="7" fill="#0B1A40"/><circle cx="${x}" cy="62" r="2.500" fill="#C9D4F2"/>`;
  const coach = x => `<rect x="${x}" y="18" width="78" height="40" rx="6" fill="#FFF8E6"/><rect x="${x}" y="43" width="78" height="8" fill="#E2432F"/>${[9, 32, 55].map(w => `<rect x="${x + w}" y="25" width="15" height="12" rx="3" fill="#2C4FA3"/>`).join('')}<path d="M${x + 78} 53h6" stroke="#0B1A40" stroke-width="4"/>${wheel(x + 17)}${wheel(x + 61)}`;
  return `<svg class="train" viewBox="0 0 268 70" aria-hidden="true">${coach(2)}${coach(86)}<path d="M170 58V20a8 8 0 0 1 8-8h42c22 0 40 20 44 46z" fill="#E2432F"/><path d="M170 43h89l3 9h-92z" fill="#F5C400"/><path d="M222 20c13 2 23 9 29 18h-29z" fill="#BFD4FF"/><rect x="180" y="22" width="15" height="13" rx="3" fill="#FFF8E6"/><rect x="201" y="22" width="13" height="13" rx="3" fill="#FFF8E6"/><path d="M184 12l8-9h16l-7 9" fill="none" stroke="#0B1A40" stroke-width="3" stroke-linejoin="round"/><circle cx="256" cy="54" r="4" fill="#FFF1A8"/>${wheel(188)}${wheel(212)}${wheel(240)}</svg>`;
})();
function railScene(done, total) {
  const f = Math.max(0, Math.min(1, done / total));
  return `<div class="scene" role="img" aria-label="${done} of ${total} days cleared">
  <i class="sun"></i><svg class="hills" viewBox="0 0 1200 150" preserveAspectRatio="none" aria-hidden="true"><path d="M0 150V92C90 40 170 38 270 82S470 128 580 74 800 18 920 70s190 44 280 6v74z" fill="var(--h1)"/><path d="M0 150v-30c120-44 230-34 340-6s230 26 350-8 240-34 510 14v30z" fill="var(--h2)"/></svg>
  <div class="ground"></div><div class="track"></div>
  ${[10, 20, 30].map(d => `<span class="stop${done >= d ? ' on' : ''}" style="left:calc(var(--tw) + ${(d / total).toFixed(4)} * (95% - var(--tw)))">${d}</span>`).join('')}
  <span class="sigp"><b class="${f >= 1 ? 'g' : ''}"></b></span><div class="tr" style="left:calc(${f.toFixed(4)} * (95% - var(--tw)))">${TRAIN}</div></div>`;
}
