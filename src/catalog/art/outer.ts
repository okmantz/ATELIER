import { type Art, type ArtFn, type Look, body, both, button, edge, f, isDark, shade, thread } from './core';

const make = (uid: string, look: Look, w: number, h: number, spec: Parameters<typeof body>[2], extraDefs = ''): Art => {
  const b = body(uid, look, spec);
  return { w, h, defs: b.defs + extraDefs, body: b.body };
};

const poly = (pts: [number, number][], fill: string, stroke: string, sw = 2.2) =>
  `<path d="M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')}Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;

const ribDefs = (uid: string, base: string) =>
  `<pattern id="${uid}-rib" patternUnits="userSpaceOnUse" width="7" height="7"><rect width="7" height="7" fill="${base}"/><rect width="3" height="7" fill="${shade(base, isDark(base) ? 0.14 : -0.16)}"/></pattern>`;

const sleeveCuffButtons = (b: string, x: number, y: number, n = 3) =>
  Array.from({ length: n }, (_, i) => button(x + i * 5, y - i * 20, b, 4.6, false)).join('');

// ---------------------------------------------------------------------------------------------
// tailoring
// ---------------------------------------------------------------------------------------------

interface JacketOpts {
  lapel: 'notch' | 'peak' | 'shawl';
  double?: boolean;
  satin?: boolean;
  casual?: boolean;
}

const LAPELS: Record<'notch' | 'peak', [number, number][]> = {
  notch: [
    [246, 66],
    [210, 102],
    [230, 124],
    [192, 172],
    [300, 434],
  ],
  peak: [
    [246, 66],
    [214, 96],
    [170, 128],
    [194, 176],
    [300, 434],
  ],
};

const jacket = (o: JacketOpts): ArtFn => (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const th = thread(b);
  const lining = look.accent ?? shade(b, isDark(b) ? 0.16 : -0.34);
  const satin = o.satin ? shade(b, isDark(b) ? 0.12 : -0.08) : shade(b, isDark(b) ? 0.05 : 0.04);
  const left = o.double
    ? 'M300 170 L246 66 L158 92 C132 104 120 128 112 166 C90 300 70 480 54 626 L120 642 C126 520 140 400 150 314 C150 470 144 650 148 790 C200 818 260 818 300 806'
    : 'M300 130 L246 66 L158 92 C132 104 120 128 112 166 C90 300 70 480 54 626 L120 642 C126 520 140 400 150 314 C150 470 144 650 148 770 C200 800 260 796 300 780';

  let lapel = '';
  let open = '';
  if (o.double) {
    const pts: [number, number][] = [
      [246, 66],
      [214, 96],
      [166, 130],
      [188, 190],
      [232, 360],
    ];
    open = `<path d="M246 66 C264 48 336 48 354 66 L300 330Z" fill="${lining}" stroke="${ink}" stroke-width="2"/>`;
    lapel = both(poly(pts, satin, ink) + `<path d="M242 74 L216 104 L176 132 L196 188 L236 340" fill="none" stroke="${th}" stroke-width="1.4" stroke-dasharray="4 3"/>`);
  } else if (o.lapel === 'shawl') {
    open = `<path d="M246 66 C264 48 336 48 354 66 L300 440Z" fill="${lining}" stroke="${ink}" stroke-width="2"/>`;
    lapel = both(
      `<path d="M246 66 C204 110 188 180 206 250 C226 330 268 392 300 440 L300 430 C292 330 268 190 246 66Z" fill="${satin}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>` +
        `<path d="M238 80 C204 124 196 186 212 248 C230 318 266 376 296 424" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="5"/>`,
    );
  } else {
    open = `<path d="M246 66 C264 48 336 48 354 66 L300 434Z" fill="${lining}" stroke="${ink}" stroke-width="2"/>`;
    lapel = both(poly(LAPELS[o.lapel], satin, ink) + `<path d="M242 78 L214 106 L232 126 L198 172 L292 410" fill="none" stroke="${th}" stroke-width="1.4" stroke-dasharray="4 3"/>`);
  }

  const buttons = o.double
    ? [
        button(250, 400, b, 8.5),
        button(350, 400, b, 8.5),
        button(250, 480, b, 8.5),
        button(350, 480, b, 8.5),
        button(250, 560, b, 8.5),
        button(350, 560, b, 8.5),
      ].join('')
    : o.casual
      ? [button(310, 440, b, 8.5), button(310, 510, b, 8.5)].join('')
      : button(312, 446, b, 8.5) + button(312, 516, b, 8.5);
  const front = o.double
    ? `<path d="M232 360 L232 806 M368 360 L368 806" stroke="${ink}" stroke-width="0"/><path d="M300 330 L300 806" stroke="${ink}" stroke-width="2" opacity=".6"/><path d="M300 360 L364 400 L364 806" fill="none" stroke="${ink}" stroke-width="2.2"/>`
    : `<path d="M300 434 L300 782" stroke="${ink}" stroke-width="2.2"/><path d="M300 434 C312 540 306 640 296 780" fill="none" stroke="${ink}" stroke-width="0"/>`;
  const hemY = o.double ? 800 : 774;
  const pockets = both(
    `<path d="M178 ${hemY - 192} L262 ${hemY - 198} L264 ${hemY - 166} L180 ${hemY - 160}Z" fill="${shade(b, isDark(b) ? 0.06 : -0.08)}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M184 ${hemY - 154} L258 ${hemY - 160}" stroke="${th}" stroke-width="1.2" stroke-dasharray="4 3"/>`,
  );
  const chest = `<path d="M376 ${o.double ? 330 : 276} L444 ${o.double ? 322 : 268} L446 ${o.double ? 340 : 286} L378 ${o.double ? 348 : 294}Z" fill="${shade(b, isDark(b) ? 0.06 : -0.08)}" stroke="${ink}" stroke-width="2"/>`;
  return make(uid, look, 600, o.double ? 840 : 810, {
    left,
    folds: 'M176 330 C184 470 178 610 186 720 M98 250 C90 360 78 480 70 580',
    seams: 'M158 92 C176 150 168 240 150 314 M150 314 C170 300 180 296 190 296 M226 160 C214 240 206 300 200 360 M228 330 C226 480 228 640 234 770',
    stitch: `M62 614 L112 628 M154 ${hemY - 14} C200 ${hemY + 14} 256 ${hemY + 10} 298 ${hemY - 4}`,
    over:
      open +
      front +
      lapel +
      pockets +
      chest +
      both(sleeveCuffButtons(b, 70, 604)) +
      buttons,
  });
};

