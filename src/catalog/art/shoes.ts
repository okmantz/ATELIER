import { type Art, type ArtFn, type Look, body, edge, isDark, shade, thread } from './core';

/** y0 crops the empty space above low shoes so they fill their card. */
const make = (uid: string, look: Look, w: number, h: number, spec: Parameters<typeof body>[2], y0 = 0): Art => {
  const b = body(uid, look, { solo: true, ...spec });
  return { w, h, defs: b.defs, body: y0 ? `<g transform="translate(0 ${-y0})">${b.body}</g>` : b.body };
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


// ---------------------------------------------------------------------------------------------
// Side-profile shoes, toe to the right. 700 wide; ground line y = 414.
// ---------------------------------------------------------------------------------------------

const SOLE_LOW = 'M82 372 L650 372 C670 374 672 396 650 402 L108 402 C86 402 76 390 82 372Z';
const HEEL_LOW = 'M84 394 L88 414 L216 414 L224 400Z';

const LOW_UPPER =
  'M92 374 C86 330 86 272 98 228 C104 206 126 198 152 202 C178 208 198 228 224 236 L250 214 C292 226 342 244 394 258 C472 280 562 292 616 320 C648 338 656 360 646 374Z';

const dressShoe = (kind: 'oxford' | 'derby' | 'brogue' | 'monk' | 'loafer'): ArtFn => (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const th = thread(b);
  const soleC = look.accent ?? (isDark(b) ? '#241F1C' : '#3B2A1E');
  const lace = isDark(b) ? '#3a3a3a' : shade(b, -0.35);
  const panel = shade(b, isDark(b) ? 0.07 : -0.08);
  let over = `<path d="M120 250 C200 244 330 268 520 306" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="9" stroke-linecap="round" filter="url(#${uid}-soft)"/>` +
    `<path d="M96 300 C128 296 160 306 172 330 C176 350 170 366 164 374" fill="none" stroke="${ink}" stroke-width="2"/>`;
  let upper = LOW_UPPER;
  const capSeam = 'M508 288 C532 314 538 346 532 374';
  const throat = (n: number) => Array.from({ length: n }, (_, i): [number, number] => [262 + i * 26, 226 + i * 8]);
  if (kind === 'oxford' || kind === 'brogue') {
    over +=
      `<path d="M224 236 L250 214 L404 262 C390 272 370 270 350 266 C310 256 270 246 246 242Z" fill="${panel}" stroke="${ink}" stroke-width="2"/>` +
      laces(5, 262, 232, 26, 8, lace, 30) + eyelets(throat(5), '#a9a9a9') +
      `<path d="M394 258 C420 266 470 276 508 288" fill="none" stroke="${ink}" stroke-width="1.8"/>` +
      `<path d="${capSeam}" fill="none" stroke="${ink}" stroke-width="2"/>`;
    if (kind === 'brogue') over += perf('M392 266 C430 274 474 282 506 294 M512 294 C532 318 538 348 532 372', th) + perf('M104 326 C136 318 170 322 184 346', th);
  }
  if (kind === 'derby') {
    over +=
      `<path d="M224 236 L250 214 L330 240 C316 262 280 258 246 246Z" fill="${panel}" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M250 214 L404 262 L372 270 L330 240Z" fill="${shade(b, isDark(b) ? 0.12 : -0.14)}" stroke="${ink}" stroke-width="1.8"/>` +
      laces(4, 276, 228, 28, 9, lace, 28) + eyelets(throat(4).map(([x, y]) => [x + 10, y + 2] as [number, number]), '#a9a9a9') +
      `<path d="M400 262 C440 270 480 282 508 290 C530 316 538 346 532 374" fill="none" stroke="${ink}" stroke-width="1.8"/>`;
  }
  if (kind === 'monk') {
    over +=
      `<path d="M224 236 L250 214 L404 262 C390 272 370 270 350 266 C310 256 270 246 246 242Z" fill="${panel}" stroke="${ink}" stroke-width="2"/>` +
      [0, 1].map((i) => {
        const x = 300 + i * 70; const y = 238 + i * 22;
        return `<g transform="rotate(16 ${x} ${y})"><rect x="${x - 22}" y="${y - 9}" width="46" height="19" rx="4" fill="${shade(b, isDark(b) ? 0.1 : -0.1)}" stroke="${ink}" stroke-width="1.8"/><rect x="${x - 7}" y="${y - 6}" width="15" height="13" rx="2" fill="#D9DCE1" stroke="#6D737C" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="1.6" fill="#6D737C"/></g>`;
      }).join('') +
      `<path d="${capSeam}" fill="none" stroke="${ink}" stroke-width="2"/>`;
  }
  if (kind === 'loafer') {
    upper = 'M92 374 C86 330 86 280 98 246 C106 224 128 214 154 218 C190 224 224 236 262 244 C330 256 392 262 440 278 C520 296 590 304 628 328 C652 344 656 362 646 374Z';
    over =
      `<path d="M96 316 C128 308 160 316 172 340 C176 354 172 366 166 374" fill="none" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M262 244 C300 270 360 276 420 272 C436 270 444 268 448 280 C410 290 340 292 290 280 C274 270 266 258 262 244Z" fill="${panel}" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M330 254 L334 280 M392 258 L394 276" stroke="${ink}" stroke-width="1.4" opacity=".7"/>` +
      `<path d="M318 262 C340 266 372 266 398 262 L398 272 C372 278 340 278 318 272Z" fill="${shade(b, -0.35)}" stroke="${ink}" stroke-width="1.6"/>` +
      `<rect x="344" y="262" width="26" height="12" rx="3" fill="#C9A24B" stroke="#7C5F20" stroke-width="1.4"/>` +
      perf('M270 262 C320 284 380 292 440 288', th);
  }
  return make(uid, look, 700, 250, {
    left: upper,
    folds: 'M110 340 C220 316 420 336 600 350',
    under: sole(soleC, SOLE_LOW, HEEL_LOW),
    over,
    lightStrength: 1.3,
    stitch: 'M96 362 C240 356 480 360 640 362',
  }, 180);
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
  const soleC = look.accent ?? '#241F1C';
  const upper = 'M94 374 C90 300 90 170 96 94 C98 82 108 76 122 76 L230 76 C242 78 246 88 246 102 C248 172 244 204 256 226 C276 252 332 262 394 278 C472 296 562 306 616 330 C646 344 656 362 646 374Z';
  return make(uid, look, 700, 350, {
    left: upper,
    folds: 'M120 340 C230 318 420 336 600 352',
    under: sole(soleC, SOLE_LOW, HEEL_LOW),
    over:
      `<path d="M116 100 L116 300 M200 292 C300 296 460 316 590 336" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="9" stroke-linecap="round" filter="url(#${uid}-soft)"/>` +
    `<path d="M96 150 C140 172 200 170 246 142 L246 224 C200 250 140 236 96 204Z" fill="#2c2c2e" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M96 160 C140 182 200 180 246 152 M96 176 C140 198 200 196 246 168 M96 192 C140 214 200 212 246 184" stroke="#4a4a4e" stroke-width="1.4" fill="none"/>` +
      `<path d="M104 78 C112 40 140 38 148 78" fill="none" stroke="${shade(b, isDark(b) ? 0.22 : -0.4)}" stroke-width="7" stroke-linecap="round"/>` +
      `<path d="M258 228 C300 246 350 256 394 278" fill="none" stroke="${ink}" stroke-width="1.8"/>` +
      `<path d="M96 300 C128 296 160 306 172 330 C176 350 170 366 164 374" fill="none" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M510 296 C534 320 540 350 534 374" fill="none" stroke="${ink}" stroke-width="1.8"/>`,
    lightStrength: 1.3,
    stitch: 'M96 364 C240 358 480 362 640 364',
  }, 36);
};

export const workBoot: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const lace = isDark(b) ? '#7a7a7a' : '#2b2b2b';
  const soleC = look.accent ?? '#4A3626';
  const upper = 'M94 374 C90 300 90 190 96 128 C98 116 108 110 122 110 L236 110 C248 112 252 122 252 136 C254 190 252 210 262 230 C282 254 336 264 394 280 C472 298 562 308 616 332 C646 346 656 364 646 374Z';
  const eyes = Array.from({ length: 6 }, (_, i): [number, number] => [262 + i * 3, 138 + i * 18]);
  return make(uid, look, 700, 330, {
    left: upper,
    folds: 'M120 340 C230 318 420 336 600 352',
    under:
      `<path d="M80 370 L652 370 C674 372 676 398 652 404 L108 404 C84 404 74 388 80 370Z" fill="${soleC}" stroke="${shade(soleC, -0.5)}" stroke-width="2.2"/>` +
      Array.from({ length: 16 }, (_, i) => `<path d="M${112 + i * 34} 404 L${116 + i * 34} 394" stroke="${shade(soleC, -0.55)}" stroke-width="3"/>`).join('') +
      `<path d="M84 394 L88 418 L224 418 L232 404Z" fill="${shade(soleC, -0.1)}" stroke="${shade(soleC, -0.5)}" stroke-width="2.2"/>`,
    over:
      `<path d="M116 140 L116 300 M210 290 C320 300 470 316 590 338" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="9" stroke-linecap="round" filter="url(#${uid}-soft)"/>` +
    `<path d="M252 136 C254 190 252 210 262 230 C282 254 336 264 394 280 L346 238 C316 214 290 200 270 190 L268 136Z" fill="${shade(b, isDark(b) ? 0.08 : -0.1)}" stroke="${ink}" stroke-width="2"/>` +
      eyes.map(([x, y]) => `<path d="M${x - 2} ${y} L${x + 26} ${y - 10} M${x + 26} ${y} L${x - 2} ${y - 10}" stroke="${lace}" stroke-width="3.2" stroke-linecap="round" fill="none"/>`).join('') +
      eyelets(eyes, '#c9a24b') +
      `<path d="M510 298 C534 322 540 350 534 374" fill="none" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M96 300 C128 296 160 306 172 330 C176 350 170 366 164 374" fill="none" stroke="${ink}" stroke-width="2"/>`,
    lightStrength: 1.3,
    stitch: 'M96 360 C240 354 480 358 640 360',
  }, 70);
};

