import { type Art, type ArtFn, type Look, body, edge, isDark, shade, thread } from './core';

const make = (uid: string, look: Look, w: number, h: number, spec: Parameters<typeof body>[2], sy = 1): Art => {
  const b = body(uid, look, { solo: true, ...spec });
  // Low shoes are stretched a little taller so they read as shoes, not slippers.
  return { w, h, defs: b.defs, body: sy === 1 ? b.body : `<g transform="translate(0 ${376 * (1 - sy)}) scale(1 ${sy})">${b.body}</g>` };
};

const leather = (look: Look): Look => ({ ...look, pattern: look.pattern === 'solid' ? 'leather' : look.pattern });

const sole = (color: string, d: string, heel?: string) =>
  `<path d="${d}" fill="${color}" stroke="${shade(color, -0.5)}" stroke-width="2.2" stroke-linejoin="round"/>` +
  (heel ? `<path d="${heel}" fill="${shade(color, -0.1)}" stroke="${shade(color, -0.5)}" stroke-width="2.2" stroke-linejoin="round"/>` : '');

const SOLE_D = 'M64 352 L640 352 C660 352 664 372 646 376 L82 376 C66 376 58 362 64 352Z';
const HEEL_D = 'M64 370 L66 392 L196 392 L202 376Z';

const eyelets = (pts: [number, number][], c: string) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${c}" stroke="#222" stroke-width=".8"/>`).join('');

const laces = (n: number, x0: number, y0: number, dx: number, dy: number, lace: string, len = 34) =>
  Array.from({ length: n }, (_, i) => {
    const x = x0 + i * dx;
    const y = y0 + i * dy;
    return `<path d="M${x} ${y} L${x + len * 0.6} ${y - len * 0.5} M${x + len * 0.6} ${y} L${x} ${y - len * 0.5}" stroke="${lace}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`;
  }).join('');

const perf = (path: string, c: string) => `<path d="${path}" fill="none" stroke="${c}" stroke-width="2.4" stroke-dasharray="1.2 6" stroke-linecap="round"/>`;

const OX_LEFT =
  'M70 352 L66 252 C64 214 76 190 100 182 L150 178 C190 172 214 186 238 204 L262 220 C330 244 420 258 500 280 C570 300 640 312 652 340 C656 352 642 356 630 356 Z';

