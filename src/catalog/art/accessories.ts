import { type Art, type ArtFn, type Look, METAL, body, edge, f, isDark, metalDefs, shade, thread } from './core';

const make = (uid: string, look: Look, w: number, h: number, spec: Parameters<typeof body>[2], extra = ''): Art => {
  const b = body(uid, look, spec);
  return { w, h, defs: b.defs + extra, body: b.body };
};
const leather = (look: Look): Look => ({ ...look, pattern: look.pattern === 'solid' ? 'leather' : look.pattern });
const metalOf = (look: Look) => look.metal ?? 'silver';

// ---------------------------------------------------------------------------------------------
// belts: laid flat, buckle on the left
// ---------------------------------------------------------------------------------------------

const belt = (width: number, braided = false): ArtFn => (look0, uid) => {
  const look = braided ? { ...look0, pattern: 'knit' as const } : leather(look0);
  const b = look.base;
  const ink = edge(b);
  const m = metalOf(look);
  const [, , lo] = METAL[m];
  const h = width;
  const y0 = 100;
  const left = `M150 ${y0} L650 ${y0} C666 ${y0} 674 ${y0 + h / 2} 654 ${y0 + h} L150 ${y0 + h}Z`;
  const holes = [440, 480, 520, 560, 600].map((x) => `<circle cx="${x}" cy="${y0 + h / 2}" r="${Math.max(3, h / 9)}" fill="${shade(b, -0.6)}" stroke="${ink}" stroke-width="1"/>`).join('');
  const bw = h + 36;
  const buckle = braided
    ? `<rect x="104" y="${y0 - 14}" width="62" height="${h + 28}" rx="8" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="2.4"/><rect x="118" y="${y0 + 2}" width="34" height="${h - 4}" rx="4" fill="none" stroke="${lo}" stroke-width="2"/><rect x="146" y="${y0 + h / 2 - 3}" width="60" height="6" rx="3" fill="url(#${uid}-metal)" stroke="${lo}"/>`
    : `<path d="M96 ${y0 - 18} L196 ${y0 - 18} L196 ${y0 + h + 18} L96 ${y0 + h + 18}Z" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="2.4" stroke-linejoin="round"/><path d="M116 ${y0 - 2} L176 ${y0 - 2} L176 ${y0 + h + 2} L116 ${y0 + h + 2}Z" fill="${shade(b, -0.3)}" stroke="${lo}" stroke-width="2"/><rect x="150" y="${y0 + h / 2 - 3.5}" width="96" height="7" rx="3.5" fill="url(#${uid}-metal)" stroke="${lo}"/>`;
  void bw;
  return make(
    uid,
    look,
    720,
    y0 * 2 + h,
    {
      left,
      solo: true,
      folds: '',
      over:
        `<path d="M200 ${y0 + 5} L645 ${y0 + 5} M200 ${y0 + h - 5} L645 ${y0 + h - 5}" stroke="${thread(b)}" stroke-width="1.5" stroke-dasharray="5 4" fill="none"/>` +
        holes +
        `<path d="M300 ${y0} L300 ${y0 + h} L340 ${y0 + h} L340 ${y0}" fill="${shade(b, -0.08)}" stroke="${ink}" stroke-width="2" opacity=".9"/>` +
        `<path d="M300 ${y0 + 6} H340 M300 ${y0 + h - 6} H340" stroke="${thread(b)}" stroke-width="1.2" stroke-dasharray="4 3" fill="none"/>` +
        buckle,
    },
    metalDefs(uid, m),
  );
};

export const dressBelt = belt(40);
export const casualBelt = belt(52);
export const braidedBelt = belt(46, true);

// ---------------------------------------------------------------------------------------------
// hats
// ---------------------------------------------------------------------------------------------

