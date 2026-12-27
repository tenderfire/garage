// The same road signs identify a destination on the dashboard and in its title.
const sign = drawing => `<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="#173451" stroke-width="3.3" stroke-linejoin="round" stroke-linecap="round">${drawing}</svg>`;

const car = (paint,glass='#adebff') => `
  <path d="M5 42v-9q0-5 5-6l7-1 6-10q2-3 6-3h14q4 0 6 4l5 10 4 2q2 1 2 6v7q0 3-4 3H9q-4 0-4-3Z" fill="${paint}"/>
  <path d="M8 36h49v6H8z" fill="#16293a" opacity=".22" stroke="none"/>
  <path d="m22 27 6-10h15l6 10Z" fill="${glass}" stroke-width="2.4"/><path d="M36 17v10" stroke-width="2.4"/>
  <path d="M8 32h6" stroke="#fff9b7" stroke-width="4"/><path d="M22 31h22" stroke="#fff" opacity=".56" stroke-width="2"/>
  ${[18,47].map(x=>`<circle cx="${x}" cy="44" r="8" fill="#354758"/><circle cx="${x}" cy="44" r="3.5" stroke="none" fill="#e1f4ff"/>`).join('')}`;
const speaker = '<path fill="#ffc437" d="M6 24h11L32 11v42L17 40H6z"/><path d="M17 25v14" stroke-width="2.6"/><path d="M21 25l7-6" stroke="#fff3ac" stroke-width="3"/>';
export const menuArt = {
  models: sign(`<g transform="translate(11 -5) scale(.86)">${car('#3daafa')}</g><g transform="translate(0 14) scale(.88)">${car('#ff5034')}</g>`),
  missions: sign(`<g transform="rotate(13 32 32)"><path d="M14 56V8" stroke-width="6"/><path d="M15 10c17-11 24 6 42-4v30c-17 10-25-7-42 4z" fill="white"/>
    <path d="M16 10q5-3 10-2v10l-10 2zm10 8l10 1v10l-10-1zm10-9 10 1v10l-10-1zm10 11 10-3v10l-10 3zm-10 9 10 1v9l-10-1zm-20 1 10-2v9l-10 3z" fill="#20354b" stroke="none"/>
    <circle cx="14" cy="7" r="4" fill="#ffc439"/></g>`),
  saved: sign(`<path fill="#ffb430" d="m7 25 25-16 25 16v31H7z"/><path d="M3 25 32 5l29 20-4 6-25-16L7 31Z" fill="#fa5037"/>
    <path d="M16 56V29h32v27" fill="#324960"/><path d="M19 32h26" stroke="#9ebacb"/><g transform="translate(10 27) scale(.68)">${car('#45cd90')}</g>`),
  sound: sign(speaker+'<path d="M42 22q10 10 0 20m8-28q18 18 0 36" stroke-width="5"/>'),
  mute: sign(speaker+'<path d="M42 24l16 16M58 24 42 40" stroke="#df4538" stroke-width="6"/>'),
  settings: sign(`<path d="m25 6 1-3h12l2 9 5 2 8-4 7 11-7 6v9l7 6-7 11-9-4-5 3-2 9H26l-2-9-6-3-8 4-7-11 7-6v-8l-7-6 7-12 8 4 6-2Z" fill="#87b5d5"/><circle cx="32" cy="32" r="15" fill="#cfeafa" stroke="none"/><circle cx="32" cy="32" r="10" fill="#fffdf3"/>`),
  home: sign('<path d="M10 28v28h15V39h14v17h15V28L32 9z" fill="#fff"/><path d="m4 27 28-23 28 23-5 6-23-18L9 33z" fill="#ffb42c"/>'),
  undo: sign('<path d="M26 8 4 28l22 19V35q21-2 28 19Q62 20 26 20Z" fill="#ffb72a"/>'),
  save: sign(`<g transform="translate(-1 8)">${car('#45baff')}</g><circle cx="47" cy="18" r="15" fill="#22b86a"/><path d="M47 11v14m-7-7h14" stroke="#fff" stroke-width="5"/>`),
  arrow: sign('<path d="M23 13l19 19-19 19" stroke-width="10"/>'),
  close: sign('<path d="m16 16 32 32m0-32L16 48" stroke-width="9"/>'),
  check: sign('<path d="m10 33 14 14 30-31" stroke="#fff" stroke-width="10"/>'),
  all: sign(['#f24f36','#ffbd27','#27b37b','#34a3ed'].map((c,i)=>`<rect x="${5+29*(i%2)}" y="${5+29*Math.floor(i/2)}" width="24" height="24" rx="6" fill="${c}"/>`).join(''))
};