export const blazer = jacket({ lapel: 'notch' });
export const peakJacket = jacket({ lapel: 'peak' });
export const doubleBreasted = jacket({ lapel: 'peak', double: true });
export const tuxedoJacket = jacket({ lapel: 'shawl', satin: true });

// ---------------------------------------------------------------------------------------------
// casual jackets
// ---------------------------------------------------------------------------------------------

export const denimJacket: ArtFn = (look, uid) => {
  const l: Look = { ...look, pattern: look.pattern === 'solid' ? 'denim' : look.pattern };
  const b = l.base;
  const ink = edge(b);
  const th = '#D9A25A';
  const left = 'M300 122 L248 64 L160 90 C134 102 122 126 114 164 C92 280 72 420 56 540 L124 556 C128 440 142 340 152 270 C154 380 150 450 152 560 L300 560';
  const cuffs = both(`<path d="M58 498 L128 514 L124 556 L56 540Z" fill="${shade(b, -0.05)}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/><path d="M64 504 L122 518" stroke="${th}" stroke-width="1.3" stroke-dasharray="4 3"/>`);
  const pockets = both(
    `<path d="M196 190 L268 190 L268 262 L232 280 L196 262Z" fill="${shade(b, -0.03)}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M196 206 H268" stroke="${ink}" stroke-width="1.6"/><path d="M200 212 H264 M230 212 V268" stroke="${th}" stroke-width="1.3" stroke-dasharray="4 3"/>${button(232, 206, b, 5, false)}`,
  );
  return make(uid, l, 600, 600, {
    left,
    folds: 'M178 300 C186 380 180 480 186 540',
    seams: 'M160 90 C178 130 170 200 152 270 M226 122 L226 560 M226 122 L246 70',
    stitch: 'M236 130 L236 556 M154 546 L298 546 M164 94 C180 130 174 200 158 266',
    over:
      `<path d="M248 64 C266 46 334 46 352 64 L300 130Z" fill="${shade(b, -0.4)}" stroke="${ink}" stroke-width="2"/>` +
      both(`<path d="M248 62 L212 112 L252 148 L300 124 L298 100Z" fill="${shade(b, 0.04)}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/><path d="M246 74 L222 110 L254 138" fill="none" stroke="${th}" stroke-width="1.3" stroke-dasharray="4 3"/>`) +
      `<path d="M300 124 V560" stroke="${ink}" stroke-width="2.4"/>` +
      pockets +
      cuffs +
      [170, 250, 330, 410, 490].map((y) => button(300, y + 20, '#B87333', 7.5, false)).join(''),
  });
};

