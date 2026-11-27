import { hexToHsl, hexToRgb, rgbToHex } from '../../engine/color-harmony';

/**
 * Tiny vector illustration toolkit. Every garment is authored as the LEFT half of a symmetric
 * outline (centre line x = 300 in a 600-unit-wide box) and mirrored, so shapes stay tidy and
 * authoring stays short. Fabric, lighting and stitching are layered on top with clip paths.
 */

export type PatternId =
  | 'solid'
  | 'pinstripe'
  | 'chalk'
  | 'check'
  | 'windowpane'
  | 'herringbone'
  | 'houndstooth'
  | 'stripe'
  | 'plaid'
  | 'dots'
  | 'denim'
  | 'cord'
  | 'tweed'
  | 'knit'
  | 'leather'
  | 'suede'
  | 'canvas';

export interface Look {
  base: string;
  pattern: PatternId;
  /** Secondary colour: soles, liners, buckle strap, stripe colour… */
  accent?: string;
  /** Metal hardware: silver, gold or gunmetal. */
  metal?: 'silver' | 'gold' | 'gunmetal';
}

export interface Art {
  w: number;
  h: number;
  defs: string;
  body: string;
}

export type ArtFn = (look: Look, uid: string) => Art;

// ---------------------------------------------------------------------------------------------
// colour helpers
// ---------------------------------------------------------------------------------------------

export function shade(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const k = amount < 0 ? 0 : 255;
  const a = Math.abs(amount);
  return rgbToHex(r + (k - r) * a, g + (k - g) * a, b + (k - b) * a);
}

export const isDark = (hex: string) => hexToHsl(hex).l < 0.34;
export const isLight = (hex: string) => hexToHsl(hex).l > 0.72;

/** Outline colour: a deeper version of the base, never pure black. */
export const edge = (hex: string) => shade(hex, isLight(hex) ? -0.42 : isDark(hex) ? 0.16 : -0.5);
/** Thread colour for stitching: contrasts a little with the base. */
export const thread = (hex: string) => shade(hex, isDark(hex) ? 0.34 : -0.26);
export const hiTone = (hex: string) => shade(hex, 0.3);
export const loTone = (hex: string) => shade(hex, -0.3);

export const METAL: Record<NonNullable<Look['metal']>, [string, string, string]> = {
  silver: ['#F4F5F7', '#B9BEC6', '#6D737C'],
  gold: ['#F6DE9B', '#C9A24B', '#7C5F20'],
  gunmetal: ['#8B9099', '#4C5058', '#24262B'],
};

// ---------------------------------------------------------------------------------------------
// geometry helpers
// ---------------------------------------------------------------------------------------------

export const MIRROR = 'translate(600 0) scale(-1 1)';

/** Draw something once on the left and once mirrored on the right. */
export const both = (inner: string) => `${inner}<g transform="${MIRROR}">${inner}</g>`;

export const f = (n: number) => Math.round(n * 10) / 10;

