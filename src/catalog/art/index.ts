import type { ArtFn } from './core';
import * as tops from './tops';
import * as outer from './outer';
import * as bottoms from './bottoms';
import * as shoes from './shoes';
import * as acc from './accessories';

export const ART = {
  tee: tops.tee, tank: tops.tank, polo: tops.polo, henley: tops.henley, longTee: tops.longTee,
  sweater: tops.sweater, vSweater: tops.vSweater, turtleneck: tops.turtleneck, quarterZip: tops.quarterZip,
  cardigan: tops.cardigan, hoodie: tops.hoodie, sweatshirt: tops.sweatshirt, dressShirt: tops.dressShirt,
  oxfordShirt: tops.oxfordShirt, blouse: tops.blouse, waistcoat: tops.waistcoat,
  blazer: outer.blazer, peakJacket: outer.peakJacket, doubleBreasted: outer.doubleBreasted, tuxedoJacket: outer.tuxedoJacket,
  denimJacket: outer.denimJacket, leatherJacket: outer.leatherJacket, bomber: outer.bomber, overshirt: outer.overshirt,
  overcoat: outer.overcoat, woolCoat: outer.woolCoat, peacoat: outer.peacoat, trench: outer.trench,
  raincoat: outer.raincoat, puffer: outer.puffer, parka: outer.parka,
  dressTrousers: bottoms.dressTrousers, chinos: bottoms.chinos, jeans: bottoms.jeans, cargo: bottoms.cargo,
  joggers: bottoms.joggers, corduroys: bottoms.corduroys, linenTrousers: bottoms.linenTrousers, wideLeg: bottoms.wideLeg,
  leggings: bottoms.leggings, shorts: bottoms.shorts, skirt: bottoms.skirt, midiSkirt: bottoms.midiSkirt,
  dress: bottoms.dress, gown: bottoms.gown, jumpsuit: bottoms.jumpsuit,
  oxford: shoes.oxford, derby: shoes.derby, brogue: shoes.brogue, monk: shoes.monk, loafer: shoes.loafer,
  chelsea: shoes.chelsea, workBoot: shoes.workBoot, sneaker: shoes.sneaker, sandal: shoes.sandal, heel: shoes.heel,
  pump: shoes.pump, flat: shoes.flat, ankleBoot: shoes.ankleBoot,
  dressBelt: acc.dressBelt, casualBelt: acc.casualBelt, braidedBelt: acc.braidedBelt,
  fedora: acc.fedora, baseballCap: acc.baseballCap, flatCap: acc.flatCap, beanie: acc.beanie, bucketHat: acc.bucketHat,
  tie: acc.tie, bowTie: acc.bowTie, pocketSquare: acc.pocketSquare, scarf: acc.scarf, watch: acc.watch,
  sunglasses: acc.sunglasses, aviators: acc.aviators, gloves: acc.gloves, bag: acc.bag, briefcase: acc.briefcase,
  necklace: acc.necklace, earrings: acc.earrings, bracelet: acc.bracelet, ring: acc.ring, cufflinks: acc.cufflinks,
  suspenders: acc.suspenders, socks: acc.socks,
} satisfies Record<string, ArtFn>;

export type ArtKind = keyof typeof ART;