export const leatherJacket: ArtFn = (look, uid) => {
  const l: Look = { ...look, pattern: 'leather' };
  const b = l.base;
  const ink = edge(b);
  const zip = '#B9BEC6';
  const left = 'M300 112 L252 60 L160 88 C134 100 122 124 114 162 C90 290 70 430 56 560 L122 574 C128 450 142 350 152 280 C152 390 150 450 154 560 C200 576 260 576 300 572';
  const lapels = both(
    `<path d="M252 60 L206 98 L232 150 L282 206 L300 140Z" fill="${shade(b, 0.06)}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/><path d="M246 74 L214 104 L236 146" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="4"/>`,
  );
  const cuffZips = both(`<path d="M62 520 L120 534" stroke="${zip}" stroke-width="3"/><path d="M62 520 L120 534" stroke="${ink}" stroke-width="1" stroke-dasharray="2 2"/>`);
  return make(uid, l, 600, 620, {
    left,
    folds: 'M180 300 C188 390 182 480 188 560 M100 230 C92 330 82 430 74 520',
    seams: 'M160 88 C178 130 170 220 152 280 M232 160 C226 300 226 440 230 570 M300 560 L300 572',
    stitch: 'M236 164 C232 300 232 440 236 566',
    over:
      `<path d="M252 60 C270 44 330 44 348 60 L300 130Z" fill="${shade(b, -0.4)}" stroke="${ink}" stroke-width="2"/>` +
      lapels +
      `<path d="M286 206 L360 570" stroke="${zip}" stroke-width="3.4"/><path d="M286 206 L360 570" stroke="${ink}" stroke-width="1.2" stroke-dasharray="2.4 2.4"/>` +
      `<path d="M300 140 L300 572" stroke="${zip}" stroke-width="3.4"/><path d="M300 140 L300 572" stroke="${ink}" stroke-width="1.2" stroke-dasharray="2.4 2.4"/>` +
      `<rect x="294" y="196" width="12" height="20" rx="2" fill="${zip}" stroke="${ink}" stroke-width="1.2"/>` +
      both(`<path d="M190 420 L270 410" stroke="${zip}" stroke-width="3.2"/><path d="M190 420 L270 410" stroke="${ink}" stroke-width="1" stroke-dasharray="2 2"/>`) +
      cuffZips +
      both(`<path d="M168 214 L200 150" stroke="${ink}" stroke-width="0"/><circle cx="238" cy="162" r="6" fill="${zip}" stroke="${ink}"/>`),
    lightStrength: 1.4,
  });
};

