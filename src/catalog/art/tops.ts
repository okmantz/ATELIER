import { type Art, type ArtFn, type Look, body, both, button, edge, f, isDark, shade, thread } from './core';

const make = (uid: string, look: Look, w: number, h: number, spec: Parameters<typeof body>[2], extraDefs = ''): Art => {
  const b = body(uid, look, spec);
  return { w, h, defs: b.defs + extraDefs, body: b.body };
};

/** Ribbed band pattern used for knit cuffs, hems and collars. */
const ribDefs = (uid: string, base: string) =>
  `<pattern id="${uid}-rib" patternUnits="userSpaceOnUse" width="7" height="7"><rect width="7" height="7" fill="${base}"/><rect width="3" height="7" fill="${shade(base, isDark(base) ? 0.14 : -0.16)}"/></pattern>`;

const ribBand = (uid: string, d: string, base: string) => `<path d="${d}" fill="url(#${uid}-rib)" stroke="${edge(base)}" stroke-width="2.2" stroke-linejoin="round"/>`;

const NECK_BACK = (base: string, d: string) => `<path d="${d}" fill="${shade(base, -0.42)}" stroke="${edge(base)}" stroke-width="2"/>`;

// ---------------------------------------------------------------------------------------------

export const tee: ArtFn = (look, uid) => {
  const b = look.base;
  const left = 'M300 120 C272 120 250 102 240 62 L152 88 L38 174 L78 240 L150 198 C152 300 146 450 150 598 L300 598';
  return make(uid, look, 600, 650, {
    left,
    folds: 'M176 250 C186 340 178 440 184 540 M104 190 L 84 214',
    seams: 'M152 88 C172 122 168 162 150 198',
    stitch: 'M158 584 L300 584 M47 168 L87 234',
    over:
      NECK_BACK(b, 'M240 62 C256 46 344 46 360 62 C350 104 328 120 300 120 C272 120 250 104 240 62Z') +
      `<path d="M240 62 C250 102 272 120 300 120 C328 120 350 102 360 62" fill="none" stroke="${shade(b, isDark(b) ? 0.1 : -0.1)}" stroke-width="11" stroke-linecap="round"/>` +
      `<path d="M240 62 C250 102 272 120 300 120 C328 120 350 102 360 62" fill="none" stroke="${edge(b)}" stroke-width="2"/>`,
  });
};

export const tank: ArtFn = (look, uid) => {
  const b = look.base;
  const left = 'M300 168 C262 168 238 130 232 60 L206 60 C204 120 190 150 160 176 C164 300 150 450 154 598 L300 598';
  return make(uid, look, 600, 650, {
    left,
    folds: 'M180 260 C190 360 182 460 188 548',
    stitch: 'M160 584 L300 584',
    over: NECK_BACK(b, 'M232 60 C250 44 350 44 368 60 C356 128 332 168 300 168 C268 168 244 128 232 60Z') + `<path d="M232 60 C238 130 262 168 300 168 C338 168 362 130 368 60" fill="none" stroke="${edge(b)}" stroke-width="2"/>`,
  });
};

export const polo: ArtFn = (look, uid) => {
  const b = look.base;
  const left = 'M300 100 L262 100 C250 86 246 72 240 62 L152 88 L38 174 L78 240 L150 198 C152 300 146 450 150 598 L300 598';
  const flap = 'M242 56 C232 70 212 94 204 112 L262 140 L298 108 Z';
  const collarFill = shade(b, isDark(b) ? 0.07 : 0.06);
  return make(uid, look, 600, 650, {
    left,
    folds: 'M176 260 C186 350 178 450 184 548',
    seams: 'M152 88 C172 122 168 162 150 198',
    stitch: 'M158 584 L300 584 M47 168 L87 234',
    over:
      `<path d="M242 62 C262 40 338 40 358 62 L350 78 C330 62 270 62 250 78Z" fill="${shade(b, -0.32)}" stroke="${edge(b)}" stroke-width="2"/>` +
      `<rect x="284" y="100" width="32" height="150" fill="${shade(b, isDark(b) ? 0.08 : -0.04)}" stroke="${edge(b)}" stroke-width="2"/>` +
      `<path d="M300 100 V250" stroke="${edge(b)}" stroke-width="1.8"/>` +
      both(`<path d="${flap}" fill="${collarFill}" stroke="${edge(b)}" stroke-width="2.2" stroke-linejoin="round"/><path d="M247 66 C238 80 224 98 218 112" fill="none" stroke="${thread(b)}" stroke-width="1.5" stroke-dasharray="4 3"/>`) +
      button(300, 134, b, 6.5) +
      button(300, 176, b, 6.5) +
      button(300, 218, b, 6.5),
  });
};