export const fedora: ArtFn = (look0, uid) => {
  const look = look0.pattern === 'solid' ? { ...look0, pattern: 'canvas' as const } : look0;
  const b = look.base;
  const ink = edge(b);
  const band = look.accent ?? shade(b, isDark(b) ? 0.5 : -0.55);
  return make(uid, look, 700, 440, {
    solo: true,
    left: 'M190 230 C186 150 214 70 260 58 C290 50 320 66 350 66 C380 66 410 50 440 58 C486 70 514 150 510 230 C560 244 640 262 640 296 C640 340 480 372 350 372 C220 372 60 340 60 296 C60 262 140 244 190 230Z',
    folds: 'M150 290 C250 340 450 340 550 290',
    under: '',
    over:
      `<path d="M190 232 C240 262 460 262 510 232 L510 262 C460 294 240 294 190 262Z" fill="${band}" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M260 60 C290 100 300 130 296 168 M440 60 C410 100 400 130 404 168" fill="none" stroke="${ink}" stroke-width="2" opacity=".7"/>` +
      `<path d="M300 60 C330 80 370 80 400 60" fill="none" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M70 300 C170 352 530 352 630 300" fill="none" stroke="${ink}" stroke-width="1.6" opacity=".5"/>`,
    lightStrength: 1.2,
  });
};

export const baseballCap: ArtFn = (look, uid) => {
  const l: Look = { ...look, pattern: look.pattern === 'solid' ? 'canvas' : look.pattern };
  const b = l.base;
  const ink = edge(b);
  return make(uid, l, 700, 400, {
    solo: true,
    left: 'M120 270 C110 160 190 70 330 70 C450 70 530 150 536 270 C440 292 260 292 120 270Z',
    folds: 'M200 250 C300 270 420 270 500 240',
    over:
      `<path d="M330 70 C300 120 296 200 304 280 M330 70 C380 110 410 190 410 282 M330 70 C250 100 200 170 190 270" fill="none" stroke="${ink}" stroke-width="2" opacity=".75"/>` +
      `<circle cx="330" cy="70" r="9" fill="${shade(b, -0.12)}" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M120 270 C260 296 440 296 536 270 L536 292 C440 318 260 318 120 292Z" fill="${shade(b, isDark(b) ? 0.1 : -0.12)}" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M536 270 C590 270 650 290 664 318 C620 340 530 326 500 292Z" fill="${shade(b, isDark(b) ? 0.14 : -0.1)}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M540 286 C590 290 630 304 648 318" fill="none" stroke="${thread(b)}" stroke-width="1.4" stroke-dasharray="4 3"/>`,
    lightStrength: 1.2,
  });
};

export const flatCap: ArtFn = (look, uid) => {
  const l: Look = { ...look, pattern: look.pattern === 'solid' ? 'tweed' : look.pattern };
  const b = l.base;
  const ink = edge(b);
  return make(uid, l, 700, 360, {
    solo: true,
    left: 'M90 270 C84 200 140 120 260 96 C340 80 430 80 500 110 C580 140 640 210 654 270 C560 300 220 304 90 270Z',
    folds: 'M180 250 C300 280 460 280 590 250',
    over:
      `<path d="M330 92 L346 176 M460 108 L440 180 M250 108 L270 184" fill="none" stroke="${ink}" stroke-width="2" opacity=".6"/>` +
      `<circle cx="330" cy="90" r="8" fill="${shade(b, -0.12)}" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M90 270 C240 304 560 300 654 270 L654 288 C560 322 220 326 90 290Z" fill="${shade(b, isDark(b) ? 0.1 : -0.14)}" stroke="${ink}" stroke-width="2"/>`,
    lightStrength: 1.2,
  });
};

export const beanie: ArtFn = (look, uid) => {
  const l: Look = { ...look, pattern: look.pattern === 'solid' ? 'knit' : look.pattern };
  const b = l.base;
  const ink = edge(b);
  const rib = `<pattern id="${uid}-rib" patternUnits="userSpaceOnUse" width="9" height="9"><rect width="9" height="9" fill="${shade(b, isDark(b) ? 0.06 : -0.06)}"/><rect width="4" height="9" fill="${shade(b, isDark(b) ? 0.16 : -0.18)}"/></pattern>`;
  const art = make(uid, l, 600, 480, {
    solo: true,
    left: 'M110 330 C100 140 200 40 300 40 C400 40 500 140 490 330Z',
    folds: 'M170 300 C180 200 220 110 280 70 M430 300 C420 200 380 110 320 70',
    over: `<path d="M104 280 C220 304 380 304 496 280 L500 380 C380 410 220 410 100 380Z" fill="url(#${uid}-rib)" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>`,
    lightStrength: 1.2,
  });
  return { ...art, defs: art.defs + rib };
};

