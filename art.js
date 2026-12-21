// A small engraved Capitol skyline drawn from repeating architectural elements.
function capitol() {
  const repeat = (n, draw) =>
    Array.from({ length: n }, (_, i) => draw(i)).join("");
  const box = (x, y, w, h, color = "#f8f6e9") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
  const ink = "#224d53",
    shade = "#a6c1b9";
  const ledge = (y, w) =>
    box(-w, y, w * 2, 5) + box(-w + 2, y + 5, w * 2 - 4, 2, ink);
  const posts = (y, h, n, w) =>
    repeat(n, (i) => {
      const x = (i / (n - 1) - 0.5) * 2;
      return `<g transform="translate(${w * x} ${y}) scale(${1 - 0.42 * x * x} 1)">${box(-4, 0, 8, h)}${box(1, 0, 2, h, shade)}${box(-6, -3, 12, 4)}${box(-5, h, 10, 3)}</g>`;
    });
  let seed = 45;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grove = (x, y, n, color) =>
    `<g fill="${color}" stroke="none">${repeat(n, (i) => `<circle cx="${x + i * 3}" cy="${y + rng() * 13 + Math.sin(i / 7) * 7}" r="${4 + rng() * 14}"/>`)}</g>`;
  return `<svg class="capitol" viewBox="0 0 720 330" aria-hidden="true">
  <defs><pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(26)"><rect width="3" height="3" fill="${shade}"/><path d="M0 0v3" stroke="${ink}" stroke-width="1.3"/></pattern>
  <linearGradient id="fog"><stop stop-color="white" stop-opacity="0"/><stop offset=".33" stop-color="white"/></linearGradient><mask id="fade"><rect width="720" height="330" fill="url(#fog)"/></mask></defs>
  <g mask="url(#fade)">
  <circle cx="495" cy="188" r="130" fill="#eed59a"/>
  ${repeat(72, (i) => `<path d="M${rng() * 710} ${65 + rng() * 230}h${rng() * 120}" stroke="#fffdf1" opacity=".8" stroke-width="${rng() * 2}"/>`)}
  <g fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round">${[
    [185, 153],
    [218, 128],
    [246, 145],
    [576, 93],
    [601, 75],
  ]
    .map(
      ([x, y], i) =>
        `<path d="M${x} ${y}q7 -2 12 4q3 -7 12 -8" transform="rotate(${i * 9 - 20} ${x} ${y})"/>`,
    )
    .join("")}</g>
  ${grove(35, 289, 230, "#95b4ab")}${grove(65, 312, 218, "#66938b")}
  <g transform="translate(407 0)" stroke="${ink}" stroke-width="1.2" fill="#faf8eb">
  <path fill="${ink}" d="M-6 51l3-15 -3-4 4-5 2-7 3 8 3 2 -1 6 2 15z"/>
  ${ledge(50, 9)}${box(-9, 57, 18, 20, ink)}${posts(59, 14, 4, 9)}${ledge(76, 15)}
  <path d="M-82 168 Q-79 100 -16 82H16Q79 100 82 168Z" fill="url(#hatch)"/>
  ${repeat(13, (i) => {
    const k = (i - 6) / 6;
    return `<path d="M${16 * k} 82 Q${78 * k} 100 ${82 * k} 168" fill="none" stroke="#f7f4dc" stroke-width="4"/><path d="M${16 * k} 82 Q${78 * k} 100 ${82 * k} 168" fill="none"/>`;
  })}
  ${ledge(150, 82)}${box(-80, 157, 160, 26, shade)}${repeat(17, (i) => box(-78 + i * 9.4, 161, 5, 11, ink))}
  ${ledge(178, 91)}${box(-87, 185, 174, 52, "url(#hatch)")}${posts(191, 40, 16, 85)}${ledge(234, 98)}
  ${box(-95, 241, 190, 46, shade)}${repeat(13, (i) => box(-90 + i * 14.4, 248, 7, 18, ink))}${ledge(268, 105)}
  ${[-1, 1]
    .map(
      (
        k,
      ) => `<g transform="scale(${k} 1)">${box(86, 278, 252, 60, "url(#hatch)")}<g transform="translate(216 0)">${posts(289, 45, 14, 108)}</g>
  ${box(110, 273, 230, 9)}${box(172, 261, 147, 9)}${box(170, 270, 153, 6, ink)}
  <path d="M201 260v-45m0 2 q14 6 31 -2v16q-14 7 -31 1" fill="${ink}"/>
  ${box(171, 283, 150, 55, ink)}<g transform="translate(246 0)">${posts(286, 45, 10, 70)}</g></g>`,
    )
    .join("")}
  ${box(-125, 284, 250, 55, ink)}${posts(301, 33, 12, 119)}
  <path d="M-144 293L0 247L144 293Z"/><path d="M-118 289L0 253L118 289Z" fill="url(#hatch)"/>
  ${ledge(293, 142)}
  </g>
  ${grove(28, 328, 85, "#396760")}${grove(92, 312, 35, "#34625d")}${grove(576, 335, 62, "#37625d")}${grove(658, 300, 31, "#44726b")}
  </g></svg>`;
}