export const henley: ArtFn = (look, uid) => {
  const b = look.base;
  const left = 'M300 118 C272 118 250 100 240 62 L158 86 C134 96 120 118 112 154 C90 270 68 420 56 540 L124 558 C128 450 140 330 152 250 C154 390 148 530 152 640 L300 640';
  const rib = ribDefs(uid, b);
  return make(
    uid,
    look,
    600,
    690,
    {
      left,
      folds: 'M178 270 C188 380 180 500 186 600 M104 200 C96 280 84 380 76 470',
      seams: 'M158 86 C176 130 170 190 152 250',
      stitch: 'M158 626 L300 626',
      over:
        NECK_BACK(b, 'M240 62 C256 46 344 46 360 62 C350 104 328 120 300 120 C272 120 250 104 240 62Z') +
        `<path d="M240 62 C250 102 272 120 300 120 C328 120 350 102 360 62" fill="none" stroke="${shade(b, isDark(b) ? 0.1 : -0.1)}" stroke-width="11" stroke-linecap="round"/>` +
        `<rect x="287" y="118" width="26" height="110" rx="2" fill="${shade(b, isDark(b) ? 0.08 : -0.05)}" stroke="${edge(b)}" stroke-width="2"/>` +
        button(300, 142, b, 6) +
        button(300, 176, b, 6) +
        button(300, 210, b, 6) +
        both(ribBand(uid, 'M58 494 L128 510 L124 558 L56 540Z', b)),
    },
    rib,
  );
};

export const longTee: ArtFn = (look, uid) => {
  const b = look.base;
  const left = 'M300 120 C272 120 250 102 240 62 L158 86 C134 96 120 118 112 154 C90 270 68 420 56 540 L116 556 C122 450 138 330 152 250 C154 390 148 530 152 630 L300 630';
  return make(uid, look, 600, 680, {
    left,
    folds: 'M178 270 C188 380 180 500 186 590 M104 200 C96 280 84 380 76 470',
    seams: 'M158 86 C176 130 170 190 152 250',
    stitch: 'M158 616 L300 616 M62 528 L112 542',
    over:
      NECK_BACK(b, 'M240 62 C256 46 344 46 360 62 C350 104 328 120 300 120 C272 120 250 104 240 62Z') +
      `<path d="M240 62 C250 102 272 120 300 120 C328 120 350 102 360 62" fill="none" stroke="${shade(b, isDark(b) ? 0.1 : -0.1)}" stroke-width="11" stroke-linecap="round"/>` +
      `<path d="M240 62 C250 102 272 120 300 120 C328 120 350 102 360 62" fill="none" stroke="${edge(b)}" stroke-width="2"/>`,
  });
};

type Neck = 'crew' | 'turtle' | 'vee' | 'quarter';