export const sneaker: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const soleC = look.accent ?? (isDark(b) ? '#EDEAE2' : '#F6F4EE');
  const upper = 'M92 372 C88 330 90 276 100 242 C106 222 124 216 146 220 C170 226 190 240 214 246 L246 222 C290 234 340 250 392 264 C470 284 566 298 622 328 C648 344 650 364 642 372Z';
  return make(uid, look, 700, 250, {
    left: upper,
    folds: 'M110 340 C220 320 420 332 600 348',
    under:
      `<path d="M80 366 L654 366 C676 368 678 394 654 402 L106 402 C84 402 74 386 80 366Z" fill="${soleC}" stroke="${shade(soleC, -0.4)}" stroke-width="2.2"/>` +
      `<path d="M84 384 L664 384" stroke="${shade(soleC, -0.18)}" stroke-width="2" fill="none"/>` +
      `<path d="M84 394 L88 410 L216 410 L222 398Z" fill="${shade(soleC, -0.08)}" stroke="${shade(soleC, -0.4)}" stroke-width="2.2"/>`,
    over:
      `<path d="M214 246 L246 222 L392 264 C378 274 354 272 336 268 C296 258 252 252 226 250Z" fill="${shade(b, isDark(b) ? 0.1 : -0.08)}" stroke="${ink}" stroke-width="2"/>` +
      laces(4, 256, 236, 28, 9, isDark(b) ? '#e6e6e6' : shade(b, -0.28), 28) + eyelets(Array.from({ length: 4 }, (_, i): [number, number] => [262 + i * 28, 232 + i * 9]), '#9a9a9a') +
      `<path d="M96 290 C140 286 190 304 228 336 L236 366 L92 366Z" fill="${shade(b, isDark(b) ? 0.1 : -0.07)}" stroke="${ink}" stroke-width="1.8"/>` +
      `<path d="M560 304 C610 320 640 342 644 370 L556 370 C566 346 566 326 560 304Z" fill="${shade(b, isDark(b) ? 0.1 : -0.06)}" stroke="${ink}" stroke-width="1.8"/>` +
      `<path d="M104 226 C130 234 156 230 172 220" fill="none" stroke="${ink}" stroke-width="1.6" opacity=".6"/>`,
    lightStrength: 1.2,
    stitch: 'M98 356 C240 350 480 354 636 356',
  }, 180);
};

