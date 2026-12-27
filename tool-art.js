const outline = '#173451';

const art = {
  paint: {
    gradients: {
      red: ['#ffaca0', '#fb4345', '#bd173d'],
      metal: ['#f5fcff', '#adc9dc', '#668ba9'],
      pot: ['#fff0c1', '#ffb177', '#fb6152'],
    },
    shape: `
      <path d="M75 41c4-5 8-7 11-5 4 3-1 7-11 5Z" fill="#ff7970" stroke-width="2.5"/>
      <path d="M76 49c8-3 15-2 15 2s-7 5-15-2Z" fill="#ffb143" stroke-width="2.5"/>
      <path d="M74 56c7 0 11 4 10 7-3 3-7 0-10-7Z" fill="#ff7970" stroke-width="2.5"/>
      <path d="M28 34 25 15q0-5 6-5h22q5 0 5 5l-4 18Z" fill="url(#@pot)"/>
      <path d="M29 22h26M33 26l1 5" fill="none" stroke="#fff1d2" stroke-width="3"/>
      <rect x="22" y="7" width="38" height="9" rx="4" fill="url(#@red)"/>
      <path d="M60 39h11v15H60Z" fill="url(#@metal)"/>
      <path d="M38 52h15q2 11-9 18l-7-5q7-5 7-11" fill="url(#@metal)"/>
      <path d="M14 33h39l10 5v16l-22 4-9 28q-1 4-5 3l-13-4q-5-1-3-7l10-25-10-2q-5-1-5-7v-4q0-7 8-7Z" fill="url(#@red)"/>
      <path d="M15 39h34M20 78l6-15" fill="none" stroke="#ffb5a7" stroke-width="3.5"/>
      <path d="m18 72 8 3m-10 3 8 3" fill="none" stroke="#932344" stroke-width="2.3"/>
      <path d="M56 42v6" stroke="#ff9d98" stroke-width="3"/>
    `,
  },
  wheel: {
    gradients: {
      tire: ['#69849c', '#384e66', '#18293d'],
      face: ['#4f657c', '#263a51', '#15243c'],
      rim: ['#f5fcff', '#aec8df', '#7292b4'],
      spoke: ['#f9fcff', '#d2e7f6', '#829fbe'],
    },
    shape: `
      <path d="M39 7h15c19 0 34 18 34 41S73 89 54 89H39C20 89 7 70 7 48S20 7 39 7Z" fill="url(#@tire)"/>
      <path d="m60 12 11 2m-5 7 11 1m-6 7 12 1m-10 8 13 1m-11 9 13 1m-14 9 13 1m-16 8 12 2m-15 5 10 3m-16 2 10 4" fill="none" stroke="#192d45" stroke-width="3"/>
      <ellipse cx="39" cy="48" rx="32" ry="41" fill="url(#@face)"/>
      <path d="M12 43c2-17 11-28 23-31m-19 57c4 8 11 13 17 15" fill="none" stroke="#7793ac" stroke-width="2.5"/>
      <ellipse cx="38.5" cy="48" rx="24.5" ry="30" fill="url(#@rim)" stroke-width="2.2"/>
      <ellipse cx="38.5" cy="48" rx="19" ry="24" fill="#263e59" stroke-width="1.8"/>
      <path d="m34 24 6 1 4 16 11-6 3 7-13 9 7 15-5 5-9-13-9 13-6-4 9-16-12-9 3-7 12 7Z" fill="url(#@spoke)" stroke-width="1.4"/>
      <ellipse cx="39" cy="49" rx="6.5" ry="8" fill="url(#@rim)" stroke-width="1.9"/>
      <path d="M35 21c-6 2-10 5-14 11" fill="none" stroke="#fff" stroke-width="2.4"/>
    `,
  },
  sticker: {
    gradients: {
      gold: ['#fffac1', '#ffdc43', '#ffae28'],
      fold: ['#fff', '#fff4bd', '#ffb94f'],
    },
    shape: `
      <g transform="translate(2.9 2.9) scale(.94)">
        <path d="M42 9q6-10 12 0l11 22 24 4q7 1 4 8L75 61l2 11-15 17-14-6-23 11q-9 3-8-6l4-26L4 44q-5-7 4-9l25-4Z" fill="#fffdf3" stroke-width="3"/>
        <path d="M47 13q1-2 3 0l11 23 25 5q2 0 0 2L69 59l2 12-11 12-12-6-23 11q-3 1-2-2l4-26L10 43q-2-2 1-2l25-5Z" fill="url(#@gold)" stroke="#d78918" stroke-width="1.5"/>
        <path d="m18 43 21-4 8-16" fill="none" stroke="#fff9cd" stroke-width="4"/>
        <ellipse cx="38" cy="50" rx="3.2" ry="5.1" fill="#173451" stroke="none"/>
        <ellipse cx="58" cy="50" rx="3.2" ry="5.1" fill="#173451" stroke="none"/>
        <ellipse cx="30" cy="59" rx="4.3" ry="2.7" fill="#ff9a59" stroke="none"/>
        <ellipse cx="65" cy="59" rx="4.3" ry="2.7" fill="#ff9a59" stroke="none"/>
        <path d="M40 60q8 11 16 0" fill="#9d4227" stroke-width="2.4"/>
        <path d="M62 89q-1-11 3-14 4-4 12-3-2 11-15 17Z" fill="url(#@fold)" stroke-width="2.5"/>
        <path d="m67 81 5-4" stroke="#fff" stroke-width="2"/>
      </g>
    `,
  },
  extra: {
    gradients: {
      orange: ['#ffe28a', '#ff9e26', '#e8541e'],
      box: ['#c7f7ff', '#52cefd', '#2188cc'],
      glass: ['#b2f6ff', '#56bde7', '#397eb1'],
      tire: ['#668299', '#394f67', '#233447'],
    },
    shape: `
      <path d="M18 37v-8m45 8v-8" stroke-width="5"/>
      <path d="M11 23c0-7 7-13 18-13h26c10 0 18 5 20 13l1 6H10Z" fill="url(#@box)"/>
      <path d="M11 24h63" fill="none" stroke-width="2.5"/>
      <path d="M22 18q5-3 12-3h17" fill="none" stroke="#e0f9ff" stroke-width="2.5"/>
      <path d="M7 49q0-5 6-6l6-8q2-3 7-3h30q7 0 10 5l9 12 10 3q6 2 6 9v12q0 7-7 7H12q-7 0-7-7V58Z" fill="url(#@orange)"/>
      <path d="m19 47 7-10h31l11 12Z" fill="url(#@glass)" stroke-width="2.3"/>
      <path d="M40 38v10m10-9 5 7" fill="none" stroke-width="2.5"/>
      <path d="M15 54h52m-30 7h7" fill="none" stroke="#ffd484" stroke-width="3"/>
      <path d="M5 61h9v7H5m81-11h-8v7h12" fill="#fff5aa" stroke-width="2.2"/>
      <circle cx="23" cy="76" r="12" fill="url(#@tire)"/>
      <circle cx="72" cy="76" r="12" fill="url(#@tire)"/>
      <circle cx="23" cy="76" r="5.5" fill="#c6e5f1" stroke-width="2"/>
      <circle cx="72" cy="76" r="5.5" fill="#c6e5f1" stroke-width="2"/>
      <circle cx="80" cy="16" r="12" fill="#36bd79" stroke-width="2.7"/>
      <path d="M75 16h10m-5-5v10" fill="none" stroke="#fffceb" stroke-width="3.2"/>
    `,
  },
  service: {
    gradients: {
      steel: ['#f3fcff', '#b2cfe7', '#6287a9'],
      shaft: ['#fff', '#c4e3f6', '#6c91aa'],
      red: ['#ffb49a', '#ff4c54', '#ca1b43'],
    },
    shape: `
      <path d="m76 12 6-3 5 5-3 6-6 3-36 37-6-6 37-36Z" fill="url(#@shaft)"/>
      <path d="M29 49q4-4 9 0l9 9q4 4 0 9L25 88q-6 6-12 0l-5-5q-5-5 0-11Z" fill="url(#@red)"/>
      <path d="m14 77 19-19m-12 24 17-18" fill="none" stroke="#ffb1a3" stroke-width="3.2"/>
      <path d="m28 49 18 18" fill="none" stroke="#bb2948" stroke-width="3"/>
      <path d="M20 5q16-2 23 10 5 8 1 16l40 38q6 5 5 12-2 9-10 9-5 0-9-4L31 46q-11 4-20-4-10-10-3-25l11 12 10-3 3-9Z" fill="url(#@steel)"/>
      <path d="m39 37 37 38" fill="none" stroke="#eef8ff" stroke-width="4"/>
      <circle cx="79" cy="80" r="4.5" fill="#4a6682" stroke-width="2"/>
      <path d="M10 30q2 8 7 10" fill="none" stroke="#eef8ff" stroke-width="2.8"/>
    `,
  },
  door: {
    gradients: {
      green: ['#c9fa78', '#58c948', '#209b5a'],
      glass: ['#e5fcff', '#8dd8fa', '#539dce'],
      trim: ['#7797ae', '#3c5b75', '#253950'],
    },
    shape: `
      <path d="M18 47 41 16q4-5 10-5h23l7 10v52L28 89l-11-8Z" fill="url(#@trim)"/>
      <path d="M17 49 38 14q4-7 10-7h27l3 39-2 25q0 6-6 8L25 91q-7 2-7-5Z" fill="url(#@green)"/>
      <path d="m23 49 20-33q2-4 6-4h20l3 29Z" fill="url(#@glass)" stroke-width="2.8"/>
      <path d="m39 39 14-21m-5 22 15-22" fill="none" stroke="#f0fcff" stroke-width="3"/>
      <path d="M24 55 69 47" fill="none" stroke="#d4fb8f" stroke-width="3.3"/>
      <path d="M23 79 69 68" fill="none" stroke="#208a4d" stroke-width="2.8"/>
      <path d="m58 53 9-2q4 0 4 3 0 2-3 3l-10 3q-3 0-3-3 0-3 3-4Z" fill="#c9f5bd" stroke-width="2"/>
      <path d="M20 47q-5-7-11-6-5 1-5 6 0 7 8 7h7Z" fill="url(#@green)" stroke-width="2.8"/>
      <path d="m8 46 6 1" stroke="#cafa92" stroke-width="2.5"/>
      <path d="m81 27 9-4m-7 14 8-1" fill="none" stroke="#61c696" stroke-width="3"/>
    `,
  },
  light: {
    gradients: {
      housing: ['#a8c6df', '#5a7591', '#31495f'],
      lens: ['#fffde3', '#ffe172', '#ffa327'],
    },
    shape: `
      <path d="m58 26 15-13m-9 24 22-8m-21 20h26m-26 12 21 7m-28 5 15 11" fill="none" stroke="#a95725" stroke-width="7.5"/>
      <path d="m58 26 15-13m-9 24 22-8m-21 20h26m-26 12 21 7m-28 5 15 11" fill="none" stroke="#ffb837" stroke-width="4.2"/>
      <path d="M44 21C22 23 7 35 6 49S20 74 43 77Z" fill="url(#@housing)"/>
      <path d="M12 45c5-7 12-13 22-16m-22 24q6 8 20 13" fill="none" stroke="#c4dced" stroke-width="2.8"/>
      <ellipse cx="43" cy="49" rx="17.5" ry="31.5" fill="url(#@housing)"/>
      <ellipse cx="43" cy="49" rx="13" ry="26.5" fill="url(#@lens)" stroke-width="2.4"/>
      <path d="M42 29c-5 5-7 14-7 21s2 14 4 18m10-29q4 10 0 20" fill="none" stroke="#fff2b3" stroke-width="3"/>
      <path d="M44 31q4 4 5 10" fill="none" stroke="#fffef0" stroke-width="3"/>
    `,
  },
  test: {
    gradients: {
      yellow: ['#fff3a4', '#ffc533', '#e99113'],
      cab: ['#c6f6ff', '#6ac6f1', '#3985bc'],
      track: ['#6c8499', '#405770', '#26394b'],
      scoop: ['#a6bed0', '#66849e', '#3a5068'],
    },
    shape: `
      <path d="M18 64h37q9 0 9 11 0 10-9 10H17Q6 85 6 75q0-11 12-11Z" fill="url(#@track)"/>
      <path d="M18 69h36a6 6 0 0 1 0 12H18a6 6 0 0 1 0-12Z" fill="#233e56" stroke-width="1.4"/>
      <circle cx="18" cy="75" r="4.9" fill="#c7dce8" stroke-width="1.5"/>
      <circle cx="36" cy="75" r="4.9" fill="#91abbe" stroke-width="1.5"/>
      <circle cx="53" cy="75" r="4.9" fill="#c7dce8" stroke-width="1.5"/>
      <path d="M38 54 57 16q3-6 8-5 4 1 6 6l14 36-8 4-15-29-12 29Z" fill="url(#@yellow)"/>
      <path d="m43 52 17-30m7 1 11 27" fill="none" stroke="#ffeb8c" stroke-width="2.8"/>
      <circle cx="63" cy="20" r="3" fill="#fff3ba" stroke-width="2"/>
      <path d="M78 52q4-3 7 1l4 14 3 2-4 5-13-1q-9-1-11-13l9 1Z" fill="url(#@scoop)"/>
      <path d="M71 65q3 4 12 4" fill="none" stroke="#bacfdd" stroke-width="2.2"/>
      <path d="M9 49q0-6 6-6h10l4-15q1-4 5-4h13q5 0 6 5l4 22v8q0 7-7 7H13q-6 0-6-7Z" fill="url(#@yellow)"/>
      <path d="m29 48 5-18h12l4 18Z" fill="url(#@cab)" stroke-width="2.2"/>
      <path d="m36 43 3-10m2 12 3-10" fill="none" stroke="#e4faff" stroke-width="2.2"/>
      <path d="M15 49h9m-9 6h9m10 3h7" fill="none" stroke="#a96320" stroke-width="2.3"/>
      <path d="M10 61h41" fill="none" stroke="#ffe183" stroke-width="2"/>
    `,
  },
};

let nextInstance = 0;

export function toolArt(id) {
  if (!Object.hasOwn(art, id)) return '';
  const { gradients, shape } = art[id];
  const prefix = `garage-tool-${++nextInstance}-`;
  const definitions = Object.entries(gradients).map(([name, colors]) => `
    <linearGradient id="${prefix}${name}" x1="0%" y1="0%" x2="65%" y2="100%">
      <stop stop-color="${colors[0]}"/>
      <stop offset=".48" stop-color="${colors[1]}"/>
      <stop offset="1" stop-color="${colors[2]}"/>
    </linearGradient>
  `).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">
    <defs>${definitions}</defs>
    <g stroke="${outline}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${shape.replaceAll('#@', `#${prefix}`)}</g>
  </svg>`;
}