const knitTop = (neck: Neck, cardigan = false, hood = false): ArtFn => (look, uid) => {
  const b = look.base;
  const pat: Look = { ...look, pattern: look.pattern === 'solid' ? 'knit' : look.pattern };
  const rib = ribDefs(uid, b);
  const neckPath =
    neck === 'turtle'
      ? 'M300 78 L266 78 L240 62'
      : neck === 'vee'
        ? 'M300 196 L262 150 L240 62'
        : neck === 'quarter'
          ? 'M300 104 C274 104 252 92 242 62'
          : 'M300 118 C272 118 250 100 242 62';
  const left = `${neckPath} L158 84 C132 94 118 116 110 150 C88 270 66 420 54 540 L122 558 C126 450 138 330 152 250 C154 390 148 540 152 650 L300 650`;
  const cuff = both(ribBand(uid, 'M57 494 L128 510 L122 558 L54 540Z', b));
  const hem = both(ribBand(uid, 'M151 606 L300 606 L300 650 L152 650Z', b));
  let neckOver = '';
  if (neck === 'crew')
    neckOver =
      NECK_BACK(b, 'M242 62 C258 46 342 46 358 62 C348 104 328 118 300 118 C272 118 252 104 242 62Z') +
      `<path d="M242 62 C252 100 272 118 300 118 C328 118 348 100 358 62" fill="none" stroke="url(#${uid}-rib)" stroke-width="13" stroke-linecap="round"/>` +
      `<path d="M242 62 C252 100 272 118 300 118 C328 118 348 100 358 62" fill="none" stroke="${edge(b)}" stroke-width="1.8"/>`;
  if (neck === 'vee')
    neckOver =
      NECK_BACK(b, 'M242 62 C262 44 338 44 358 62 L300 196Z') +
      `<path d="M242 62 L300 196 L358 62" fill="none" stroke="url(#${uid}-rib)" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="M242 62 L300 196 L358 62" fill="none" stroke="${edge(b)}" stroke-width="1.8" stroke-linejoin="round"/>`;
  if (neck === 'turtle')
    neckOver =
      `<path d="M242 64 C240 40 248 20 256 12 L344 12 C352 20 360 40 358 64 C340 84 260 84 242 64Z" fill="url(#${uid}-rib)" stroke="${edge(b)}" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M246 36 C270 50 330 50 354 36" fill="none" stroke="${edge(b)}" stroke-width="1.6" opacity=".7"/>`;
  if (neck === 'quarter')
    neckOver =
      `<path d="M242 62 C240 36 250 18 258 12 L342 12 C350 18 360 36 358 62 C340 86 260 86 242 62Z" fill="${shade(b, isDark(b) ? 0.08 : -0.06)}" stroke="${edge(b)}" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M300 14 V232" stroke="${edge(b)}" stroke-width="2.4"/>` +
      `<path d="M300 14 V232" stroke="#d8d8d8" stroke-width="1.2" stroke-dasharray="2.4 2.4" opacity=".9"/>` +
      `<path d="M292 232 L300 250 L308 232Z" fill="#c4c6ca" stroke="${edge(b)}" stroke-width="1.5"/>`;
  let extra = '';
  if (cardigan)
    extra =
      `<path d="M300 118 V650" stroke="${edge(b)}" stroke-width="2.4"/>` +
      `<rect x="296" y="118" width="26" height="532" fill="url(#${uid}-rib)" stroke="${edge(b)}" stroke-width="2"/>` +
      [180, 260, 340, 420, 500, 580].map((y) => button(309, y, b, 8)).join('');
  if (hood)
    extra =
      `<path d="M300 140 L300 330" stroke="none"/>` +
      `<path d="M150 384 L300 384 L300 470 L128 470Z" fill="none"/>` +
      `<path d="M200 400 L300 400 L300 480 L190 480Z" fill="${shade(b, -0.06)}" stroke="${edge(b)}" stroke-width="2" opacity=".0"/>`;
  void hood;
  return make(
    uid,
    pat,
    600,
    700,
    {
      left,
      folds: 'M178 270 C188 380 180 500 186 590 M104 200 C96 280 84 380 76 470',
      seams: 'M158 84 C176 130 170 190 152 250',
      over: neckOver + cuff + (neck === 'turtle' || neck === 'quarter' ? hem : hem) + extra,
      lightStrength: 1.1,
    },
    rib,
  );
};

export const sweater = knitTop('crew');
export const vSweater = knitTop('vee');
export const turtleneck = knitTop('turtle');
export const quarterZip = knitTop('quarter');
export const cardigan = knitTop('crew', true);