export const bucketHat: ArtFn = (look, uid) => {
  const l: Look = { ...look, pattern: look.pattern === 'solid' ? 'canvas' : look.pattern };
  const b = l.base;
  const ink = edge(b);
  return make(uid, l, 700, 400, {
    solo: true,
    left: 'M170 270 C170 150 220 80 350 80 C480 80 530 150 530 270 C600 282 650 300 650 320 C650 350 500 366 350 366 C200 366 50 350 50 320 C50 300 100 282 170 270Z',
    folds: 'M150 300 C260 340 440 340 550 300',
    over:
      `<path d="M172 262 C250 290 450 290 528 262 L528 284 C450 312 250 312 172 284Z" fill="${shade(b, isDark(b) ? 0.1 : -0.12)}" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M180 150 C260 140 440 140 520 150 M176 200 C260 190 440 190 524 200" fill="none" stroke="${thread(b)}" stroke-width="1.3" stroke-dasharray="4 3"/>`,
    lightStrength: 1.2,
  });
};

// ---------------------------------------------------------------------------------------------
// neckwear
// ---------------------------------------------------------------------------------------------

export const tie: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const l: Look = { ...look, pattern: look.pattern === 'solid' ? 'canvas' : look.pattern };
  return make(uid, l, 600, 760, {
    left: 'M300 40 L254 40 C250 64 246 86 252 112 L228 230 L206 640 L300 730',
    folds: 'M262 160 C256 300 246 480 240 640',
    under: '',
    over:
      `<path d="M254 40 C262 30 338 30 346 40 L340 112 C318 120 282 120 260 112Z" fill="${shade(b, isDark(b) ? 0.12 : -0.12)}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M270 52 C290 60 310 60 330 52" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="3"/>` +
      `<path d="M300 118 L300 726" stroke="${ink}" stroke-width="0"/>`,
    lightStrength: 1.4,
  });
};

export const bowTie: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const l: Look = { ...look, pattern: look.pattern === 'solid' ? 'canvas' : look.pattern };
  return make(uid, l, 600, 300, {
    left: 'M300 100 L110 52 C84 86 84 214 110 248 L300 200',
    folds: 'M200 80 C210 120 210 180 200 220',
    over: `<rect x="270" y="104" width="60" height="92" rx="14" fill="${shade(b, isDark(b) ? 0.14 : -0.14)}" stroke="${ink}" stroke-width="2.2"/><path d="M280 116 C296 124 304 124 320 116" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="3"/>`,
    lightStrength: 1.3,
  });
};

export const pocketSquare: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const l: Look = { ...look, pattern: look.pattern === 'solid' ? 'canvas' : look.pattern };
  return make(uid, l, 500, 400, {
    solo: true,
    left: 'M70 70 L430 70 L430 330 L70 330Z',
    folds: 'M70 70 L430 330 M430 70 L70 330',
    over: `<path d="M60 330 L440 330" stroke="${thread(b)}" stroke-width="1.5" stroke-dasharray="5 4"/>`,
  });
};

export const scarf: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const l: Look = { ...look, pattern: look.pattern === 'solid' ? 'knit' : look.pattern };
  const fringe = (x0: number, x1: number, y: number) =>
    Array.from({ length: 9 }, (_, i) => {
      const x = x0 + ((x1 - x0) / 8) * i;
      return `<path d="M${f(x)} ${y} L${f(x + (i % 2 ? 2 : -2))} ${y + 32}" stroke="${shade(b, isDark(b) ? 0.2 : -0.2)}" stroke-width="3.4" stroke-linecap="round"/>`;
    }).join('');
  return make(uid, l, 600, 820, {
    solo: true,
    left: 'M150 40 C230 20 370 20 450 40 L430 130 C380 150 220 150 170 130Z M170 120 L286 130 L260 700 L150 700Z M286 120 C340 150 420 150 430 130 L450 700 L330 700Z',
    folds: 'M200 160 L190 680 M380 160 L390 680',
    over: fringe(150, 260, 700) + fringe(330, 450, 700) + `<path d="M180 640 H258 M338 640 H442" stroke="${ink}" stroke-width="1.4" opacity=".4"/>`,
    lightStrength: 1.1,
  });
};

// ---------------------------------------------------------------------------------------------
// small pieces
// ---------------------------------------------------------------------------------------------