const dressShoe = (kind: 'oxford' | 'derby' | 'brogue' | 'monk' | 'loafer'): ArtFn => (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const th = thread(b);
  const soleC = look.accent ?? (isDark(b) ? '#2A2623' : '#3B2A1E');
  const lace = isDark(b) ? '#3a3a3a' : shade(b, -0.35);
  let over = '';
  if (kind === 'oxford' || kind === 'brogue' || kind === 'derby') {
    over +=
      `<path d="M238 204 L262 220 C300 232 340 242 380 250 L360 224 C320 212 280 200 250 190Z" fill="${shade(b, isDark(b) ? 0.07 : -0.07)}" stroke="${ink}" stroke-width="2"/>` +
      laces(5, 250, 224, 26, 7, lace) +
      eyelets([[246, 214], [272, 221], [298, 228], [324, 235], [350, 242]], '#999');
    if (kind !== 'derby') over += `<path d="M470 276 C500 300 506 332 498 356" fill="none" stroke="${ink}" stroke-width="2"/>` + `<path d="M396 256 C440 266 480 276 500 282" fill="none" stroke="${ink}" stroke-width="1.6" opacity=".7"/>`;
    if (kind === 'brogue') over += perf('M478 282 C506 306 512 336 504 354 M400 262 C440 272 476 282 496 288', th) + perf('M92 330 C150 316 200 306 244 296', th);
    if (kind === 'derby') over += `<path d="M250 190 L300 214 M372 226 C420 238 470 250 500 266" fill="none" stroke="${ink}" stroke-width="1.6"/>`;
    over += `<path d="M70 300 C100 292 130 296 150 308 C170 330 150 346 140 352" fill="none" stroke="${ink}" stroke-width="2"/>`;
  }
  if (kind === 'monk') {
    over +=
      `<path d="M238 204 C300 232 380 252 450 262 L456 276 C390 270 300 250 244 224Z" fill="${shade(b, isDark(b) ? 0.07 : -0.07)}" stroke="${ink}" stroke-width="2"/>` +
      [0, 1].map((i) => `<rect x="${300 + i * 74}" y="${230 + i * 20}" width="42" height="20" rx="4" fill="${shade(b, isDark(b) ? 0.08 : -0.1)}" stroke="${ink}" stroke-width="1.8" transform="rotate(14 ${321 + i * 74} ${240 + i * 20})"/><rect x="${312 + i * 74}" y="${234 + i * 20}" width="16" height="12" rx="2" fill="#C9CDD3" stroke="#6D737C" stroke-width="1.4" transform="rotate(14 ${321 + i * 74} ${240 + i * 20})"/>`).join('') +
      `<path d="M470 276 C500 300 506 332 498 356" fill="none" stroke="${ink}" stroke-width="2"/>`;
  }
  if (kind === 'loafer') {
    over +=
      `<path d="M238 204 C300 236 360 250 392 262 C420 272 440 282 450 296 L300 300 C270 280 250 240 238 204Z" fill="${shade(b, isDark(b) ? 0.07 : -0.07)}" stroke="${ink}" stroke-width="2" opacity="0"/>` +
      `<path d="M248 216 C300 244 346 250 392 258 C420 266 440 274 452 292" fill="none" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M300 244 C308 262 340 268 372 262 L372 248 C340 252 316 246 300 232Z" fill="${shade(b, isDark(b) ? 0.1 : -0.08)}" stroke="${ink}" stroke-width="2"/>` +
      `<rect x="324" y="248" width="32" height="8" rx="4" fill="${shade(b, -0.5)}"/>` +
      `<path d="M70 300 C100 292 130 296 150 308 C170 330 150 346 140 352" fill="none" stroke="${ink}" stroke-width="2"/>`;
  }
  const left = kind === 'loafer'
    ? 'M70 352 L66 262 C64 226 80 204 108 198 C150 192 190 196 232 206 C300 232 346 238 420 266 C520 296 636 312 652 342 C656 354 642 356 630 356 Z'
    : OX_LEFT;
  return make(uid, look, 700, 420, {
    left,
    folds: 'M110 330 C220 300 420 320 600 340',
    under: sole(soleC, SOLE_D, HEEL_D),
    over,
    lightStrength: 1.3,
    stitch: 'M84 342 L628 344',
  }, 1.32);
};

export const oxford = dressShoe('oxford');
export const derby = dressShoe('derby');
export const brogue = dressShoe('brogue');
export const monk = dressShoe('monk');
export const loafer = dressShoe('loafer');

export const chelsea: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const soleC = look.accent ?? '#2A2623';
  const left = 'M74 352 L72 60 C72 44 82 38 96 38 L224 38 C234 40 238 48 238 62 L240 188 C250 220 300 234 360 252 C440 276 560 292 632 320 C660 332 660 352 636 356 Z';
  return make(uid, look, 700, 420, {
    left,
    folds: 'M120 300 C220 280 420 300 600 330',
    under: sole(soleC, SOLE_D, 'M64 370 L66 392 L200 392 L206 376Z'),
    over:
      `<path d="M76 130 C120 150 190 150 238 126 L238 214 C190 236 120 226 76 190Z" fill="${shade(b, -0.5)}" opacity=".55"/>` +
      `<path d="M76 130 C120 150 190 150 238 126 M76 190 C120 226 190 236 238 214" fill="none" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M96 40 C104 18 124 16 132 40" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M470 290 C500 310 506 336 498 356" fill="none" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M74 52 L238 52" stroke="${thread(b)}" stroke-width="1.4" stroke-dasharray="4 3"/>`,
    lightStrength: 1.3,
    stitch: 'M84 342 L628 344',
  });
};

