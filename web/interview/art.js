/* One drawing per day, on a 320 x 200 board. Shapes only, in the app's own colours, so they stay sharp and tiny.
   .fl floats gently and .mv slides; both stop when the device asks for less motion. */
const ART_DAY = (() => {
  const K = '#231028', A = '#4A1557', C = '#FFF6F2', H = '#FF5B3A', S = '#FFC24D', T = '#3FB9AA', B = '#5C9DF2', P = '#FF7FB2';
  const box = (x, y, w, h, f, r = 10, x2 = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${x2}/>`;
  const ln = (d, c = K, w = 5, x2 = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x2}/>`;
  const dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const g = (c, s, d = 0) => `<g class="${c}" style="animation-delay:-${d}s">${s}</g>`;
  const head = (x, y, a, c = K) => `<path d="M-9 -8L2 0L-9 8" transform="translate(${x} ${y}) rotate(${a})" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  return [
    // 1 a dictionary: keys on the left point at values, and two keys share one value
    ln('M62 24C34 24 48 92 24 100C48 108 34 176 62 176', A, 12) + ln('M258 24C286 24 272 92 296 100C272 108 286 176 258 176', A, 12)
    + [[42, H], [86, S], [130, B]].map(([y, c], i) => box(76, y, 58, 32, C, 9) + dot(94, y + 16, 7, c) + box(107, y + 12, 18, 8, K, 4)).join('')
    + ln('M142 58H186') + head(188, 58, 0) + ln('M142 102C168 102 164 142 186 142') + ln('M142 146H186') + head(188, 144, 0)
    + g('fl', box(200, 38, 50, 40, H, 11) + ln('M214 58h22', C, 6)) + g('fl', box(200, 122, 50, 44, K, 11) + dot(216, 144, 6, S) + dot(234, 144, 6, P), 1.4),
    // 2 a linked list being reversed
    ln('M84 112H128', A, 7) + ln('M184 112H228', A, 7, 'stroke-dasharray="1 13"') + head(86, 112, 180, A)
    + ln('M248 78C226 30 178 30 160 72', K, 6) + head(158, 76, 112)
    + g('fl', box(28, 82, 62, 62, C, 18) + dot(59, 113, 15, T)) + g('fl', box(128, 82, 62, 62, H, 18) + dot(159, 113, 15, C), .9) + g('fl', box(228, 82, 62, 62, K, 18) + dot(259, 113, 15, S), 1.8)
    + ln('M44 172H276', K, 5, 'opacity=".18"'),
    // 3 three lanes running at the same time
    [38, 88, 138].map(y => box(20, y, 280, 34, C, 17, 'opacity=".6"')).join('')
    + g('mv', box(36, 44, 92, 22, H, 11) + box(146, 44, 40, 22, S, 11)) + g('mv', box(60, 94, 54, 22, K, 11) + box(130, 94, 104, 22, B, 11), 1.6) + g('mv', box(30, 144, 130, 22, A, 11) + box(176, 144, 46, 22, P, 11), 2.7)
    + ln('M250 18V188', K, 5) + dot(250, 18, 10, K),
    // 4 a request goes through the gate and a 202 ticket comes back
    box(18, 40, 96, 124, C, 14) + box(18, 40, 96, 26, A, 14) + box(18, 54, 96, 12, A, 0) + dot(34, 53, 5, H) + dot(50, 53, 5, S) + box(32, 82, 68, 12, K, 6, 'opacity=".25"') + box(32, 102, 46, 12, K, 6, 'opacity=".25"') + box(32, 128, 50, 22, H, 11)
    + [48, 90, 132].map((y, i) => box(222, y, 80, 34, K, 9) + dot(240, y + 17, 6, [T, S, P][i]) + box(256, y + 13, 32, 8, C, 4, 'opacity=".5"')).join('')
    + ln('M126 74H206') + head(208, 74, 0) + ln('M206 142H130', A) + head(128, 142, 180, A)
    + g('fl', `<g transform="rotate(-7 168 142)">${box(136, 122, 64, 40, S, 9)}<text x="168" y="149" text-anchor="middle" font-size="22" font-weight="800" font-family="Gabarito,sans-serif" fill="${K}">202</text></g>`),
    // 5 a database, and an index that jumps to the right row
    `<path d="M26 52v96c0 14 24 24 54 24s54-10 54-24V52z" fill="${A}"/>` + `<ellipse cx="80" cy="52" rx="54" ry="22" fill="${H}"/>` + ln('M26 86c0 14 24 24 54 24s54-10 54-24M26 118c0 14 24 24 54 24s54-10 54-24', C, 5)
    + box(172, 32, 128, 140, C, 14) + [48, 78, 108, 138].map((y, i) => box(184, y, 24, 18, [B, T, S, P][i], 6) + box(216, y + 4, i % 2 ? 48 : 70, 10, K, 5, 'opacity=".22"')).join('')
    + g('fl', box(178, 100, 118, 34, 'none', 10, `stroke="${K}" stroke-width="5"`)) + ln('M140 66C164 66 140 117 162 117', K, 5) + head(166, 117, 0),
    // 6 a shield between two tenants
    [[14, B], [232, S]].map(([x, c]) => `<path d="M${x} 92l37-34 37 34v66a10 10 0 0 1-10 10H${x + 10}a10 10 0 0 1-10-10z" fill="${C}"/>` + ln(`M${x - 3} 94l40-37 40 37`, c === B ? A : K, 9) + box(x + 25, 122, 24, 46, c, 7)).join('')
    + g('fl', `<path d="M160 22l58 20v48c0 40-24 68-58 84c-34-16-58-44-58-84V42z" fill="${K}"/><path d="M160 40l41 14v36c0 29-16 50-41 64z" fill="${H}"/>` + dot(160, 86, 15, C) + `<path d="M152 90h16l5 34h-26z" fill="${C}"/>`),
    // 7 the design comes together, with a rosette on top
    ln('M62 72H130M190 72H258M62 86V136M160 112V150M258 86V136', K, 5) + box(24, 46, 76, 50, C, 12) + box(220, 46, 76, 50, C, 12) + box(24, 132, 76, 40, B, 12) + box(220, 132, 76, 40, P, 12) + box(122, 146, 76, 32, K, 10)
    + box(38, 62, 34, 9, A, 4) + box(38, 78, 48, 7, K, 3, 'opacity=".25"') + box(234, 62, 34, 9, A, 4) + box(234, 78, 48, 7, K, 3, 'opacity=".25"')
    + g('fl', `<path d="M138 94l-12 44 20-9 14 16 14-16 20 9-12-44z" fill="${A}"/>` + dot(160, 70, 43, H) + dot(160, 70, 31, S) + ln('M145 71l11 11 20-23', K, 8))
  ].map(s => `<svg class="art" viewBox="0 0 320 200" aria-hidden="true">${s}</svg>`);
})();
/* Icons for the five parts of a day and the practice cards */
const PIC = Object.fromEntries(Object.entries({
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>', learn: '<path d="M4 5.5C7 4 10 4.5 12 6.5c2-2 5-2.500 8-1V19c-3-1.500-6-1-8 1-2-2-5-2.500-8-1zM12 6.500V20"/>',
  speak: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>', project: '<rect x="3" y="4" width="7" height="6" rx="1.500"/><rect x="14" y="14" width="7" height="6" rx="1.500"/><path d="M10 7h4.500a3 3 0 0 1 3 3v4"/>',
  recall: '<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500M12 8v4.500l3 2"/>', exam: '<circle cx="12" cy="9" r="6"/><path d="M8.500 14L7 21l5-2.500L17 21l-1.500-7"/>', bolt: '<path d="M13 3L5 13.500h6L10 21l8-10.500h-6z"/>', fix: '<path d="M4 12.500l5 5L20 6.500"/>', dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01"/>'
}).map(([k, d]) => [k, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`]));