export const watch: ArtFn = (look, uid) => {
  const b = look.base; // strap colour
  const m = metalOf(look);
  const [hi, mid, lo] = METAL[m];
  const ink = edge(b);
  const metalStrap = look.pattern === 'canvas';
  const strap = metalStrap ? 'url(#' + uid + '-metal)' : b;
  const art = make(
    uid,
    look,
    500,
    760,
    {
      solo: true,
      noPattern: metalStrap,
      left: 'M190 20 L310 20 L322 220 L178 220Z M178 540 L322 540 L310 740 L190 740Z',
      under: '',
      over:
        `<circle cx="250" cy="380" r="150" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="3"/>` +
        `<circle cx="250" cy="380" r="122" fill="#F6F4EE" stroke="${lo}" stroke-width="3"/>` +
        `<circle cx="250" cy="380" r="122" fill="none" stroke="#000" stroke-opacity=".1" stroke-width="8"/>` +
        Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          const r1 = i % 3 === 0 ? 96 : 106;
          return `<path d="M${f(250 + Math.sin(a) * r1)} ${f(380 - Math.cos(a) * r1)} L${f(250 + Math.sin(a) * 114)} ${f(380 - Math.cos(a) * 114)}" stroke="#222" stroke-width="${i % 3 === 0 ? 5 : 2.4}" stroke-linecap="round"/>`;
        }).join('') +
        `<path d="M250 380 L250 304" stroke="#222" stroke-width="6" stroke-linecap="round"/><path d="M250 380 L304 410" stroke="#222" stroke-width="4.4" stroke-linecap="round"/><path d="M250 380 L214 356" stroke="#B3262E" stroke-width="2" stroke-linecap="round"/><circle cx="250" cy="380" r="8" fill="${lo}"/>` +
        `<rect x="404" y="368" width="22" height="26" rx="4" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="2"/>` +
        `<path d="M170 290 C190 250 230 232 262 232" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="6" stroke-linecap="round"/>`,
      lightStrength: 1.2,
    },
    metalDefs(uid, m),
  );
  // strap colour override
  void strap;
  void hi;
  void mid;
  return art;
};

export const sunglasses: ArtFn = (look, uid) => {
  const b = look.base; // frame colour
  const lens = look.accent ?? '#1F2226';
  const ink = edge(b);
  return {
    w: 700,
    h: 320,
    defs: `<linearGradient id="${uid}-lens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(lens, 0.25)}"/><stop offset="1" stop-color="${shade(lens, -0.1)}"/></linearGradient>`,
    body:
      `<path d="M40 110 L110 100" stroke="${b}" stroke-width="16" stroke-linecap="round"/><path d="M660 110 L590 100" stroke="${b}" stroke-width="16" stroke-linecap="round"/>` +
      `<path d="M90 92 C170 80 270 84 310 96 C330 104 340 112 350 112 C360 112 370 104 390 96 C430 84 530 80 610 92 C632 130 622 220 560 250 C500 270 420 250 394 190 C380 160 370 150 350 150 C330 150 320 160 306 190 C280 250 200 270 140 250 C78 220 68 130 90 92Z" fill="${b}" stroke="${ink}" stroke-width="2.4"/>` +
      `<path d="M114 112 C170 102 262 104 300 116 C318 122 322 134 316 160 C300 214 252 238 196 232 C140 226 106 180 114 112Z" fill="url(#${uid}-lens)"/>` +
      `<path d="M586 112 C530 102 438 104 400 116 C382 122 378 134 384 160 C400 214 448 238 504 232 C560 226 594 180 586 112Z" fill="url(#${uid}-lens)"/>` +
      `<path d="M140 130 C170 124 210 124 236 130" stroke="#fff" stroke-opacity=".35" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M552 130 C522 124 482 124 456 130" stroke="#fff" stroke-opacity=".35" stroke-width="6" stroke-linecap="round" fill="none"/>`,
  };
};