export const workBoot: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const lace = isDark(b) ? '#6a6a6a' : '#2b2b2b';
  const soleC = look.accent ?? '#4A3626';
  const left = 'M74 340 L70 70 C70 54 82 46 98 46 L226 46 C240 48 244 60 244 76 L246 196 C256 226 300 238 360 256 C440 278 560 290 624 316 C652 328 652 348 632 352 L74 352Z';
  return make(uid, look, 700, 420, {
    left,
    folds: 'M110 300 C220 280 420 300 600 330',
    under: sole(soleC, 'M62 346 L640 346 C664 346 668 376 646 380 L80 380 C62 380 54 358 62 346Z', 'M62 372 L64 396 L200 396 L206 380Z'),
    over:
      `<path d="M240 60 L246 196 C256 226 300 238 360 256 L330 220 C310 200 290 190 268 180 L262 60Z" fill="${shade(b, isDark(b) ? 0.08 : -0.1)}" stroke="${ink}" stroke-width="2"/>` +
      laces(7, 250, 96, 0, 18, lace, 0).replace(/./, '.') +
      Array.from({ length: 7 }, (_, i) => `<path d="M${248 + i * 3} ${84 + i * 18} L${272 + i * 6} ${72 + i * 18} M${272 + i * 6} ${84 + i * 18} L${248 + i * 3} ${72 + i * 18}" stroke="${lace}" stroke-width="3.2" stroke-linecap="round" fill="none"/>`).join('') +
      eyelets(Array.from({ length: 7 }, (_, i) => [248 + i * 3, 84 + i * 18] as [number, number]), '#c9a24b') +
      `<path d="M474 290 C504 310 510 336 500 352" fill="none" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M70 280 C110 272 150 280 170 296" fill="none" stroke="${ink}" stroke-width="2"/>`,
    lightStrength: 1.3,
    stitch: 'M84 338 L628 340',
  });
};

export const sneaker: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const soleC = look.accent ?? (isDark(b) ? '#EDEAE2' : '#F4F2EC');
  const left = 'M74 330 L72 212 C72 188 86 176 106 176 L156 174 C186 170 208 186 232 204 L262 220 C320 240 400 250 470 272 C540 292 618 304 640 330 L640 340 L74 340Z';
  const over =
    `<path d="M232 204 L262 220 C300 232 340 240 372 248 L350 222 C320 212 284 202 252 190Z" fill="${shade(b, isDark(b) ? 0.1 : -0.08)}" stroke="${ink}" stroke-width="2"/>` +
    laces(4, 252, 220, 28, 7, isDark(b) ? '#ddd' : shade(b, -0.3), 30) +
    `<path d="M84 250 C130 240 190 250 230 290 L240 338 L76 338Z" fill="${shade(b, isDark(b) ? 0.1 : -0.06)}" stroke="${ink}" stroke-width="1.8" opacity=".9"/>` +
    `<path d="M392 252 C430 262 462 276 480 336" fill="none" stroke="${ink}" stroke-width="1.8"/>` +
    `<path d="M96 196 C130 204 160 200 176 190" fill="none" stroke="${ink}" stroke-width="1.6" opacity=".6"/>`;
  return make(uid, look, 700, 420, {
    left,
    folds: 'M110 310 C220 290 420 300 600 322',
    under:
      `<path d="M64 336 L646 336 C664 336 668 366 646 372 L84 372 C66 372 56 350 64 336Z" fill="${soleC}" stroke="${shade(soleC, -0.45)}" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M72 352 L640 352" stroke="${shade(soleC, -0.25)}" stroke-width="2" fill="none"/>`,
    over,
    lightStrength: 1.2,
    stitch: 'M84 328 L630 330',
  }, 1.3);
};