export const sandal: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const soleC = look.accent ?? '#C9B08A';
  const strap = (d: string) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="27" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${b}" stroke-width="23" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="5" stroke-linecap="round" transform="translate(0 -5)"/>`;
  return make(uid, look, 700, 230, {
    left: 'M90 392 C200 382 420 384 640 400 L640 408 L90 408Z',
    under:
      `<path d="M78 396 C98 384 280 378 480 382 C620 384 676 398 664 420 C652 438 94 440 78 396Z" fill="${soleC}" stroke="${shade(soleC, -0.5)}" stroke-width="2.2"/>` +
      `<path d="M92 416 C240 424 480 426 650 414" stroke="${shade(soleC, -0.3)}" stroke-width="2" fill="none"/>`,
    over:
      strap('M360 392 C400 330 480 318 560 394') + strap('M148 392 C170 330 230 318 266 394') +
      `<circle cx="254" cy="372" r="8" fill="#D9DCE1" stroke="#6D737C" stroke-width="1.6"/>`,
    lightStrength: 1.1,
  }, 300);
};

const heelBody = (kind: 'pump' | 'block'): ArtFn => (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const stiletto = kind === 'pump';
  const tipL = stiletto ? 124 : 112;
  const tipR = stiletto ? 148 : 196;
  const upper =
    `M104 238 C112 220 134 214 152 222 C176 232 190 262 218 290 C270 326 350 332 430 350 C500 366 580 382 624 408 C634 418 628 424 616 424 L470 424 C400 422 300 392 236 346 L190 330 L${tipR} 424 L${tipL} 424 L112 340 C102 300 100 262 104 238Z`;
  return make(uid, look, 700, 230, {
    left: upper,
    folds: 'M200 300 C260 350 360 370 480 392',
    under: '',
    over:
      `<path d="M108 252 C140 262 176 256 196 240" fill="none" stroke="${ink}" stroke-width="1.8"/>` +
      `<path d="M470 424 C420 420 330 396 262 350" fill="none" stroke="${shade(b, -0.5)}" stroke-width="3"/>` +
      (kind === 'block'
        ? `<path d="M116 280 C156 292 200 300 232 316" fill="none" stroke="${b}" stroke-width="20" stroke-linecap="round"/><path d="M116 280 C156 292 200 300 232 316" fill="none" stroke="#fff" stroke-opacity=".15" stroke-width="5" stroke-linecap="round" transform="translate(0 -5)"/><rect x="168" y="282" width="18" height="16" rx="3" fill="#D9DCE1" stroke="#6D737C" stroke-width="1.5" transform="rotate(20 177 290)"/>`
        : `<path d="M${tipL} 424 H${tipR}" stroke="#111" stroke-width="5"/>`),
    lightStrength: 1.4,
  }, 190);
};