export const aviators: ArtFn = (look, uid) => {
  const m = metalOf(look);
  const [, mid, lo] = METAL[m];
  const lens = look.accent ?? '#2E3A2F';
  return {
    w: 700,
    h: 320,
    defs: metalDefs(uid, m) + `<linearGradient id="${uid}-lens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(lens, 0.3)}"/><stop offset="1" stop-color="${shade(lens, -0.1)}"/></linearGradient>`,
    body:
      `<path d="M30 96 L96 92 M670 96 L604 92" stroke="url(#${uid}-metal)" stroke-width="7" stroke-linecap="round"/>` +
      `<path d="M96 94 C80 140 90 214 150 244 C210 270 290 244 314 190 C332 150 330 108 300 96 C250 82 160 84 96 94Z" fill="url(#${uid}-lens)" stroke="url(#${uid}-metal)" stroke-width="9" stroke-linejoin="round"/>` +
      `<path d="M604 94 C620 140 610 214 550 244 C490 270 410 244 386 190 C368 150 370 108 400 96 C450 82 540 84 604 94Z" fill="url(#${uid}-lens)" stroke="url(#${uid}-metal)" stroke-width="9" stroke-linejoin="round"/>` +
      `<path d="M314 112 C334 98 366 98 386 112" fill="none" stroke="url(#${uid}-metal)" stroke-width="7" stroke-linecap="round"/><path d="M110 120 C150 108 210 108 250 116" stroke="#fff" stroke-opacity=".3" stroke-width="6" stroke-linecap="round" fill="none"/>` +
      `<path d="M322 200 L326 232 M378 200 L374 232" stroke="${mid}" stroke-width="4" stroke-linecap="round"/><circle cx="326" cy="236" r="6" fill="${lo}" opacity=".5"/><circle cx="374" cy="236" r="6" fill="${lo}" opacity=".5"/>`,
  };
};

export const gloves: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const one = (dx: number, flip: boolean) => {
    const tr = flip ? `translate(${600 - dx} 0) scale(-1 1)` : `translate(${dx} 0)`;
    return `<g transform="${tr}"><path d="M60 330 L60 190 C60 170 84 168 88 190 L90 100 C90 76 120 76 120 100 L122 70 C122 46 152 46 152 70 L154 96 C154 74 184 74 184 98 L184 190 C200 210 212 260 196 330Z M56 190 C30 200 22 230 34 250 C50 270 64 250 62 220" fill="${b}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/><path d="M60 330 L196 330 L196 374 L60 374Z" fill="${shade(b, isDark(b) ? 0.1 : -0.16)}" stroke="${ink}" stroke-width="2.2"/><path d="M100 190 L100 262 M138 190 L138 262" stroke="${ink}" stroke-width="1.6" opacity=".5"/><path d="M66 350 H190" stroke="${thread(b)}" stroke-width="1.4" stroke-dasharray="4 3"/></g>`;
  };
  const grad = `<linearGradient id="${uid}-gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>`;
  const hand = (g: string) => `${g}<path d="M60 330 L60 190 C60 170 84 168 88 190 L90 100 C90 76 120 76 120 100 L122 70 C122 46 152 46 152 70 L154 96 C154 74 184 74 184 98 L184 190 C200 210 212 260 196 330Z" fill="url(#${uid}-gl)"/>`;
  void hand;
  return { w: 640, h: 420, defs: grad, body: one(60, false) + `<g>${one(60, true).replace(/translate\(540 0\) scale\(-1 1\)/, 'translate(580 0) scale(-1 1)')}</g>`.replace(/^<g>|<\/g>$/g, '') };
};

export const bag: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const m = metalOf(look);
  const [, , lo] = METAL[m];
  return make(
    uid,
    look,
    600,
    560,
    {
      solo: true,
      left: 'M80 200 L520 200 L550 500 C550 516 540 520 524 520 L76 520 C60 520 50 516 50 500Z',
      folds: 'M120 260 L110 500 M480 260 L490 500',
      under: `<path d="M190 200 C190 90 230 50 300 50 C370 50 410 90 410 200" fill="none" stroke="${shade(b, -0.1)}" stroke-width="22" stroke-linecap="round"/><path d="M190 200 C190 90 230 50 300 50 C370 50 410 90 410 200" fill="none" stroke="${ink}" stroke-width="2" transform="translate(0 -9)" opacity=".5"/>`,
      over:
        `<path d="M70 200 L530 200 L534 250 L66 250Z" fill="${shade(b, isDark(b) ? 0.07 : -0.08)}" stroke="${ink}" stroke-width="2.2"/>` +
        `<path d="M76 440 H524" stroke="${thread(b)}" stroke-width="1.4" stroke-dasharray="5 4"/>` +
        `<rect x="270" y="240" width="60" height="44" rx="8" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="2"/>` +
        `<rect x="284" y="254" width="32" height="16" rx="4" fill="none" stroke="${lo}" stroke-width="2"/>`,
    },
    metalDefs(uid, m),
  );
};

