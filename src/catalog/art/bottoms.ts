import { type Art, type ArtFn, type Look, body, both, button, edge, f, isDark, shade, thread } from './core';

const make = (uid: string, look: Look, w: number, h: number, spec: Parameters<typeof body>[2], extraDefs = ''): Art => {
  const b = body(uid, look, spec);
  return { w, h, defs: b.defs + extraDefs, body: b.body };
};

interface TrouserOpts {
  len?: number;
  hemOut?: number;
  hemIn?: number;
  pleats?: boolean;
  pocket?: 'slant' | 'jeans' | 'welt' | 'cargo' | 'none';
  cuff?: boolean;
  elastic?: boolean;
  stitch?: string;
  crease?: boolean;
  pattern?: Look['pattern'];
  loops?: boolean;
  tag?: boolean;
  hip?: number;
}

const trousers = (o: TrouserOpts = {}): ArtFn => (look, uid) => {
  const L = o.len ?? 800;
  const ho = o.hemOut ?? 172;
  const hi = o.hemIn ?? 280;
  const hip = o.hip ?? 164;
  const l: Look = o.pattern && look.pattern === 'solid' ? { ...look, pattern: o.pattern } : look;
  const b = l.base;
  const ink = edge(b);
  const th = o.stitch ?? thread(b);
  const left = `M300 18 L178 18 C168 62 ${hip} 104 ${hip} 150 C${hip - 2} ${L * 0.46} ${ho - 5} ${L * 0.72} ${ho} ${L} L${hi} ${L} C${hi + 5} ${L * 0.78} 292 ${L * 0.56} 300 352`;
  const mid = (ho + hi) / 2;
  const waist = o.elastic
    ? `<path d="M178 18 L422 18 L424 66 L176 66Z" fill="${shade(b, isDark(b) ? 0.07 : -0.07)}" stroke="${ink}" stroke-width="2.2"/><path d="M180 30 H420 M180 44 H420 M180 56 H420" stroke="${ink}" stroke-width="1.2" opacity=".5"/><path d="M286 66 C284 100 270 118 262 150 M314 66 C316 100 330 118 338 150" stroke="${shade(b, isDark(b) ? 0.5 : -0.5)}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
    : `<path d="M176 18 L424 18 L424 54 L176 54Z" fill="${shade(b, isDark(b) ? 0.06 : -0.05)}" stroke="${ink}" stroke-width="2.2"/><path d="M180 26 H420 M180 46 H420" stroke="${th}" stroke-width="1.2" stroke-dasharray="4 3" fill="none"/>`;
  const loops = o.elastic || o.loops === false ? '' : [198, 258, 342, 402].map((x) => `<rect x="${x - 6}" y="12" width="12" height="46" rx="2" fill="${shade(b, isDark(b) ? 0.06 : -0.06)}" stroke="${ink}" stroke-width="1.6"/>`).join('');
  const fly = o.elastic
    ? ''
    : `<path d="M300 54 V152 C300 174 330 166 330 150 M300 54 V152" fill="none" stroke="${ink}" stroke-width="1.8"/><path d="M308 58 V150 C308 160 322 160 322 152" fill="none" stroke="${th}" stroke-width="1.3" stroke-dasharray="4 3"/>` +
      (o.pocket === 'jeans' ? button(300, 40, '#B87333', 8, false) : button(318, 36, b, 6.5));
  let pockets = '';
  if (o.pocket === 'slant' || o.pocket === 'welt')
    pockets = both(`<path d="M178 60 C214 74 226 100 232 156" fill="none" stroke="${ink}" stroke-width="2"/><path d="M184 68 C214 80 222 104 226 148" fill="none" stroke="${th}" stroke-width="1.3" stroke-dasharray="4 3"/>`);
  if (o.pocket === 'jeans')
    pockets = both(
      `<path d="M180 56 C196 140 232 170 292 120" fill="none" stroke="${ink}" stroke-width="2"/><path d="M186 62 C202 134 232 160 286 118" fill="none" stroke="${th}" stroke-width="1.6" stroke-dasharray="4 3"/>` +
        `<path d="M196 60 L252 60 L248 92" fill="none" stroke="${th}" stroke-width="1.3" stroke-dasharray="4 3"/>`,
    ) + `<path d="M330 66 L378 66 L376 104 L352 114 L332 104Z" fill="none" stroke="${th}" stroke-width="1.5" stroke-dasharray="4 3"/>` +
      both(`<circle cx="188" cy="62" r="4.2" fill="#C98D4A" stroke="#7d5420" stroke-width="1"/>`);
  if (o.pocket === 'cargo')
    pockets =
      both(`<path d="M178 60 C214 74 226 100 232 156" fill="none" stroke="${ink}" stroke-width="2"/>`) +
      both(
        `<path d="M${hip - 6} 330 L ${hip + 86} 330 L ${hip + 90} 450 L ${hip - 2} 452Z" fill="${shade(b, isDark(b) ? 0.05 : -0.05)}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M${hip - 6} 330 L${hip + 86} 330 L${hip + 88} 366 L${hip - 4} 368Z" fill="${shade(b, isDark(b) ? 0.08 : -0.1)}" stroke="${ink}" stroke-width="2"/>${button(hip + 40, 360, b, 5, false)}`,
      );
  const pleats = o.pleats ? both(`<path d="M226 56 C228 100 226 130 224 160" fill="none" stroke="${ink}" stroke-width="1.8" opacity=".8"/><path d="M252 56 C254 100 252 130 250 160" fill="none" stroke="${ink}" stroke-width="1.2" opacity=".5"/>`) : '';
  const cuff = o.cuff
    ? both(
        `<path d="M${ho + 2} ${L - 64} L${hi} ${L - 64} L${hi} ${L} L${ho} ${L}Z" fill="${shade(b, isDark(b) ? 0.07 : -0.08)}" stroke="${ink}" stroke-width="2.2"/><path d="M${ho + 4} ${L - 52} H${hi - 2} M${ho + 4} ${L - 40} H${hi - 2} M${ho + 4} ${L - 28} H${hi - 2} M${ho + 4} ${L - 16} H${hi - 2}" stroke="${ink}" stroke-width="1.1" opacity=".4"/>`,
      )
    : '';
  const hem = !o.cuff
    ? both(`<path d="M${ho + 2} ${L - 16} L${hi} ${L - 16}" stroke="${th}" stroke-width="1.3" stroke-dasharray="4 3" fill="none"/>`)
    : '';
  return make(uid, l, 600, L + 30, {
    left,
    folds: `M232 150 C230 ${L * 0.4} ${mid - 6} ${L * 0.7} ${mid} ${L - 40} M${hip + 18} 400 C ${hip + 24} 520 ${ho + 20} 640 ${ho + 22} ${L - 70}`,
    seams: `M300 150 L300 352`,
    over: waist + loops + fly + pockets + pleats + cuff + hem,
    stitch: o.crease ? '' : '',
    lightStrength: 1.1,
  });
};

export const dressTrousers = trousers({ pleats: true, pocket: 'slant', crease: true, hemOut: 178, hemIn: 276 });
export const chinos = trousers({ pocket: 'slant', hemOut: 186, hemIn: 274 });
export const jeans = trousers({ pocket: 'jeans', pattern: 'denim', hemOut: 184, hemIn: 276, stitch: '#D9A25A' });
export const cargo = trousers({ pocket: 'cargo', hemOut: 172, hemIn: 282, pattern: 'canvas' });
export const joggers = trousers({ elastic: true, cuff: true, hemOut: 188, hemIn: 272, pocket: 'slant', len: 780 });
export const corduroys = trousers({ pocket: 'slant', pattern: 'cord', hemOut: 180, hemIn: 276 });
export const linenTrousers = trousers({ pocket: 'slant', pleats: true, hemOut: 160, hemIn: 280, hip: 158, pattern: 'canvas' });
export const wideLeg = trousers({ pleats: true, pocket: 'slant', hemOut: 104, hemIn: 276, hip: 160, len: 820 });
export const leggings: ArtFn = (look, uid) =>
  trousers({ elastic: true, hemOut: 200, hemIn: 276, hip: 176, len: 800, pocket: 'none' })(look, uid);

export const shorts: ArtFn = (look, uid) => {
  const o: TrouserOpts = { len: 360, hemOut: 150, hemIn: 292, pocket: 'slant', hip: 160 };
  const art = trousers(o)(look, uid);
  return { ...art, h: 400 };
};

// ---------------------------------------------------------------------------------------------
// skirts
// ---------------------------------------------------------------------------------------------

export const skirt: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const left = 'M300 18 L190 18 C186 70 176 120 150 200 C130 260 112 330 96 420 C150 442 230 450 300 446';
  return make(uid, look, 600, 470, {
    left,
    folds: 'M230 80 C220 180 190 300 160 410 M266 80 C262 200 252 320 246 440',
    seams: 'M300 120 V446',
    over:
      `<path d="M190 18 L410 18 L410 52 L190 52Z" fill="${shade(b, isDark(b) ? 0.06 : -0.05)}" stroke="${ink}" stroke-width="2.2"/>` +
      `<path d="M300 52 V120" stroke="${ink}" stroke-width="1.8"/>` +
      button(318, 36, b, 6) +
      both(`<path d="M190 60 C214 100 222 130 222 170" fill="none" stroke="${ink}" stroke-width="1.8" opacity=".7"/>`),
    stitch: 'M110 424 C160 440 230 440 296 436',
  });
};

export const midiSkirt: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const left = 'M300 18 L192 18 C190 80 180 150 160 260 C138 380 118 500 100 640 C160 664 240 668 300 664';
  const pleats = both(
    [0, 1, 2, 3, 4, 5]
      .map((i) => {
        const x = 200 + i * 17;
        const xe = 100 + i * 32;
        return `<path d="M${x} 56 C${x - 6} 240 ${xe + 10} 440 ${xe} 650" fill="none" stroke="${ink}" stroke-width="${i % 2 ? 1.2 : 2}" opacity="${i % 2 ? 0.35 : 0.6}"/>`;
      })
      .join(''),
  );
  return make(uid, look, 600, 690, {
    left,
    folds: 'M230 100 C220 300 180 480 150 630 M270 100 C266 300 250 480 240 650',
    over: `<path d="M192 18 L408 18 L408 56 L192 56Z" fill="${shade(b, isDark(b) ? 0.06 : -0.05)}" stroke="${ink}" stroke-width="2.2"/>` + pleats + button(300, 37, b, 5.5),
    lightStrength: 1.15,
  });
};

// ---------------------------------------------------------------------------------------------
// dresses
// ---------------------------------------------------------------------------------------------

export const dress: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const left = 'M300 120 C272 120 252 96 244 58 L214 60 C216 130 206 170 190 210 C196 260 214 300 214 330 C190 420 150 540 124 690 C180 714 250 718 300 714';
  return make(uid, look, 600, 740, {
    left,
    folds: 'M236 340 C220 470 190 590 164 690 M280 340 C276 480 268 600 262 700',
    seams: 'M214 330 C240 342 270 344 300 340 M190 210 C230 224 270 226 300 222',
    over:
      `<path d="M244 58 C258 42 342 42 356 58 C346 96 326 120 300 120 C274 120 254 96 244 58Z" fill="${shade(b, -0.4)}" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M244 58 C254 98 274 120 300 120 C326 120 346 98 356 58" fill="none" stroke="${ink}" stroke-width="2.2"/>` +
      `<path d="M300 338 L300 718" stroke="${ink}" stroke-width="0"/>` +
      `<path d="M206 326 C240 340 360 340 394 326" fill="none" stroke="${shade(b, isDark(b) ? 0.5 : -0.5)}" stroke-width="10" opacity=".9"/>`,
    stitch: 'M132 676 C180 698 250 702 300 698',
  });
};

export const gown: ArtFn = (look, uid) => {
  const art = dress(look, uid);
  return art;
};

export const jumpsuit: ArtFn = (look, uid) => {
  const b = look.base;
  const ink = edge(b);
  const left = 'M300 126 C272 126 252 100 244 58 L214 60 C218 130 208 170 194 210 C202 250 214 280 212 300 C184 400 176 560 172 780 L282 780 C284 640 294 500 300 420';
  return make(uid, look, 600, 810, {
    left,
    folds: 'M228 320 C230 500 226 660 224 760',
    seams: 'M212 300 C240 312 270 314 300 310',
    over:
      `<path d="M244 58 C258 42 342 42 356 58 C346 100 326 126 300 126 C274 126 254 100 244 58Z" fill="${shade(b, -0.4)}" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M206 296 C240 312 360 312 394 296 L394 322 C360 338 240 338 206 322Z" fill="${shade(b, isDark(b) ? 0.1 : -0.12)}" stroke="${ink}" stroke-width="2"/>` +
      `<path d="M300 420 V780" stroke="${ink}" stroke-width="0"/>`,
  });
};