export const bomber: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const rib = ribDefs(uid, shade(b, isDark(b) ? 0.08 : -0.12));
  const ribC = shade(b, isDark(b) ? 0.08 : -0.12);
  const left = 'M300 100 L252 66 L162 94 C134 106 122 128 114 168 C92 290 72 430 58 536 L124 552 C130 440 142 350 152 280 C154 380 150 440 152 538 L300 538';
  return make(
    uid,
    look,
    600,
    600,
    {
      left,
      folds: 'M182 300 C190 380 184 460 190 520 M100 240 C92 330 82 420 74 500',
      seams: 'M162 94 C180 136 172 220 152 280 M232 160 C232 250 232 340 232 480',
      stitch: 'M170 150 C168 200 160 250 154 280',
      over:
        `<path d="M252 66 C270 44 330 44 348 66 C336 92 316 104 300 104 C284 104 264 92 252 66Z" fill="url(#${uid}-rib)" stroke="${ink}" stroke-width="2.2"/>` +
        `<path d="M252 70 C268 52 332 52 348 70" fill="none" stroke="${ink}" stroke-width="1.4" opacity=".6"/>` +
        both(ribBand(uid, 'M60 484 L128 500 L124 552 L56 534Z', ribC)) +
        both(ribBand(uid, 'M152 492 L300 492 L300 538 L152 538Z', ribC)) +
        `<path d="M300 104 V492" stroke="#B9BEC6" stroke-width="3.6"/><path d="M300 104 V492" stroke="${ink}" stroke-width="1.2" stroke-dasharray="2.4 2.4"/>` +
        `<rect x="294" y="104" width="12" height="18" rx="2" fill="#B9BEC6" stroke="${ink}" stroke-width="1.2"/>` +
        both(`<path d="M196 330 L196 400" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/><path d="M216 340 L216 396" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`) +
        `<path d="M118 268 L138 266 L140 308 L120 310Z" fill="${shade(b, 0.1)}" stroke="${ink}" stroke-width="1.8"/>`,
    },
    rib,
  );
};

const ribBand = (uid: string, d: string, base: string) => `<path d="${d}" fill="url(#${uid}-rib)" stroke="${edge(base)}" stroke-width="2.2" stroke-linejoin="round"/>`;

export const overshirt: ArtFn = (look, uid) => {
  const l: Look = { ...look, pattern: look.pattern === 'solid' ? 'canvas' : look.pattern };
  const b = l.base;
  const ink = edge(b);
  const th = thread(b);
  const left = 'M300 112 L246 66 L158 94 C134 104 122 128 114 166 C92 290 70 440 54 580 L120 596 C126 470 140 360 152 290 C154 440 148 590 152 700 L300 700';
  const pockets = both(
    `<path d="M186 250 L266 250 L266 330 L226 348 L186 330Z" fill="${shade(b, isDark(b) ? 0.05 : -0.05)}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M184 246 L268 246 L268 280 L184 280Z" fill="${shade(b, isDark(b) ? 0.08 : -0.08)}" stroke="${ink}" stroke-width="2"/><path d="M188 286 H264" stroke="${th}" stroke-width="1.2" stroke-dasharray="4 3"/>${button(226, 268, b, 5.5, false)}`,
  );
  return make(uid, l, 600, 730, {
    left,
    folds: 'M182 360 C190 470 184 580 190 680',
    seams: 'M158 94 C176 140 168 230 152 290',
    stitch: 'M160 686 L300 686 M60 566 L112 580',
    over:
      `<path d="M246 66 L300 160 L354 66 C336 50 264 50 246 66Z" fill="${shade(b, -0.42)}" stroke="${ink}" stroke-width="2"/>` +
      both(`<path d="M246 56 L214 112 L262 150 L300 168 L300 110Z" fill="${shade(b, isDark(b) ? 0.05 : 0.04)}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>`) +
      `<path d="M300 160 V700 M326 160 V700" stroke="${ink}" stroke-width="1.6" opacity=".7"/>` +
      pockets +
      both(`<path d="M62 520 L122 534 L118 596 L54 580Z" fill="${shade(b, 0.04)}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>${button(92, 560, b, 6)}`) +
      [212, 290, 368, 446, 524, 602, 680].map((y) => button(313, y, b, 6.5)).join(''),
  });
};

// ---------------------------------------------------------------------------------------------
// coats
// ---------------------------------------------------------------------------------------------

interface CoatOpts {
  lapel: 'notch' | 'peak' | 'storm' | 'hooded' | 'funnel';
  double?: boolean;
  belt?: boolean;
  hem: number;
  quilt?: boolean;
  short?: boolean;
  hood?: boolean;
}