export const briefcase: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const m = metalOf(look);
  const [, , lo] = METAL[m];
  return make(
    uid,
    look,
    640,
    520,
    {
      solo: true,
      left: 'M50 150 L590 150 C602 150 610 158 610 170 L610 440 C610 452 602 460 590 460 L50 460 C38 460 30 452 30 440 L30 170 C30 158 38 150 50 150Z',
      folds: 'M60 200 L60 440',
      under: `<path d="M240 150 L240 100 C240 80 250 74 270 74 L370 74 C390 74 400 80 400 100 L400 150" fill="none" stroke="${shade(b, -0.1)}" stroke-width="20" stroke-linejoin="round"/>`,
      over:
        `<path d="M30 250 L610 250" stroke="${ink}" stroke-width="2.4"/>` +
        `<path d="M36 238 L604 238" stroke="${thread(b)}" stroke-width="1.4" stroke-dasharray="5 4"/>` +
        `<rect x="150" y="236" width="52" height="40" rx="6" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="2"/><rect x="438" y="236" width="52" height="40" rx="6" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="2"/>` +
        `<rect x="294" y="226" width="52" height="46" rx="6" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="2"/>` +
        `<path d="M46 444 H594" stroke="${thread(b)}" stroke-width="1.4" stroke-dasharray="5 4"/>`,
    },
    metalDefs(uid, m),
  );
};

export const necklace: ArtFn = (look, uid) => {
  const m = metalOf(look.metal ? look : { ...look, metal: 'gold' });
  const [, , lo] = METAL[m];
  return {
    w: 500,
    h: 520,
    defs: metalDefs(uid, m),
    body:
      `<path d="M70 50 C70 340 430 340 430 50" fill="none" stroke="url(#${uid}-metal)" stroke-width="7" stroke-linecap="round" stroke-dasharray="14 2"/>` +
      `<path d="M250 328 L290 380 L250 450 L210 380Z" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="3" stroke-linejoin="round"/><path d="M250 340 L274 378 L250 428 L226 378Z" fill="${look.accent ?? '#FFF'}" opacity=".35"/>`,
  };
};

export const earrings: ArtFn = (look, uid) => {
  const m = metalOf(look.metal ? look : { ...look, metal: 'gold' });
  const [, , lo] = METAL[m];
  const one = (x: number) =>
    `<path d="M${x} 40 C${x - 30} 40 ${x - 30} 100 ${x} 100" fill="none" stroke="url(#${uid}-metal)" stroke-width="5"/><circle cx="${x}" cy="150" r="46" fill="none" stroke="url(#${uid}-metal)" stroke-width="12"/><circle cx="${x}" cy="150" r="46" fill="none" stroke="${lo}" stroke-width="1.5" opacity=".5"/>`;
  return { w: 460, h: 260, defs: metalDefs(uid, m), body: one(130) + one(330) };
};

export const bracelet: ArtFn = (look, uid) => {
  const m = metalOf(look.metal ? look : { ...look, metal: 'gold' });
  const [, , lo] = METAL[m];
  return {
    w: 500,
    h: 420,
    defs: metalDefs(uid, m),
    body:
      `<ellipse cx="250" cy="210" rx="190" ry="160" fill="none" stroke="${lo}" stroke-width="30" opacity=".35"/>` +
      `<ellipse cx="250" cy="210" rx="190" ry="160" fill="none" stroke="url(#${uid}-metal)" stroke-width="26"/>` +
      `<ellipse cx="250" cy="210" rx="190" ry="160" fill="none" stroke="${lo}" stroke-width="2" stroke-dasharray="8 12" opacity=".6"/>` +
      `<rect x="226" y="40" width="48" height="26" rx="8" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="2"/>`,
  };
};