export const sandal: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const soleC = look.accent ?? '#C9B08A';
  const left = 'M96 332 C250 312 440 312 600 330 L600 344 L96 344Z';
  return make(uid, look, 700, 420, {
    left,
    folds: '',
    under: `<path d="M70 344 C90 330 280 316 480 318 C610 320 664 334 652 358 C640 376 90 376 70 344Z" fill="${soleC}" stroke="${shade(soleC, -0.5)}" stroke-width="2.2"/>`,
    over:
      `<path d="M130 330 C170 250 250 230 330 318" fill="none" stroke="${b}" stroke-width="22" stroke-linecap="round"/><path d="M130 330 C170 250 250 230 330 318" fill="none" stroke="${ink}" stroke-width="2" transform="translate(0 -11)"/>` +
      `<path d="M380 322 C430 270 520 270 590 326" fill="none" stroke="${b}" stroke-width="22" stroke-linecap="round"/>` +
      `<circle cx="132" cy="326" r="7" fill="#C9CDD3" stroke="#6D737C"/>`,
  });
};

export const heel: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const left = 'M108 170 C108 150 120 142 138 142 L196 150 C214 152 220 166 230 190 C262 252 360 296 470 310 C540 318 604 328 622 346 C628 354 620 360 606 360 C540 358 470 352 400 346 C330 340 270 322 220 290 L168 270 L140 376 L116 376 L114 266 C106 230 108 200 108 170Z';
  return make(uid, look, 700, 420, {
    left,
    folds: 'M200 200 C240 260 360 300 500 322',
    over: `<path d="M112 176 C150 190 190 186 210 172" fill="none" stroke="${ink}" stroke-width="1.8"/><path d="M116 376 H140" stroke="${ink}" stroke-width="4"/>`,
    lightStrength: 1.4,
  });
};

export const pump: ArtFn = (look, uid) => heel(look, uid);

export const flat: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const left = 'M84 336 C80 300 96 276 128 276 C200 270 280 284 340 296 C440 310 560 306 628 330 C650 340 646 352 628 352 L90 352Z';
  return make(uid, look, 700, 420, {
    left,
    under: `<path d="M80 346 L636 346 C652 346 654 364 636 366 L92 366 C78 366 72 354 80 346Z" fill="${shade(b, -0.5)}" stroke="${ink}" stroke-width="2"/>`,
    over:
      `<path d="M130 278 C210 270 280 290 340 298" fill="none" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M360 300 C400 290 440 292 470 300 C440 312 396 312 360 300Z" fill="${shade(b, -0.12)}" stroke="${ink}" stroke-width="1.8"/>`,
    lightStrength: 1.3,
  });
};

export const ankleBoot: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const left = 'M96 352 L94 110 C94 96 104 90 118 90 L214 90 C228 92 232 100 232 114 L236 210 C244 236 290 248 350 262 C430 282 540 294 616 320 C644 330 644 352 622 356 L96 356Z';
  return make(uid, look, 700, 420, {
    left,
    folds: 'M120 320 C230 296 420 310 590 336',
    under:
      `<path d="M84 352 L628 352 C652 352 656 376 634 380 L104 380 C86 380 78 364 84 352Z" fill="#2A2623" stroke="#111" stroke-width="2"/><path d="M84 372 L86 396 L170 396 L176 380Z" fill="#332E2A" stroke="#111" stroke-width="2"/>`,
    over: `<path d="M158 90 L158 330" stroke="#B9BEC6" stroke-width="3.4"/><path d="M158 90 L158 330" stroke="${ink}" stroke-width="1.1" stroke-dasharray="2.4 2.4"/><rect x="150" y="86" width="16" height="22" rx="3" fill="#C9CDD3" stroke="#6D737C"/>`,
    lightStrength: 1.3,
  });
};