export const circle = (cx: number, cy: number, r: number, attrs = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" ${attrs}/>`;

// ---------------------------------------------------------------------------------------------
// fabric
// ---------------------------------------------------------------------------------------------

interface FabricOut {
  defs: string;
  /** SVG nodes painted inside the clip: the pattern layer. */
  paint: string;
}

/** Pattern tile + weave overlay for a base colour. */
export function fabric(uid: string, look: Look): FabricOut {
  const { base, pattern } = look;
  const dark = isDark(base);
  const line = dark ? shade(base, 0.42) : shade(base, -0.34);
  const soft = dark ? shade(base, 0.22) : shade(base, -0.16);
  const id = `${uid}-pat`;
  const accent = look.accent;
  let defs = '';
  let paint = '';
  const tile = (w: number, h: number, inner: string, extra = '') =>
    `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}" ${extra}>${inner}</pattern>`;

  switch (pattern) {
    case 'pinstripe':
      defs = tile(13, 20, `<rect x="0" y="0" width="1.5" height="20" fill="${accent ?? line}" opacity="${accent ? 0.9 : 0.55}"/>`);
      break;
    case 'chalk':
      defs = tile(24, 20, `<rect x="0" y="0" width="3.2" height="20" fill="${accent ?? line}" opacity="${accent ? 0.9 : 0.4}"/>`);
      break;
    case 'stripe':
      defs = tile(34, 20, `<rect x="0" y="0" width="14" height="20" fill="${accent ?? line}" opacity="${accent ? 1 : 0.4}"/>`);
      break;
    case 'check':
      defs = tile(
        30,
        30,
        `<rect width="30" height="30" fill="none"/><rect x="0" y="0" width="15" height="15" fill="${soft}" opacity=".55"/><rect x="15" y="15" width="15" height="15" fill="${soft}" opacity=".55"/><path d="M0 0H30M0 0V30" stroke="${line}" stroke-width="1" opacity=".5"/>`,
      );
      break;
    case 'windowpane':
      defs = tile(64, 64, `<path d="M0 0H64M0 0V64" stroke="${accent ?? line}" stroke-width="1.6" opacity="${accent ? 0.95 : 0.6}"/>`);
      break;
    case 'plaid':
      defs = tile(
        72,
        72,
        `<rect x="0" y="0" width="72" height="22" fill="${accent ?? line}" opacity=".3"/><rect x="0" y="0" width="22" height="72" fill="${accent ?? line}" opacity=".3"/><path d="M36 0V72M0 36H72" stroke="${accent ?? line}" stroke-width="1.4" opacity=".6"/>`,
      );
      break;
    case 'dots':
      defs = tile(26, 26, `<circle cx="7" cy="7" r="2.6" fill="${accent ?? line}" opacity=".85"/><circle cx="20" cy="20" r="2.6" fill="${accent ?? line}" opacity=".85"/>`);
      break;
    case 'herringbone':
      defs = tile(
        18,
        14,
        `<path d="M0 7L9 0L18 7M0 14L9 7L18 14" fill="none" stroke="${line}" stroke-width="1.5" opacity=".42"/>`,
      );
      break;
    case 'houndstooth':
      defs = tile(
        24,
        24,
        `<path d="M0 0H12V12H0Z M12 12H24V24H12Z" fill="${line}" opacity=".5"/><path d="M12 0L24 12H12Z M0 12L12 24H0Z" fill="${line}" opacity=".3"/>`,
      );
      break;
    case 'denim':
      defs = tile(5, 5, `<path d="M-1 6L6 -1" stroke="${line}" stroke-width="1.1" opacity=".22"/>`);
      break;
    case 'cord':
      defs = tile(9, 20, `<rect x="0" y="0" width="3.2" height="20" fill="${line}" opacity=".3"/><rect x="4.4" y="0" width="1.4" height="20" fill="${hiTone(base)}" opacity=".22"/>`);
      break;
    case 'knit':
      defs = tile(
        14,
        14,
        `<path d="M7 0L2 7L7 14 M7 0L12 7L7 14" fill="none" stroke="${line}" stroke-width="1.7" opacity=".34" stroke-linecap="round"/>`,
      );
      break;
    case 'canvas':
      defs = tile(4, 4, `<path d="M0 0L4 4M4 0L0 4" stroke="${line}" stroke-width=".7" opacity=".22"/>`);
      break;
    default:
      defs = '';
  }
  if (defs) paint += `<rect x="-20" y="-20" width="700" height="1100" fill="url(#${id})"/>`;

  const grain =
    pattern === 'leather' || pattern === 'suede'
      ? { freq: pattern === 'suede' ? 0.95 : 0.55, a: pattern === 'suede' ? 0.2 : 0.22, oct: 3 }
      : pattern === 'tweed'
        ? { freq: 0.8, a: 0.34, oct: 2 }
        : pattern === 'denim'
          ? { freq: 0.7, a: 0.2, oct: 2 }
          : pattern === 'knit'
            ? { freq: 0.55, a: 0.12, oct: 2 }
            : { freq: 0.85, a: 0.1, oct: 2 };

  defs += `<filter id="${uid}-grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${grain.freq}" numOctaves="${grain.oct}" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${grain.a} 0"/></filter>`;
  paint += `<rect x="-20" y="-20" width="700" height="1100" filter="url(#${uid}-grain)"/>`;
  if (pattern === 'tweed') {
    defs += `<filter id="${uid}-fleck" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="1" seed="4"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 -.18"/></filter>`;
    paint += `<rect x="-20" y="-20" width="700" height="1100" filter="url(#${uid}-fleck)" opacity=".4"/>`;
  }
  return { defs, paint };
}

/** Soft light across the garment: left rim shadow, centre sheen, right rim shadow. */
export function lighting(uid: string, strength = 1): { defs: string; paint: string } {
  const s = strength;
  const defs = `<linearGradient id="${uid}-lx" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="${0.2 * s}"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${0.09 * s}"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${0.22 * s}"/></linearGradient><linearGradient id="${uid}-ly" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${0.1 * s}"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${0.14 * s}"/></linearGradient>`;
  const paint = `<rect x="-20" y="-20" width="700" height="1100" fill="url(#${uid}-lx)"/><rect x="-20" y="-20" width="700" height="1100" fill="url(#${uid}-ly)"/>`;
  return { defs, paint };
}

export interface BodySpec {
  /** Closed LEFT half outline (from the top centre, counter-clockwise, back to the bottom centre). */
  left: string;
  /** Extra painted on top of the fabric but inside the clip: seams, folds (drawn mirrored). */
  seams?: string;
  /** Soft shadow strokes inside the clip (drawn mirrored, blurred). */
  folds?: string;
  /** Stitching lines (dashed, mirrored). */
  stitch?: string;
  /** Anything drawn before the body (collar back, lining). Not clipped, not mirrored. */
  under?: string;
  /** Anything drawn on top (collars, buttons, pockets…). Not clipped. */
  over?: string;
  lightStrength?: number;
  /** Outline thickness. */
  line?: number;
  /** Skip drawing the pattern (e.g. when a part is drawn separately). */
  noPattern?: boolean;
  /** Asymmetric shape: draw `left` as the whole outline, no mirroring (shoes, hats, bags…). */
  solo?: boolean;
}

/** Compose a full garment body: fill, fabric, lighting, folds, stitch and outline. */
export function body(uid: string, look: Look, spec: BodySpec): { defs: string; body: string } {
  const fab = fabric(uid, look);
  const lit = lighting(uid, spec.lightStrength ?? 1);
  const clip = `${uid}-clip`;
  const ink = edge(look.base);
  const th = thread(look.base);
  const mir = (inner: string) => (spec.solo ? inner : both(inner));
  const defs = `${fab.defs}${lit.defs}<clipPath id="${clip}"><path d="${spec.left}"/>${spec.solo ? '' : `<path d="${spec.left}" transform="${MIRROR}"/>`}</clipPath><filter id="${uid}-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>`;
  const fillBoth = mir(`<path d="${spec.left}" fill="${look.base}"/>`);
  const strokeBoth = mir(`<path d="${spec.left}" fill="none" stroke="${ink}" stroke-width="${spec.line ?? 2.4}" stroke-linejoin="round" stroke-linecap="round"/>`);
  const folds = spec.folds
    ? `<g filter="url(#${uid}-soft)" opacity=".5" fill="none" stroke="${shade(look.base, -0.55)}" stroke-width="9" stroke-linecap="round">${mir(spec.folds)}</g>`
    : '';
  const seams = spec.seams ? `<g fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" opacity=".75">${mir(spec.seams)}</g>` : '';
  const stitch = spec.stitch
    ? `<g fill="none" stroke="${th}" stroke-width="1.5" stroke-dasharray="5 4" stroke-linecap="round" opacity=".85">${mir(spec.stitch)}</g>`
    : '';
  const inner = `<g clip-path="url(#${clip})">${spec.noPattern ? '' : fab.paint}${lit.paint}${folds}</g>`;
  return {
    defs,
    body: `${spec.under ?? ''}${fillBoth}${inner}${seams}${stitch}${strokeBoth}${spec.over ?? ''}`,
  };
}

// ---------------------------------------------------------------------------------------------
// small reusable parts
// ---------------------------------------------------------------------------------------------

/** Four-hole button. */
export function button(cx: number, cy: number, base: string, r = 7.5, holes = true): string {
  const fill = isDark(base) ? shade(base, 0.2) : shade(base, -0.2);
  const rim = shade(fill, -0.4);
  return (
    `<g><circle cx="${f(cx)}" cy="${f(cy)}" r="${r}" fill="${fill}" stroke="${rim}" stroke-width="1.4"/>` +
    `<circle cx="${f(cx - 0.9)}" cy="${f(cy - 0.9)}" r="${f(r * 0.72)}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1"/>` +
    (holes
      ? `<g fill="${rim}"><circle cx="${f(cx - r * 0.32)}" cy="${f(cy - r * 0.32)}" r="1.15"/><circle cx="${f(cx + r * 0.32)}" cy="${f(cy - r * 0.32)}" r="1.15"/><circle cx="${f(cx - r * 0.32)}" cy="${f(cy + r * 0.32)}" r="1.15"/><circle cx="${f(cx + r * 0.32)}" cy="${f(cy + r * 0.32)}" r="1.15"/></g>`
      : '') +
    `</g>`
  );
}

/** Metal hardware gradient fill id (defs returned alongside). */
export function metalDefs(uid: string, metal: NonNullable<Look['metal']>): string {
  const [hi, mid, lo] = METAL[metal];
  return `<linearGradient id="${uid}-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${mid}"/><stop offset=".7" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></linearGradient>`;
}

export function svgDoc(art: Art, pad = 0): string {
  const w = art.w + pad * 2;
  const h = art.h + pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${w} ${h}" width="${w}" height="${h}"><defs>${art.defs}</defs>${art.body}</svg>`;
}

/** Place an art piece inside another (used for suit composites). */
export function place(art: Art, x: number, y: number, scale: number): string {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${scale})">${art.body}</g>`;
}