const coat = (o: CoatOpts): ArtFn => (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const th = thread(b);
  const H = o.hem;
  const flare = o.quilt ? 0 : 14;
  const left = `M300 ${o.lapel === 'funnel' || o.hood ? 110 : 150} L246 66 L158 92 C130 104 118 130 110 170 C88 320 66 500 50 ${o.short ? 600 : 650} L122 ${o.short ? 616 : 666} C128 540 140 420 150 340 C148 520 ${142 - flare} ${H - 240} ${138 - flare} ${H - 40} C200 ${H} 260 ${H + 6} 300 ${H - 6}`;
  const lining = shade(b, isDark(b) ? 0.16 : -0.36);
  const pad = isDark(b) ? 0.07 : -0.07;
  let lapel = '';
  let open = '';
  const ctr = o.double ? 360 : 440;
  if (o.lapel === 'notch') {
    open = `<path d="M246 66 C264 48 336 48 354 66 L300 ${ctr}Z" fill="${lining}" stroke="${ink}" stroke-width="2"/>`;
    lapel = both(
      poly(
        [
          [246, 66],
          [208, 102],
          [230, 126],
          [188, 176],
          [o.double ? 238 : 300, ctr],
        ],
        shade(b, pad),
        ink,
      ) + `<path d="M242 78 L214 106 L232 128 L196 174 L${o.double ? 240 : 292} ${ctr - 24}" fill="none" stroke="${th}" stroke-width="1.4" stroke-dasharray="4 3"/>`,
    );
  } else if (o.lapel === 'peak') {
    open = `<path d="M246 66 C264 48 336 48 354 66 L300 ${ctr}Z" fill="${lining}" stroke="${ink}" stroke-width="2"/>`;
    lapel = both(
      poly(
        [
          [246, 66],
          [214, 96],
          [166, 132],
          [192, 186],
          [o.double ? 238 : 300, ctr],
        ],
        shade(b, pad),
        ink,
      ),
    );
  } else if (o.lapel === 'storm') {
    // wide collar, stand-up
    open = `<path d="M242 66 C260 44 340 44 358 66 L330 140 L270 140Z" fill="${lining}" stroke="${ink}" stroke-width="2"/>`;
    lapel = both(poly([[246, 60], [212, 104], [236, 172], [300, 196], [300, 130]], shade(b, pad), ink));
  } else if (o.lapel === 'funnel') {
    lapel = `<path d="M236 70 C232 30 252 6 300 6 C348 6 368 30 364 70 C346 100 254 100 236 70Z" fill="${shade(b, pad * 1.4)}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/><path d="M252 70 C262 90 338 90 348 70" fill="none" stroke="${ink}" stroke-width="1.6" opacity=".6"/>`;
  } else {
    // hooded
    lapel =
      `<path d="M236 72 C214 40 236 6 300 6 C364 6 386 40 364 72 C352 104 326 130 300 130 C274 130 248 104 236 72Z" fill="${shade(b, pad * 1.2)}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>` +
      `<path d="M254 76 C256 46 276 28 300 28 C324 28 344 46 346 76 C338 108 322 122 300 122 C278 122 262 108 254 76Z" fill="${lining}" stroke="${ink}" stroke-width="1.8"/>` +
      `<path d="M280 124 L276 196 M320 124 L324 196" stroke="${shade(b, isDark(b) ? 0.5 : -0.5)}" stroke-width="4.4" stroke-linecap="round"/>`;
  }

  const buttons: string[] = [];
  if (o.double) {
    [ctr + 30, ctr + 120, ctr + 210].forEach((y) => {
      buttons.push(button(250, y, b, 9), button(350, y, b, 9));
    });
  } else if (o.lapel === 'funnel' || o.lapel === 'hooded' || o.quilt) {
    // zip
  } else {
    [ctr + 20, ctr + 130, ctr + 240].forEach((y) => buttons.push(button(312, y, b, 8.5)));
  }
  const center = o.double
    ? `<path d="M300 ${ctr - 30} L300 ${H - 6}" stroke="${ink}" stroke-width="1.6" opacity=".5"/><path d="M300 ${ctr} L366 ${ctr + 40} L366 ${H}" fill="none" stroke="${ink}" stroke-width="2.2"/>`
    : o.lapel === 'funnel' || o.lapel === 'hooded' || o.quilt
      ? `<path d="M300 110 V${H - 6}" stroke="#B9BEC6" stroke-width="3.4"/><path d="M300 110 V${H - 6}" stroke="${ink}" stroke-width="1.2" stroke-dasharray="2.4 2.4"/>`
      : `<path d="M300 ${ctr} V${H - 6}" stroke="${ink}" stroke-width="2.2"/>`;
  const quilt = o.quilt
    ? both(
        [200, 270, 340, 410, 480, 550, 620]
          .filter((y) => y < H - 30)
          .map((y) => `<path d="M${y < 300 ? 156 : 148} ${y} C200 ${y + 14} 260 ${y + 14} 300 ${y}" fill="none" stroke="${ink}" stroke-width="2.4" opacity=".7"/>`)
          .join('') +
          [180, 250, 320, 390, 460, 530]
            .map((y) => `<path d="M${60 - (y - 180) * 0.02} ${y + 20} C ${84 - (y - 180) * 0.02} ${y + 44} ${110} ${y + 36} ${126} ${y + 20}" fill="none" stroke="${ink}" stroke-width="2.4" opacity=".6"/>`)
            .join(''),
      )
    : '';
  const belt = o.belt
    ? `<path d="M150 ${H - 380} C200 ${H - 366} 260 ${H - 366} 300 ${H - 380} L300 ${H - 340} C260 ${H - 326} 200 ${H - 326} 150 ${H - 340}Z" fill="${shade(b, pad * 0.7)}" stroke="${ink}" stroke-width="2.2"/><path d="M300 ${H - 380} C340 ${H - 366} 400 ${H - 366} 450 ${H - 380} L450 ${H - 340} C400 ${H - 326} 340 ${H - 326} 300 ${H - 340}Z" fill="${shade(b, pad * 0.7)}" stroke="${ink}" stroke-width="2.2"/><rect x="278" y="${H - 388}" width="44" height="54" rx="5" fill="none" stroke="#B9A57A" stroke-width="4"/>`
    : '';
  const epaulette = o.belt ? both(`<path d="M168 98 L228 80 L228 104 L172 122Z" fill="${shade(b, pad)}" stroke="${ink}" stroke-width="1.8"/>${button(214, 96, b, 4.6, false)}`) : '';
  const pockets = o.quilt
    ? ''
    : both(`<path d="M${186 - (o.short ? 0 : 6)} ${H - 270} L254 ${H - 276} L256 ${H - 232} L${184 - (o.short ? 0 : 6)} ${H - 226}Z" fill="${shade(b, pad)}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`);
  const cuffs = both(`<path d="M52 ${o.short ? 560 : 610} L122 ${o.short ? 576 : 626}" stroke="${th}" stroke-width="1.3" stroke-dasharray="4 3"/>`);
  return make(uid, look, 600, H + 40, {
    left,
    folds: `M176 380 C184 540 178 ${H - 200} 186 ${H - 60} M96 260 C86 400 76 520 66 ${o.short ? 560 : 610}`,
    seams: `M158 92 C174 150 166 270 150 340 M228 ${ctr + 10} C228 600 230 ${H - 100} 234 ${H - 20}`,
    stitch: `M150 ${H - 20} C200 ${H + 6} 260 ${H + 6} 298 ${H - 10}`,
    over: open + center + lapel + belt + epaulette + pockets + cuffs + quilt + buttons.join(''),
    lightStrength: o.quilt ? 1.3 : 1,
  });
};

export const overcoat = coat({ lapel: 'notch', hem: 880 });
export const woolCoat = coat({ lapel: 'peak', hem: 860 });
export const peacoat = coat({ lapel: 'notch', double: true, hem: 740, short: true });
export const trench = coat({ lapel: 'storm', double: true, belt: true, hem: 880 });
export const raincoat = coat({ lapel: 'funnel', hem: 800 });
export const puffer = coat({ lapel: 'funnel', quilt: true, hem: 700, short: true });
export const parka = coat({ lapel: 'hooded', hem: 800 });