export const ring: ArtFn = (look, uid) => {
  const m = metalOf(look.metal ? look : { ...look, metal: 'gold' });
  const [, , lo] = METAL[m];
  return {
    w: 400,
    h: 400,
    defs: metalDefs(uid, m),
    body: `<circle cx="200" cy="230" r="110" fill="none" stroke="${lo}" stroke-width="30" opacity=".35"/><circle cx="200" cy="230" r="110" fill="none" stroke="url(#${uid}-metal)" stroke-width="26"/><path d="M160 130 L240 130 L260 90 L200 50 L140 90Z" fill="${look.accent ?? '#9DB9D6'}" stroke="${lo}" stroke-width="3" stroke-linejoin="round"/>`,
  };
};

export const cufflinks: ArtFn = (look, uid) => {
  const m = metalOf(look);
  const [, , lo] = METAL[m];
  const one = (x: number) =>
    `<circle cx="${x}" cy="130" r="64" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="3"/><circle cx="${x}" cy="130" r="46" fill="${look.base}" stroke="${lo}" stroke-width="2"/><path d="M${x} 194 L${x} 250" stroke="${lo}" stroke-width="10" stroke-linecap="round"/><rect x="${x - 34}" y="246" width="68" height="18" rx="9" fill="url(#${uid}-metal)" stroke="${lo}" stroke-width="2"/>`;
  return { w: 520, h: 300, defs: metalDefs(uid, m), body: one(140) + one(380) };
};

export const suspenders: ArtFn = (look0, uid) => {
  const look = look0.pattern === 'solid' ? { ...look0, pattern: 'canvas' as const } : look0;
  const b = look.base;
  const ink = edge(b);
  const art = make(uid, look, 600, 760, {
    solo: true,
    left: 'M168 20 L204 20 L292 380 L330 380 L330 400 L270 400 L168 20Z M432 20 L396 20 L308 380 L270 380 L270 400 L330 400 L432 20Z',
    over:
      [168, 396].map((x) => `<rect x="${x - 2}" y="640" width="40" height="70" rx="6" fill="${shade(b, -0.2)}" stroke="${ink}" stroke-width="2"/>`).join('') +
      `<path d="M190 20 L190 -4" stroke="none"/>`,
  });
  return {
    ...art,
    body:
      `<path d="M186 10 L224 10 L296 420 L334 420 L260 700 L226 700 L184 10Z" fill="none"/>` +
      `<g>${[186, 414].map((x, i) => `<path d="M${x} 10 L${i ? x - 90 : x + 90} 700" stroke="${b}" stroke-width="34" stroke-linecap="butt"/><path d="M${x} 10 L${i ? x - 90 : x + 90} 700" stroke="${ink}" stroke-width="2" transform="translate(-17 0)" opacity=".6"/><path d="M${x} 10 L${i ? x - 90 : x + 90} 700" stroke="${ink}" stroke-width="2" transform="translate(17 0)" opacity=".6"/>`).join('')}</g>` +
      `<g>${[276, 324].map((x) => `<rect x="${x - 22}" y="660" width="44" height="62" rx="6" fill="${shade(b, -0.25)}" stroke="${ink}" stroke-width="2"/><rect x="${x - 12}" y="672" width="24" height="14" rx="3" fill="#C9CDD3" stroke="#6D737C"/>`).join('')}</g>`,
  };
};

export const socks: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const l: Look = { ...look, pattern: look.pattern === 'solid' ? 'knit' : look.pattern };
  const one = 'M96 40 L230 40 L226 300 C226 330 300 350 340 390 C380 432 360 470 300 470 C240 470 200 440 150 400 C110 370 94 340 96 300Z';
  return make(uid, l, 440, 520, {
    solo: true,
    left: one,
    folds: 'M130 120 L130 300',
    over:
      `<path d="M96 40 L230 40 L229 100 L95 100Z" fill="${shade(b, isDark(b) ? 0.12 : -0.14)}" stroke="${ink}" stroke-width="2.2"/>` +
      `<path d="M96 56 H230 M96 70 H230 M96 84 H230" stroke="${ink}" stroke-width="1" opacity=".35"/>` +
      `<path d="M236 330 C300 350 350 400 350 440 C350 470 300 470 270 456 C250 430 230 380 236 330Z" fill="${shade(b, -0.15)}" opacity=".35"/>` +
      `<path d="M100 296 C108 340 150 380 200 420 C240 454 300 470 350 448" fill="none" stroke="${shade(b, isDark(b) ? 0.2 : -0.2)}" stroke-width="10" opacity=".6"/>`,
  });
};