export const hoodie: ArtFn = (look, uid) => {
  const b = look.base;
  const rib = ribDefs(uid, b);
  const left = 'M300 150 C270 150 250 130 238 80 L158 98 C132 108 118 130 110 164 C88 280 66 430 54 548 L122 566 C126 460 138 340 152 262 C154 400 148 550 152 654 L300 654';
  const hoodShape = 'M238 80 C226 40 250 6 300 6 C350 6 374 40 362 80 C356 112 330 150 300 150 C270 150 244 112 238 80Z';
  return make(
    uid,
    look,
    600,
    704,
    {
      left,
      folds: 'M178 280 C188 390 180 510 186 600 M104 210 C96 290 84 390 76 480',
      seams: 'M158 98 C176 140 170 200 152 262',
      under: '',
      over:
        `<path d="${hoodShape}" fill="${shade(b, isDark(b) ? 0.06 : -0.08)}" stroke="${edge(b)}" stroke-width="2.4" stroke-linejoin="round"/>` +
        `<path d="M250 88 C256 54 276 36 300 36 C324 36 344 54 350 88 C342 118 324 136 300 136 C276 136 258 118 250 88Z" fill="${shade(b, -0.5)}" stroke="${edge(b)}" stroke-width="2"/>` +
        `<path d="M276 138 L272 214 M324 138 L328 214" stroke="${shade(b, isDark(b) ? 0.55 : -0.5)}" stroke-width="5" stroke-linecap="round"/>` +
        circle2(272, 218, shade(b, isDark(b) ? 0.55 : -0.5)) +
        circle2(328, 218, shade(b, isDark(b) ? 0.55 : -0.5)) +
        `<path d="M168 440 C180 404 220 392 300 392 C380 392 420 404 432 440 L444 540 L156 540Z" fill="${shade(b, isDark(b) ? 0.05 : -0.05)}" stroke="${edge(b)}" stroke-width="2.2" stroke-linejoin="round"/>` +
        `<path d="M232 396 L206 540 M368 396 L394 540" stroke="${edge(b)}" stroke-width="1.8" opacity=".7"/>` +
        both(ribBand(uid, 'M57 508 L128 524 L122 566 L54 548Z', b)) +
        both(ribBand(uid, 'M151 610 L300 610 L300 654 L152 654Z', b)),
    },
    rib,
  );
};

const circle2 = (cx: number, cy: number, fill: string) => `<circle cx="${cx}" cy="${cy}" r="6" fill="${fill}"/>`;

export const sweatshirt: ArtFn = (look, uid) => {
  const base = knitTop('crew')({ ...look, pattern: look.pattern === 'solid' ? 'solid' : look.pattern }, uid);
  return base;
};

// ---------------------------------------------------------------------------------------------
// shirts
// ---------------------------------------------------------------------------------------------

const shirtLeft =
  'M300 112 L246 72 L158 94 C134 104 122 128 114 164 C92 280 70 430 52 566 L118 580 C124 470 138 350 152 262 C154 400 148 560 152 700 C196 724 252 722 300 714';

interface ShirtOpts {
  buttonDown?: boolean;
  pocket?: boolean;
  soft?: boolean;
}

const shirt = (o: ShirtOpts = {}): ArtFn => (look, uid) => {
  const b = look.base;
  const inside = shade(b, -0.46);
  const collarFill = shade(b, isDark(b) ? 0.05 : 0.05);
  const stroke = edge(b);
  const th = thread(b);
  const btns = [214, 276, 338, 400, 462, 524, 586, 648].map((y) => button(300, y, b, 6.5)).join('');
  const collar = o.buttonDown
    ? both(
        `<path d="M246 62 C240 90 232 124 222 150 L296 176 L300 112 Z" fill="${collarFill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/><path d="M252 80 C246 104 238 128 232 146" fill="none" stroke="${th}" stroke-width="1.5" stroke-dasharray="4 3"/>${button(230, 142, b, 4.6, false)}`,
      )
    : both(
        `<path d="M244 56 C240 92 232 126 224 156 L298 190 L302 112 Z" fill="${collarFill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/><path d="M250 74 C246 104 240 130 233 152 L294 180" fill="none" stroke="${th}" stroke-width="1.5" stroke-dasharray="4 3"/>`,
      );
  const cuff = both(
    `<path d="M60 508 L124 522 L118 580 L52 566Z" fill="${shade(b, isDark(b) ? 0.05 : 0.04)}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/><path d="M68 514 L116 526" stroke="${th}" stroke-width="1.4" stroke-dasharray="4 3" fill="none"/>${button(96, 548, b, 6.5)}`,
  );
  const pocket = o.pocket
    ? `<path d="M368 232 L440 232 L440 304 L404 322 L368 304Z" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M374 238 H434" stroke="${th}" stroke-width="1.4" stroke-dasharray="4 3"/>`
    : '';
  const placket = `<path d="M284 170 V714 M316 170 V714" stroke="${stroke}" stroke-width="1.6" opacity=".75" fill="none"/>`;
  return make(uid, look, 600, 740, {
    left: shirtLeft,
    folds: 'M180 270 C190 400 182 540 188 680 M100 230 C92 330 80 440 72 520',
    seams: 'M158 94 C178 140 170 210 152 262 M246 72 L226 100',
    stitch: 'M160 700 C200 712 250 712 300 706',
    under: '',
    over:
      `<path d="M246 72 L300 180 L354 72 C336 54 264 54 246 72Z" fill="${inside}" stroke="${stroke}" stroke-width="2"/>` +
      placket +
      collar +
      cuff +
      pocket +
      btns,
  });
};