export const heel: ArtFn = heelBody('block');
export const pump: ArtFn = heelBody('pump');

export const flat: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  return make(uid, look, 700, 190, {
    left: 'M94 410 C90 380 106 364 136 366 C190 370 236 388 290 392 C390 400 520 394 606 408 C634 414 634 424 614 426 L102 426Z',
    under: `<path d="M86 418 L626 418 C646 418 650 434 628 436 L98 436 C82 436 78 426 86 418Z" fill="${shade(b, -0.5)}" stroke="${ink}" stroke-width="2"/>`,
    over:
      `<path d="M136 368 C210 366 282 392 340 394" fill="none" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M372 392 C404 380 440 380 470 392 C440 406 400 406 372 392Z" fill="${shade(b, -0.12)}" stroke="${ink}" stroke-width="1.8"/>`,
    lightStrength: 1.3,
  }, 340);
};

export const ankleBoot: ArtFn = (look0, uid) => {
  const look = leather(look0);
  const b = look.base;
  const ink = edge(b);
  const upper = 'M96 374 C92 300 92 218 98 168 C100 156 110 150 124 150 L226 150 C238 152 242 162 242 176 L246 224 C258 248 312 260 372 274 C450 292 548 304 618 330 C646 342 656 362 646 374Z';
  return make(uid, look, 700, 290, {
    left: upper,
    folds: 'M120 340 C230 318 420 336 600 352',
    under:
      `<path d="M82 370 L652 370 C672 372 674 396 652 402 L108 402 C86 402 76 388 82 370Z" fill="#241F1C" stroke="#111" stroke-width="2"/>` +
      `<path d="M84 392 L90 420 L190 420 L198 402Z" fill="#2c2623" stroke="#111" stroke-width="2"/>`,
    over:
      `<path d="M118 180 L118 330 M210 300 C320 306 470 318 590 338" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="9" stroke-linecap="round" filter="url(#${uid}-soft)"/>` +
    `<path d="M160 152 L162 360" stroke="#C9CDD3" stroke-width="4"/><path d="M160 152 L162 360" stroke="${ink}" stroke-width="1.2" stroke-dasharray="2.4 2.4"/><rect x="152" y="146" width="18" height="24" rx="3" fill="#D9DCE1" stroke="#6D737C" stroke-width="1.5"/>` +
      `<path d="M246 226 C290 244 340 256 372 274" fill="none" stroke="${ink}" stroke-width="1.8"/>` +
      `<path d="M510 298 C534 322 540 350 534 374" fill="none" stroke="${ink}" stroke-width="1.8"/>`,
    lightStrength: 1.3,
    stitch: 'M98 362 C240 356 480 360 640 362',
  }, 120);
};
