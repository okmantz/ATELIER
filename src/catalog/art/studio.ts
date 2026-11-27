import type { Art, Look } from './core';

/**
 * "Studio finish": turns the flat vector artwork into a soft-lit product render.
 *  1. a blurred copy of the silhouette is used as a height map, so every garment gains real volume;
 *  2. a fine fabric / leather bump texture catches the light like cloth;
 *  3. a contact shadow grounds the piece.
 * Pure SVG filters — no assets, works offline, rasterises identically in Chrome, Safari and Firefox.
 */
export function studioFinish(art: Art, uid: string, look: Look): Art {
  const p = look.pattern;
  const leather = p === 'leather' || p === 'suede';
  const knit = p === 'knit';
  const rough = p === 'tweed' || p === 'denim' || p === 'cord' || knit || p === 'canvas';
  const freq = knit ? 0.55 : p === 'denim' ? 0.9 : p === 'tweed' ? 0.7 : leather ? 0.35 : 1.4;
  const pale = look.base.length === 7 && parseInt(look.base.slice(1, 3), 16) + parseInt(look.base.slice(3, 5), 16) + parseInt(look.base.slice(5, 7), 16) > 600;
  const bump = (rough ? 2.2 : leather ? 1.6 : 0.9) * (pale ? 0.45 : 1);
  const suede = (look.pattern as string) === 'suede';
  const spec = suede ? 0.04 : leather ? 0.85 : 0.14;
  const vol = Math.max(art.w, art.h) / 60;
  const f = `${uid}-st`;
  const defs = `${art.defs}
<filter id="${f}" x="-8%" y="-8%" width="116%" height="124%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="${vol}" result="h1"/>
  <feGaussianBlur in="SourceAlpha" stdDeviation="${vol * 0.35}" result="h2"/>
  <feComposite in="h1" in2="h2" operator="arithmetic" k1="0" k2="0.65" k3="0.35" k4="0" result="hm"/>
  <feDiffuseLighting in="hm" surfaceScale="${(vol * 0.38).toFixed(1)}" diffuseConstant="1.0" lighting-color="#ffffff" result="vlit">
    <feDistantLight azimuth="235" elevation="52"/>
  </feDiffuseLighting>
  <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="11" result="nz"/>
  <feDiffuseLighting in="nz" surfaceScale="${bump}" diffuseConstant="1" lighting-color="#ffffff" result="tlit">
    <feDistantLight azimuth="235" elevation="60"/>
  </feDiffuseLighting>
  <feTurbulence type="fractalNoise" baseFrequency="0.004 0.012" numOctaves="2" seed="5" result="drape"/>
  <feDiffuseLighting in="drape" surfaceScale="${(vol * 0.22).toFixed(1)}" diffuseConstant="1" lighting-color="#ffffff" result="dlit">
    <feDistantLight azimuth="215" elevation="48"/>
  </feDiffuseLighting>
  <feComposite in="vlit" in2="tlit" operator="arithmetic" k1="0.95" k2="0.14" k3="0.14" k4="-0.1" result="light0"/>
  <feComposite in="light0" in2="dlit" operator="arithmetic" k1="0.97" k2="0.05" k3="0.04" k4="-0.02" result="light"/>
  <feBlend in="SourceGraphic" in2="light" mode="multiply" result="lit"/>
  <feSpecularLighting in="hm" surfaceScale="${(vol * 0.7).toFixed(1)}" specularConstant="${spec}" specularExponent="${leather ? 34 : 22}" lighting-color="#ffffff" result="sp">
    <feDistantLight azimuth="235" elevation="55"/>
  </feSpecularLighting>
  <feComposite in="sp" in2="SourceAlpha" operator="in" result="spc"/>
  <feComposite in="lit" in2="spc" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="fin"/>
  <feComposite in="fin" in2="SourceAlpha" operator="in" result="body"/>
  <feGaussianBlur in="SourceAlpha" stdDeviation="${vol * 0.9}" result="sb"/>
  <feOffset in="sb" dx="${vol * 0.6}" dy="${vol * 1.1}" result="so"/>
  <feColorMatrix in="so" type="matrix" values="0 0 0 0 0.08  0 0 0 0 0.06  0 0 0 0 0.04  0 0 0 0.34 0" result="sh"/>
  <feMerge><feMergeNode in="sh"/><feMergeNode in="body"/></feMerge>
</filter>`;
  return { ...art, defs, body: `<g filter="url(#${f})">${art.body}</g>` };
}