export const dressShirt = shirt();
export const oxfordShirt = shirt({ buttonDown: true, pocket: true });

export const blouse: ArtFn = (look, uid) => {
  const b = look.base;
  const left =
    'M300 126 C276 126 254 108 244 64 L162 90 C138 102 124 126 116 162 C98 270 78 400 64 520 C62 540 74 548 90 546 L122 540 C128 440 142 340 154 262 C158 330 150 410 140 500 L132 600 C170 624 250 626 300 618';
  return make(uid, look, 600, 660, {
    left,
    folds: 'M190 300 C200 400 190 500 196 580',
    seams: 'M162 90 C180 140 172 210 154 262',
    over:
      `<path d="M244 64 C260 46 340 46 356 64 C346 106 326 126 300 126 C274 126 254 106 244 64Z" fill="${shade(b, -0.4)}" stroke="${edge(b)}" stroke-width="2"/>` +
      `<path d="M244 64 C254 106 274 126 300 126 C326 126 346 106 356 64" fill="none" stroke="${edge(b)}" stroke-width="2"/>` +
      `<path d="M300 126 V618" stroke="${edge(b)}" stroke-width="1.6" opacity=".6"/>` +
      [180, 250, 320, 390, 460, 530].map((y) => button(300, y, b, 5.5, false)).join('') +
      `<path d="M82 546 L122 540" stroke="${edge(b)}" stroke-width="2"/>`,
  });
};

export const waistcoat: ArtFn = (look, uid) => {
  const b = look.base;
  const lining = look.accent ?? shade(b, isDark(b) ? 0.12 : -0.18);
  const left = 'M300 248 L252 138 L238 54 L184 70 C168 110 160 150 162 220 C158 340 156 430 164 520 C200 548 252 560 300 600';
  const over =
    `<path d="M238 54 L252 138 L300 248 L300 600" fill="none" stroke="${edge(b)}" stroke-width="2.2"/>` +
    // V opening shows the shirt beneath
    `<path d="M238 54 C260 40 340 40 362 54 L300 248Z" fill="${lining}" stroke="${edge(b)}" stroke-width="2"/>` +
    both(`<path d="M238 54 L252 138 L282 200" fill="none" stroke="${thread(b)}" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M168 400 L228 400 L224 428 L172 428Z" fill="none" stroke="${edge(b)}" stroke-width="1.8"/><path d="M172 404 H224" stroke="${thread(b)}" stroke-width="1.2" stroke-dasharray="4 3"/>`) +
    [286, 340, 394, 448, 502].map((y) => button(311, y, b, 7)).join('') +
    `<path d="M300 248 H322" stroke="${edge(b)}" stroke-width="2"/>`;
  return make(uid, look, 600, 640, {
    left,
    folds: 'M210 250 C206 360 210 460 224 540',
    stitch: 'M170 508 C206 534 256 548 300 584',
    over,
    seams: 'M184 70 C176 110 170 150 168 200',
  });
};
