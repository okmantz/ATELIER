import type { GarmentCategory, GarmentFields, Gender, Occasion, SeasonName } from '../types';
import { defaultLayerFor, defaultSeasonsFor, findSub } from '../data/taxonomy';
import { nearestColorName } from '../data/palette';
import type { Look, PatternId } from './art/core';
import type { ArtKind } from './art';

export type GroupId = 'suits' | 'tops' | 'bottoms' | 'outerwear' | 'shoes' | 'belts' | 'hats' | 'accessories' | 'women';

export const GROUPS: { id: GroupId; label: string; blurb: string }[] = [
  { id: 'suits', label: 'Suits & blazers', blurb: '2- and 3-piece suits, tuxedos, blazers' },
  { id: 'tops', label: 'Shirts & knits', blurb: 'Tees, shirts, sweaters, hoodies' },
  { id: 'bottoms', label: 'Pants', blurb: 'Trousers, chinos, jeans, shorts' },
  { id: 'outerwear', label: 'Jackets & coats', blurb: 'Leather, denim, overcoats, parkas' },
  { id: 'shoes', label: 'Shoes', blurb: 'Dress shoes, boots, sneakers' },
  { id: 'belts', label: 'Belts', blurb: 'Black, brown, tan, braided' },
  { id: 'hats', label: 'Hats', blurb: 'Fedoras, caps, beanies' },
  { id: 'accessories', label: 'Accessories', blurb: 'Ties, watches, bags, eyewear' },
  { id: 'women', label: 'Dresses & skirts', blurb: 'Dresses, skirts, heels, jewellery' },
];

export interface ColorDef {
  name: string;
  hex: string;
  pattern?: PatternId;
  accent?: string;
  metal?: Look['metal'];
  /** Appended to the garment name, e.g. "suede". */
  word?: string;
}

export interface PieceDef {
  art: ArtKind;
  category: GarmentCategory;
  sub: string;
  noun: string;
}

export interface CatType {
  id: string;
  group: GroupId;
  label: string;
  blurb?: string;
  gender: Gender;
  pieces: PieceDef[];
  pattern: PatternId;
  colors: ColorDef[];
  preview?: 'suit2' | 'suit3';
  metal?: Look['metal'];
  seasons?: SeasonName[];
  occasions?: Occasion[];
  keywords?: string;
}

// ---------------------------------------------------------------------------------------------
// colour library
// ---------------------------------------------------------------------------------------------

const LIB: Record<string, string> = {
  Black: '#17171A', Midnight: '#151B30', Navy: '#1F2A44', Blue: '#34548C', 'Light blue': '#8FAED3', Sky: '#B7CDE6',
  Charcoal: '#3A3D42', Grey: '#7F838A', 'Light grey': '#B8BCC2', White: '#F3F1EB', Cream: '#E8DDC6', Ivory: '#F1E9DA',
  Beige: '#D4BFA0', Stone: '#CDB99A', Khaki: '#C2AD86', Tan: '#B39270', Camel: '#B5864F', Cognac: '#9A5B2E',
  Brown: '#6B4A32', 'Dark brown': '#3E2B20', Chocolate: '#3E2B20', Burgundy: '#5B1F2E', Oxblood: '#4A1A22', Red: '#B3262E',
  Rust: '#B05A2C', Orange: '#DD7A2B', Mustard: '#D1A12E', Yellow: '#EBD04B', Olive: '#6B6F3C', Sage: '#A3B18A',
  Green: '#2F5A3E', Forest: '#2F4A3A', Teal: '#2A7F7F', Pink: '#E3A1B2', Blush: '#EBCBC6', Lavender: '#B9A7D6',
  Purple: '#5E3F7E', Indigo: '#232F4A', Denim: '#3E5C86', 'Light wash': '#7C9CC4', 'Washed black': '#3A3A3D', Nude: '#D9BBA0',
  Gold: '#C9A24B', Silver: '#C3C6CB',
};

const col = (names: string[], extra: Partial<ColorDef> = {}): ColorDef[] => names.map((n) => ({ name: n, hex: LIB[n], ...extra }));

const SUIT_COLORS = ['Black', 'Midnight', 'Navy', 'Blue', 'Light blue', 'Charcoal', 'Grey', 'Light grey', 'Brown', 'Tan', 'Cream', 'Olive', 'Green', 'Burgundy'];
const NEUTRALS = ['Black', 'Charcoal', 'Grey', 'Light grey', 'White', 'Cream', 'Navy'];
const PANTS_COLORS = ['Black', 'Charcoal', 'Grey', 'Light grey', 'Navy', 'Midnight', 'Brown', 'Tan', 'Beige', 'Cream', 'Olive', 'Burgundy', 'Green'];
const CHINO_COLORS = ['Khaki', 'Stone', 'Navy', 'Olive', 'Black', 'Charcoal', 'Grey', 'Tan', 'Camel', 'Brown', 'White', 'Cream', 'Sage', 'Burgundy', 'Light blue'];
const LEATHER = ['Black', 'Dark brown', 'Brown', 'Cognac', 'Tan', 'Burgundy'];
const TEE_COLORS = ['White', 'Black', 'Charcoal', 'Grey', 'Navy', 'Blue', 'Sky', 'Olive', 'Forest', 'Burgundy', 'Red', 'Mustard', 'Cream', 'Tan', 'Pink'];
const KNIT_COLORS = ['Black', 'Charcoal', 'Grey', 'Light grey', 'Navy', 'Blue', 'Cream', 'Camel', 'Brown', 'Olive', 'Forest', 'Burgundy', 'Rust', 'Mustard'];

// ---------------------------------------------------------------------------------------------
// type definitions
// ---------------------------------------------------------------------------------------------

const one = (art: ArtKind, category: GarmentCategory, sub: string, noun: string): PieceDef[] => [{ art, category, sub, noun }];

const JACKET = (art: ArtKind, noun = 'suit jacket'): PieceDef => ({ art, category: 'outerwear', sub: 'Blazer', noun });
const VEST: PieceDef = { art: 'waistcoat', category: 'tops', sub: 'Waistcoat', noun: 'suit waistcoat' };
const TROUSERS: PieceDef = { art: 'dressTrousers', category: 'bottoms', sub: 'Dress trousers', noun: 'suit trousers' };

const t = (x: CatType): CatType => x;

export const TYPES: CatType[] = [
  // ---------------------------------------------------------------- suits
  t({ id: 'suit-3', group: 'suits', label: '3-piece suit', blurb: 'Jacket + waistcoat + trousers', gender: 'unisex', pieces: [JACKET('blazer'), VEST, TROUSERS], pattern: 'solid', colors: col(SUIT_COLORS), preview: 'suit3', occasions: ['business', 'formal', 'date'], keywords: 'suit three piece' }),
  t({ id: 'suit-2', group: 'suits', label: '2-piece suit', blurb: 'Jacket + trousers', gender: 'unisex', pieces: [JACKET('blazer'), TROUSERS], pattern: 'solid', colors: col(SUIT_COLORS), preview: 'suit2', occasions: ['business', 'formal', 'date'], keywords: 'suit two piece' }),
  t({ id: 'suit-3-pin', group: 'suits', label: 'Pinstripe 3-piece suit', blurb: 'Jacket + waistcoat + trousers', gender: 'unisex', pieces: [JACKET('blazer'), VEST, TROUSERS], pattern: 'pinstripe', colors: col(['Navy', 'Charcoal', 'Black', 'Grey', 'Brown', 'Midnight']), preview: 'suit3', occasions: ['business', 'formal'], keywords: 'suit pinstripe three piece' }),
  t({ id: 'suit-2-pin', group: 'suits', label: 'Pinstripe 2-piece suit', blurb: 'Jacket + trousers', gender: 'unisex', pieces: [JACKET('blazer'), TROUSERS], pattern: 'pinstripe', colors: col(['Navy', 'Charcoal', 'Black', 'Grey', 'Brown', 'Midnight']), preview: 'suit2', occasions: ['business', 'formal'], keywords: 'suit pinstripe two piece' }),
  t({ id: 'suit-check', group: 'suits', label: 'Check suit', blurb: 'Jacket + trousers in a windowpane check', gender: 'unisex', pieces: [JACKET('blazer'), TROUSERS], pattern: 'check', colors: col(['Grey', 'Brown', 'Navy', 'Tan', 'Green', 'Light grey']), preview: 'suit2', occasions: ['business', 'casual', 'date'], keywords: 'suit check plaid windowpane' }),
  t({ id: 'suit-herring', group: 'suits', label: 'Herringbone 3-piece suit', blurb: 'Jacket + waistcoat + trousers', gender: 'unisex', pieces: [JACKET('blazer'), VEST, TROUSERS], pattern: 'herringbone', colors: col(['Grey', 'Charcoal', 'Brown', 'Navy', 'Olive']), preview: 'suit3', seasons: ['autumn', 'winter', 'spring'], occasions: ['business', 'formal'], keywords: 'suit herringbone tweed' }),
  t({ id: 'suit-db', group: 'suits', label: 'Double-breasted suit', blurb: 'Peak-lapel jacket + trousers', gender: 'unisex', pieces: [JACKET('doubleBreasted'), TROUSERS], pattern: 'solid', colors: col(['Navy', 'Charcoal', 'Black', 'Grey', 'Light grey', 'Brown', 'Midnight']), preview: 'suit2', occasions: ['business', 'formal'], keywords: 'suit double breasted' }),
  t({ id: 'tux', group: 'suits', label: 'Tuxedo', blurb: 'Satin-lapel jacket + trousers', gender: 'unisex', pieces: [JACKET('tuxedoJacket', 'tuxedo jacket'), { ...TROUSERS, noun: 'tuxedo trousers' }], pattern: 'solid', colors: col(['Black', 'Midnight', 'Ivory', 'Burgundy', 'Navy']), preview: 'suit2', occasions: ['formal', 'date'], keywords: 'tux tuxedo dinner black tie' }),
  t({ id: 'blazer', group: 'suits', label: 'Blazer', blurb: 'Single-breasted, notch lapel', gender: 'unisex', pieces: one('blazer', 'outerwear', 'Blazer', 'blazer'), pattern: 'solid', colors: col(['Navy', 'Black', 'Charcoal', 'Grey', 'Camel', 'Tan', 'Brown', 'Olive', 'Green', 'Burgundy', 'Light blue', 'Cream', 'White', 'Blue']), occasions: ['business', 'casual', 'date'], keywords: 'blazer sport coat jacket' }),
  t({ id: 'blazer-check', group: 'suits', label: 'Check & tweed blazer', gender: 'unisex', pieces: one('blazer', 'outerwear', 'Blazer', 'blazer'), pattern: 'check', colors: [...col(['Grey', 'Brown', 'Navy', 'Tan', 'Green']), ...col(['Brown', 'Grey', 'Olive'], { pattern: 'tweed', word: 'tweed' }), ...col(['Black', 'Navy'], { pattern: 'houndstooth', word: 'houndstooth' })], occasions: ['business', 'casual'], keywords: 'blazer check plaid tweed houndstooth' }),
  t({ id: 'blazer-peak', group: 'suits', label: 'Peak-lapel jacket', gender: 'unisex', pieces: one('peakJacket', 'outerwear', 'Blazer', 'peak-lapel jacket'), pattern: 'solid', colors: col(['Black', 'Navy', 'Charcoal', 'Grey', 'Burgundy', 'Midnight', 'Cream']), occasions: ['formal', 'business', 'date'], keywords: 'jacket peak lapel' }),
  t({ id: 'waistcoat', group: 'suits', label: 'Waistcoat', blurb: 'Single piece, for mixing', gender: 'unisex', pieces: one('waistcoat', 'tops', 'Waistcoat', 'waistcoat'), pattern: 'solid', colors: col(SUIT_COLORS), occasions: ['business', 'formal', 'date'], keywords: 'vest waistcoat' }),

  // ---------------------------------------------------------------- tops
  t({ id: 'tee', group: 'tops', label: 'T-shirt', gender: 'unisex', pieces: one('tee', 'tops', 'T-shirt', 't-shirt'), pattern: 'solid', colors: col(TEE_COLORS), keywords: 'tee tshirt' }),
  t({ id: 'tee-stripe', group: 'tops', label: 'Striped long-sleeve tee', gender: 'unisex', pieces: one('longTee', 'tops', 'Long-sleeve tee', 'long-sleeve tee'), pattern: 'stripe', colors: col(['Navy', 'Black', 'Blue', 'Red', 'Olive', 'Burgundy']), keywords: 'breton stripe' }),
  t({ id: 'polo', group: 'tops', label: 'Polo', gender: 'unisex', pieces: one('polo', 'tops', 'Polo', 'polo shirt'), pattern: 'solid', colors: col(['White', 'Black', 'Navy', 'Blue', 'Sky', 'Grey', 'Olive', 'Burgundy', 'Forest', 'Cream', 'Red']) }),
  t({ id: 'henley', group: 'tops', label: 'Henley', gender: 'men', pieces: one('henley', 'tops', 'Henley', 'henley'), pattern: 'solid', colors: col(['Grey', 'Black', 'Navy', 'Cream', 'Olive', 'Burgundy', 'Charcoal', 'Mustard']) }),
  t({ id: 'longtee', group: 'tops', label: 'Long-sleeve tee', gender: 'unisex', pieces: one('longTee', 'tops', 'Long-sleeve tee', 'long-sleeve tee'), pattern: 'solid', colors: col(TEE_COLORS.slice(0, 10)) }),
  t({ id: 'tank', group: 'tops', label: 'Tank top', gender: 'unisex', pieces: one('tank', 'tops', 'Tank', 'tank top'), pattern: 'solid', colors: col(['White', 'Black', 'Grey', 'Navy', 'Cream', 'Blush', 'Olive']), seasons: ['spring', 'summer'] }),
  t({ id: 'dress-shirt', group: 'tops', label: 'Dress shirt', blurb: 'Spread collar, French-cuff style', gender: 'unisex', pieces: one('dressShirt', 'tops', 'Dress shirt', 'dress shirt'), pattern: 'solid', colors: col(['White', 'Light blue', 'Sky', 'Blue', 'Pink', 'Lavender', 'Cream', 'Grey', 'Black', 'Navy', 'Sage']), occasions: ['business', 'formal', 'date'] }),
  t({ id: 'dress-shirt-stripe', group: 'tops', label: 'Striped dress shirt', gender: 'unisex', pieces: one('dressShirt', 'tops', 'Dress shirt', 'dress shirt'), pattern: 'pinstripe', colors: col(['White', 'Light blue', 'Sky', 'Pink', 'Cream']).map((c) => ({ ...c, accent: '#34548C' })), occasions: ['business', 'formal'], keywords: 'shirt stripe' }),
  t({ id: 'dress-shirt-check', group: 'tops', label: 'Check shirt', gender: 'unisex', pieces: one('dressShirt', 'tops', 'Dress shirt', 'check shirt'), pattern: 'check', colors: col(['White', 'Light blue', 'Pink', 'Sage', 'Cream']), occasions: ['business', 'casual'], keywords: 'gingham plaid' }),
  t({ id: 'oxford', group: 'tops', label: 'Oxford shirt', blurb: 'Button-down collar', gender: 'unisex', pieces: one('oxfordShirt', 'tops', 'Oxford shirt', 'oxford shirt'), pattern: 'solid', colors: col(['White', 'Light blue', 'Blue', 'Pink', 'Cream', 'Navy', 'Sage', 'Grey', 'Olive']), occasions: ['business', 'casual', 'date'] }),
  t({ id: 'sweater', group: 'tops', label: 'Crewneck sweater', gender: 'unisex', pieces: one('sweater', 'tops', 'Sweater', 'sweater'), pattern: 'solid', colors: col(KNIT_COLORS), keywords: 'jumper knit' }),
  t({ id: 'sweater-v', group: 'tops', label: 'V-neck sweater', gender: 'unisex', pieces: one('vSweater', 'tops', 'Sweater', 'v-neck sweater'), pattern: 'solid', colors: col(KNIT_COLORS.slice(0, 10)), keywords: 'jumper knit' }),
  t({ id: 'turtleneck', group: 'tops', label: 'Turtleneck', gender: 'unisex', pieces: one('turtleneck', 'tops', 'Turtleneck', 'turtleneck'), pattern: 'solid', colors: col(['Black', 'Charcoal', 'Grey', 'Cream', 'Camel', 'Navy', 'Burgundy', 'Olive', 'Brown']) }),
  t({ id: 'cardigan', group: 'tops', label: 'Cardigan', gender: 'unisex', pieces: one('cardigan', 'tops', 'Cardigan', 'cardigan'), pattern: 'solid', colors: col(['Grey', 'Charcoal', 'Navy', 'Camel', 'Cream', 'Black', 'Burgundy', 'Forest', 'Blush']) }),
  t({ id: 'quarterzip', group: 'tops', label: 'Quarter-zip', gender: 'unisex', pieces: one('quarterZip', 'tops', 'Quarter-zip', 'quarter-zip'), pattern: 'solid', colors: col(['Navy', 'Grey', 'Charcoal', 'Black', 'Forest', 'Burgundy', 'Cream']) }),
  t({ id: 'hoodie', group: 'tops', label: 'Hoodie', gender: 'unisex', pieces: one('hoodie', 'tops', 'Hoodie', 'hoodie'), pattern: 'solid', colors: col(['Black', 'Charcoal', 'Grey', 'Navy', 'Cream', 'Olive', 'Burgundy', 'Forest', 'Blue']) }),
  t({ id: 'sweatshirt', group: 'tops', label: 'Sweatshirt', gender: 'unisex', pieces: one('sweatshirt', 'tops', 'Sweatshirt', 'sweatshirt'), pattern: 'solid', colors: col(['Grey', 'Black', 'Navy', 'Cream', 'Olive', 'Burgundy', 'Blue', 'Pink']) }),
  t({ id: 'blouse', group: 'tops', label: 'Blouse', gender: 'women', pieces: one('blouse', 'tops', 'Blouse', 'blouse'), pattern: 'solid', colors: col(['Ivory', 'White', 'Black', 'Blush', 'Sky', 'Sage', 'Navy', 'Burgundy', 'Lavender']), occasions: ['business', 'date', 'formal'] }),

  // ---------------------------------------------------------------- bottoms
  t({ id: 'trousers', group: 'bottoms', label: 'Dress trousers', blurb: 'Pleated, creased', gender: 'unisex', pieces: one('dressTrousers', 'bottoms', 'Dress trousers', 'trousers'), pattern: 'solid', colors: col(PANTS_COLORS), occasions: ['business', 'formal', 'date'], keywords: 'pants slacks' }),
  t({ id: 'trousers-pin', group: 'bottoms', label: 'Pinstripe trousers', gender: 'unisex', pieces: one('dressTrousers', 'bottoms', 'Dress trousers', 'trousers'), pattern: 'pinstripe', colors: col(['Navy', 'Charcoal', 'Black', 'Grey', 'Brown']), occasions: ['business', 'formal'] }),
  t({ id: 'trousers-check', group: 'bottoms', label: 'Check trousers', gender: 'unisex', pieces: one('dressTrousers', 'bottoms', 'Dress trousers', 'trousers'), pattern: 'check', colors: col(['Grey', 'Brown', 'Navy', 'Tan', 'Green']), occasions: ['business', 'casual'] }),
  t({ id: 'chinos', group: 'bottoms', label: 'Chinos', gender: 'unisex', pieces: one('chinos', 'bottoms', 'Chinos', 'chinos'), pattern: 'solid', colors: col(CHINO_COLORS) }),
  t({ id: 'jeans', group: 'bottoms', label: 'Jeans', gender: 'unisex', pieces: one('jeans', 'bottoms', 'Jeans', 'jeans'), pattern: 'denim', colors: col(['Indigo', 'Denim', 'Light wash', 'Black', 'Washed black', 'Grey', 'White', 'Brown']), keywords: 'denim' }),
  t({ id: 'corduroys', group: 'bottoms', label: 'Corduroys', gender: 'unisex', pieces: one('corduroys', 'bottoms', 'Corduroys', 'corduroys'), pattern: 'cord', colors: col(['Brown', 'Tan', 'Camel', 'Olive', 'Navy', 'Burgundy', 'Cream', 'Forest', 'Rust']), seasons: ['autumn', 'winter', 'spring'], keywords: 'cords' }),
  t({ id: 'linen', group: 'bottoms', label: 'Linen trousers', gender: 'unisex', pieces: one('linenTrousers', 'bottoms', 'Linen trousers', 'linen trousers'), pattern: 'canvas', colors: col(['Cream', 'White', 'Beige', 'Sage', 'Sky', 'Tan', 'Navy', 'Olive']), seasons: ['spring', 'summer'] }),
  t({ id: 'cargo', group: 'bottoms', label: 'Cargo pants', gender: 'unisex', pieces: one('cargo', 'bottoms', 'Cargo pants', 'cargo pants'), pattern: 'solid', colors: col(['Olive', 'Black', 'Khaki', 'Grey', 'Navy', 'Brown', 'Stone']) }),
  t({ id: 'joggers', group: 'bottoms', label: 'Joggers', gender: 'unisex', pieces: one('joggers', 'bottoms', 'Joggers', 'joggers'), pattern: 'solid', colors: col(['Grey', 'Black', 'Navy', 'Charcoal', 'Olive', 'Cream']) }),
  t({ id: 'shorts', group: 'bottoms', label: 'Shorts', gender: 'unisex', pieces: one('shorts', 'bottoms', 'Shorts', 'shorts'), pattern: 'solid', colors: col(['Khaki', 'Navy', 'Stone', 'Olive', 'Black', 'Grey', 'White', 'Sage', 'Sky']), seasons: ['spring', 'summer'] }),
  t({ id: 'jean-shorts', group: 'bottoms', label: 'Denim shorts', gender: 'unisex', pieces: one('shorts', 'bottoms', 'Shorts', 'denim shorts'), pattern: 'denim', colors: col(['Denim', 'Light wash', 'Black', 'White']), seasons: ['spring', 'summer'] }),

  // ---------------------------------------------------------------- outerwear
  t({ id: 'leather', group: 'outerwear', label: 'Leather jacket', gender: 'unisex', pieces: one('leatherJacket', 'outerwear', 'Leather jacket', 'leather jacket'), pattern: 'solid', colors: col(['Black', 'Dark brown', 'Brown', 'Cognac', 'Tan', 'Burgundy']), keywords: 'biker moto' }),
  t({ id: 'denim-jacket', group: 'outerwear', label: 'Denim jacket', gender: 'unisex', pieces: one('denimJacket', 'outerwear', 'Denim jacket', 'denim jacket'), pattern: 'solid', colors: col(['Denim', 'Light wash', 'Indigo', 'Black', 'White']), keywords: 'jean jacket' }),
  t({ id: 'bomber', group: 'outerwear', label: 'Bomber jacket', gender: 'unisex', pieces: one('bomber', 'outerwear', 'Bomber', 'bomber jacket'), pattern: 'solid', colors: col(['Olive', 'Black', 'Navy', 'Burgundy', 'Tan', 'Grey', 'Forest']) }),
  t({ id: 'overshirt', group: 'outerwear', label: 'Overshirt', gender: 'unisex', pieces: one('overshirt', 'outerwear', 'Overshirt', 'overshirt'), pattern: 'solid', colors: col(['Olive', 'Tan', 'Navy', 'Brown', 'Charcoal', 'Rust', 'Cream']), keywords: 'shacket field jacket' }),
  t({ id: 'overcoat', group: 'outerwear', label: 'Overcoat', gender: 'unisex', pieces: one('overcoat', 'outerwear', 'Overcoat', 'overcoat'), pattern: 'solid', colors: col(['Camel', 'Black', 'Navy', 'Charcoal', 'Grey', 'Brown', 'Cream', 'Burgundy', 'Olive']), keywords: 'topcoat' }),
  t({ id: 'woolcoat', group: 'outerwear', label: 'Peak-lapel wool coat', gender: 'unisex', pieces: one('woolCoat', 'outerwear', 'Wool coat', 'wool coat'), pattern: 'solid', colors: col(['Charcoal', 'Black', 'Camel', 'Navy', 'Grey', 'Burgundy', 'Oxblood']) }),
  t({ id: 'overcoat-herring', group: 'outerwear', label: 'Herringbone overcoat', gender: 'unisex', pieces: one('overcoat', 'outerwear', 'Overcoat', 'overcoat'), pattern: 'herringbone', colors: col(['Grey', 'Charcoal', 'Brown', 'Navy']) }),
  t({ id: 'peacoat', group: 'outerwear', label: 'Peacoat', gender: 'unisex', pieces: one('peacoat', 'outerwear', 'Peacoat', 'peacoat'), pattern: 'solid', colors: col(['Navy', 'Black', 'Charcoal', 'Camel', 'Grey', 'Burgundy', 'Forest']) }),
  t({ id: 'trench', group: 'outerwear', label: 'Trench coat', gender: 'unisex', pieces: one('trench', 'outerwear', 'Trench coat', 'trench coat'), pattern: 'solid', colors: col(['Beige', 'Khaki', 'Black', 'Navy', 'Olive', 'Camel', 'Cream']) }),
  t({ id: 'raincoat', group: 'outerwear', label: 'Raincoat', gender: 'unisex', pieces: one('raincoat', 'outerwear', 'Raincoat', 'raincoat'), pattern: 'solid', colors: col(['Olive', 'Navy', 'Black', 'Mustard', 'Khaki', 'Grey', 'Red']) }),
  t({ id: 'puffer', group: 'outerwear', label: 'Puffer jacket', gender: 'unisex', pieces: one('puffer', 'outerwear', 'Puffer', 'puffer jacket'), pattern: 'solid', colors: col(['Black', 'Navy', 'Olive', 'Grey', 'Cream', 'Red', 'Forest', 'Burgundy']), seasons: ['autumn', 'winter'] }),
  t({ id: 'parka', group: 'outerwear', label: 'Parka', gender: 'unisex', pieces: one('parka', 'outerwear', 'Parka', 'parka'), pattern: 'solid', colors: col(['Olive', 'Black', 'Navy', 'Khaki', 'Grey', 'Forest']), seasons: ['autumn', 'winter'] }),

  // ---------------------------------------------------------------- shoes
  t({ id: 'oxfords', group: 'shoes', label: 'Oxfords', blurb: 'Closed lacing, cap toe', gender: 'unisex', pieces: one('oxford', 'shoes', 'Oxfords', 'oxfords'), pattern: 'solid', colors: col([...LEATHER, 'Navy']), occasions: ['formal', 'business'], keywords: 'dress shoes' }),
  t({ id: 'brogues', group: 'shoes', label: 'Brogues', gender: 'unisex', pieces: one('brogue', 'shoes', 'Brogues', 'brogues'), pattern: 'solid', colors: col(LEATHER), occasions: ['business', 'casual', 'formal'], keywords: 'wingtip dress shoes' }),
  t({ id: 'derbies', group: 'shoes', label: 'Derbies', gender: 'men', pieces: one('derby', 'shoes', 'Derbies', 'derbies'), pattern: 'solid', colors: col(LEATHER), occasions: ['business', 'casual'], keywords: 'blucher dress shoes' }),
  t({ id: 'monks', group: 'shoes', label: 'Monk straps', gender: 'unisex', pieces: one('monk', 'shoes', 'Monk straps', 'monk straps'), pattern: 'solid', colors: col(['Brown', 'Dark brown', 'Black', 'Tan', 'Burgundy']), occasions: ['business', 'formal'] }),
  t({ id: 'loafers', group: 'shoes', label: 'Loafers', gender: 'unisex', pieces: one('loafer', 'shoes', 'Loafers', 'loafers'), pattern: 'solid', colors: [...col(LEATHER), ...col(['Navy', 'Tan', 'Olive', 'Grey'], { pattern: 'suede', word: 'suede' })], occasions: ['business', 'casual', 'date'], keywords: 'penny' }),
  t({ id: 'chelsea', group: 'shoes', label: 'Chelsea boots', gender: 'unisex', pieces: one('chelsea', 'shoes', 'Chelsea boots', 'chelsea boots'), pattern: 'solid', colors: [...col(['Black', 'Dark brown', 'Brown', 'Tan', 'Cognac']), ...col(['Tan', 'Grey', 'Brown'], { pattern: 'suede', word: 'suede' })], occasions: ['casual', 'business', 'date'] }),
  t({ id: 'boots', group: 'shoes', label: 'Lace-up boots', gender: 'unisex', pieces: one('workBoot', 'shoes', 'Boots', 'boots'), pattern: 'solid', colors: col(['Tan', 'Cognac', 'Brown', 'Dark brown', 'Black']), seasons: ['autumn', 'winter', 'spring'], occasions: ['casual'], keywords: 'work boots' }),
  t({ id: 'sneakers', group: 'shoes', label: 'Sneakers', gender: 'unisex', pieces: one('sneaker', 'shoes', 'Sneakers', 'sneakers'), pattern: 'solid', colors: col(['White', 'Black', 'Grey', 'Navy', 'Cream', 'Olive', 'Beige', 'Red']), keywords: 'trainers' }),
  t({ id: 'sandals', group: 'shoes', label: 'Sandals', gender: 'unisex', pieces: one('sandal', 'shoes', 'Sandals', 'sandals'), pattern: 'solid', colors: col(['Brown', 'Black', 'Tan', 'Cream']), seasons: ['summer', 'spring'] }),
  t({ id: 'pumps', group: 'shoes', label: 'Pumps', gender: 'women', pieces: one('pump', 'shoes', 'Pumps', 'pumps'), pattern: 'solid', colors: col(['Black', 'Nude', 'Red', 'Navy', 'Burgundy', 'White', 'Camel']), occasions: ['formal', 'business', 'date'] }),
  t({ id: 'heels', group: 'shoes', label: 'Heels', gender: 'women', pieces: one('heel', 'shoes', 'Heels', 'heels'), pattern: 'solid', colors: col(['Black', 'Nude', 'Red', 'Navy', 'Tan', 'Burgundy', 'Blush']), occasions: ['date', 'formal', 'business'] }),
  t({ id: 'flats', group: 'shoes', label: 'Flats', gender: 'women', pieces: one('flat', 'shoes', 'Flats', 'flats'), pattern: 'solid', colors: col(['Nude', 'Black', 'Navy', 'Camel', 'Red', 'White', 'Burgundy']) }),
  t({ id: 'ankleboots', group: 'shoes', label: 'Ankle boots', gender: 'women', pieces: one('ankleBoot', 'shoes', 'Ankle boots', 'ankle boots'), pattern: 'solid', colors: col(['Black', 'Chocolate', 'Tan', 'Camel', 'Burgundy', 'Grey']), seasons: ['autumn', 'winter', 'spring'] }),

  // ---------------------------------------------------------------- belts
  t({ id: 'belt-dress-silver', group: 'belts', label: 'Dress belt · silver buckle', gender: 'unisex', pieces: one('dressBelt', 'accessories', 'Belt', 'dress belt'), pattern: 'solid', metal: 'silver', colors: col(['Black', 'Dark brown', 'Brown', 'Navy', 'Grey', 'Burgundy', 'Tan']), occasions: ['business', 'formal', 'casual', 'date'], keywords: 'black belt brown belt leather' }),
  t({ id: 'belt-dress-gold', group: 'belts', label: 'Dress belt · gold buckle', gender: 'unisex', pieces: one('dressBelt', 'accessories', 'Belt', 'dress belt'), pattern: 'solid', metal: 'gold', colors: col(['Black', 'Dark brown', 'Brown', 'Tan', 'Cognac', 'Burgundy']), occasions: ['business', 'formal', 'casual', 'date'], keywords: 'black belt brown belt leather' }),
  t({ id: 'belt-casual', group: 'belts', label: 'Casual belt · wide', gender: 'unisex', pieces: one('casualBelt', 'accessories', 'Belt', 'casual belt'), pattern: 'solid', metal: 'gold', colors: col(['Brown', 'Dark brown', 'Tan', 'Black', 'Olive', 'Navy', 'Cognac']), occasions: ['casual', 'business', 'date'], keywords: 'belt leather' }),
  t({ id: 'belt-braided', group: 'belts', label: 'Braided belt', gender: 'unisex', pieces: one('braidedBelt', 'accessories', 'Belt', 'braided belt'), pattern: 'solid', metal: 'silver', colors: col(['Brown', 'Tan', 'Black', 'Navy', 'Olive', 'Cream', 'Burgundy']), occasions: ['casual', 'business'], keywords: 'woven belt' }),

  // ---------------------------------------------------------------- hats
  t({ id: 'fedora', group: 'hats', label: 'Fedora', gender: 'unisex', pieces: one('fedora', 'accessories', 'Hat', 'fedora'), pattern: 'solid', colors: col(['Black', 'Charcoal', 'Grey', 'Brown', 'Tan', 'Navy', 'Cream', 'Burgundy', 'Olive']), occasions: ['casual', 'date', 'business'] }),
  t({ id: 'cap', group: 'hats', label: 'Baseball cap', gender: 'unisex', pieces: one('baseballCap', 'accessories', 'Cap', 'baseball cap'), pattern: 'solid', colors: col(['Black', 'Navy', 'White', 'Grey', 'Olive', 'Red', 'Tan', 'Forest', 'Burgundy', 'Blue']), occasions: ['casual'] }),
  t({ id: 'flatcap', group: 'hats', label: 'Flat cap', gender: 'unisex', pieces: one('flatCap', 'accessories', 'Cap', 'flat cap'), pattern: 'tweed', colors: col(['Grey', 'Brown', 'Navy', 'Olive', 'Charcoal', 'Tan', 'Green']), occasions: ['casual', 'business'], seasons: ['autumn', 'winter', 'spring'] }),
  t({ id: 'beanie', group: 'hats', label: 'Beanie', gender: 'unisex', pieces: one('beanie', 'accessories', 'Beanie', 'beanie'), pattern: 'solid', colors: col(['Black', 'Grey', 'Charcoal', 'Navy', 'Burgundy', 'Cream', 'Olive', 'Mustard', 'Forest', 'Rust']), seasons: ['autumn', 'winter'] }),
  t({ id: 'bucket', group: 'hats', label: 'Bucket hat', gender: 'unisex', pieces: one('bucketHat', 'accessories', 'Hat', 'bucket hat'), pattern: 'solid', colors: col(['Khaki', 'Black', 'Navy', 'Olive', 'Cream', 'White']), seasons: ['spring', 'summer'], occasions: ['casual'] }),

  // ---------------------------------------------------------------- accessories
  t({ id: 'tie', group: 'accessories', label: 'Necktie', gender: 'men', pieces: one('tie', 'accessories', 'Tie', 'tie'), pattern: 'solid', colors: col(['Burgundy', 'Navy', 'Black', 'Charcoal', 'Red', 'Forest', 'Blue', 'Pink', 'Grey', 'Gold', 'Purple']), occasions: ['business', 'formal'] }),
  t({ id: 'tie-stripe', group: 'accessories', label: 'Striped tie', gender: 'men', pieces: one('tie', 'accessories', 'Tie', 'tie'), pattern: 'stripe', colors: col(['Navy', 'Burgundy', 'Forest', 'Charcoal', 'Blue']).map((c) => ({ ...c, accent: '#C9A24B' })), occasions: ['business', 'formal'] }),
  t({ id: 'tie-dots', group: 'accessories', label: 'Polka-dot tie', gender: 'men', pieces: one('tie', 'accessories', 'Tie', 'tie'), pattern: 'dots', colors: col(['Navy', 'Burgundy', 'Black', 'Blue']).map((c) => ({ ...c, accent: '#F3F1EB' })), occasions: ['business', 'formal'] }),
  t({ id: 'bowtie', group: 'accessories', label: 'Bow tie', gender: 'men', pieces: one('bowTie', 'accessories', 'Bow tie', 'bow tie'), pattern: 'solid', colors: col(['Black', 'Burgundy', 'Navy', 'Red', 'White', 'Forest', 'Pink']), occasions: ['formal', 'date'] }),
  t({ id: 'pocketsquare', group: 'accessories', label: 'Pocket square', gender: 'men', pieces: one('pocketSquare', 'accessories', 'Pocket square', 'pocket square'), pattern: 'solid', colors: col(['White', 'Cream', 'Burgundy', 'Navy', 'Blush', 'Sky', 'Mustard', 'Forest']), occasions: ['formal', 'business', 'date'] }),
  t({ id: 'cufflinks', group: 'accessories', label: 'Cufflinks', gender: 'men', pieces: one('cufflinks', 'accessories', 'Cufflinks', 'cufflinks'), pattern: 'solid', metal: 'silver', colors: [{ name: 'Silver', hex: '#1F2A44', metal: 'silver', word: 'silver' }, { name: 'Gold', hex: '#17171A', metal: 'gold', word: 'gold' }, { name: 'Gunmetal', hex: '#B3262E', metal: 'gunmetal', word: 'gunmetal' }], occasions: ['formal', 'business'] }),
  t({ id: 'suspenders', group: 'accessories', label: 'Suspenders', gender: 'men', pieces: one('suspenders', 'accessories', 'Suspenders', 'suspenders'), pattern: 'solid', colors: col(['Burgundy', 'Navy', 'Black', 'Grey', 'Forest', 'Brown']), occasions: ['formal', 'business'], keywords: 'braces' }),
  t({ id: 'scarf', group: 'accessories', label: 'Wool scarf', gender: 'unisex', pieces: one('scarf', 'accessories', 'Scarf', 'scarf'), pattern: 'solid', colors: col(['Grey', 'Charcoal', 'Camel', 'Navy', 'Burgundy', 'Black', 'Cream', 'Forest', 'Mustard']), seasons: ['autumn', 'winter'] }),
  t({ id: 'scarf-plaid', group: 'accessories', label: 'Plaid scarf', gender: 'unisex', pieces: one('scarf', 'accessories', 'Scarf', 'plaid scarf'), pattern: 'plaid', colors: col(['Red', 'Navy', 'Forest', 'Camel', 'Grey']), seasons: ['autumn', 'winter'] }),
  t({ id: 'watch-leather', group: 'accessories', label: 'Watch · leather strap', gender: 'unisex', pieces: one('watch', 'accessories', 'Watch', 'watch'), pattern: 'solid', metal: 'silver', colors: [{ name: 'Brown', hex: LIB.Brown, metal: 'silver', word: 'steel & brown leather' }, { name: 'Black', hex: LIB.Black, metal: 'silver', word: 'steel & black leather' }, { name: 'Tan', hex: LIB.Tan, metal: 'silver', word: 'steel & tan leather' }, { name: 'Brown', hex: LIB.Brown, metal: 'gold', word: 'gold & brown leather' }, { name: 'Black', hex: LIB.Black, metal: 'gold', word: 'gold & black leather' }, { name: 'Navy', hex: LIB.Navy, metal: 'silver', word: 'steel & navy strap' }], occasions: ['business', 'formal', 'casual', 'date'] }),
  t({ id: 'watch-steel', group: 'accessories', label: 'Watch · metal bracelet', gender: 'unisex', pieces: one('watch', 'accessories', 'Watch', 'watch'), pattern: 'canvas', metal: 'silver', colors: [{ name: 'Silver', hex: '#C3C6CB', metal: 'silver', word: 'steel bracelet' }, { name: 'Gold', hex: '#C9A24B', metal: 'gold', word: 'gold bracelet' }, { name: 'Gunmetal', hex: '#4C5058', metal: 'gunmetal', word: 'gunmetal bracelet' }], occasions: ['business', 'formal', 'casual', 'date'] }),
  t({ id: 'sunglasses', group: 'accessories', label: 'Sunglasses', gender: 'unisex', pieces: one('sunglasses', 'accessories', 'Sunglasses', 'sunglasses'), pattern: 'solid', colors: [{ name: 'Black', hex: LIB.Black, word: 'wayfarer' }, { name: 'Tortoise', hex: '#6A3E22', word: 'tortoiseshell' }, { name: 'Navy', hex: LIB.Navy, word: 'wayfarer' }, { name: 'Grey', hex: LIB.Grey, word: 'wayfarer' }], occasions: ['casual', 'date'], seasons: ['spring', 'summer', 'autumn'] }),
  t({ id: 'aviators', group: 'accessories', label: 'Aviators', gender: 'unisex', pieces: one('aviators', 'accessories', 'Sunglasses', 'aviators'), pattern: 'solid', colors: [{ name: 'Gold', hex: '#C9A24B', metal: 'gold', accent: '#2E3A2F', word: 'gold' }, { name: 'Silver', hex: '#C3C6CB', metal: 'silver', accent: '#1F2226', word: 'silver' }, { name: 'Gunmetal', hex: '#4C5058', metal: 'gunmetal', accent: '#2B2F3A', word: 'gunmetal' }], occasions: ['casual', 'date'] }),
  t({ id: 'gloves', group: 'accessories', label: 'Leather gloves', gender: 'unisex', pieces: one('gloves', 'accessories', 'Gloves', 'gloves'), pattern: 'solid', colors: col(['Black', 'Dark brown', 'Tan', 'Grey', 'Burgundy']), seasons: ['autumn', 'winter'] }),
  t({ id: 'bag', group: 'accessories', label: 'Leather bag', gender: 'unisex', pieces: one('bag', 'accessories', 'Bag', 'bag'), pattern: 'solid', metal: 'gold', colors: col(['Brown', 'Black', 'Tan', 'Burgundy', 'Navy', 'Cream', 'Cognac']), keywords: 'tote handbag' }),
  t({ id: 'briefcase', group: 'accessories', label: 'Briefcase', gender: 'unisex', pieces: one('briefcase', 'accessories', 'Bag', 'briefcase'), pattern: 'solid', metal: 'silver', colors: col(['Black', 'Dark brown', 'Tan', 'Navy', 'Cognac']), occasions: ['business', 'formal'] }),
  t({ id: 'socks', group: 'accessories', label: 'Dress socks', gender: 'unisex', pieces: one('socks', 'accessories', 'Socks', 'socks'), pattern: 'solid', colors: col(['Black', 'Navy', 'Charcoal', 'Grey', 'Brown', 'Burgundy', 'White', 'Olive']) }),

  // ---------------------------------------------------------------- women
  t({ id: 'dress', group: 'women', label: 'Dress', gender: 'women', pieces: one('dress', 'one-piece', 'Dress', 'dress'), pattern: 'solid', colors: col(['Black', 'Navy', 'Burgundy', 'Red', 'Forest', 'Sage', 'Blush', 'Cream', 'Camel', 'Lavender', 'Teal', 'White']), occasions: ['date', 'formal', 'business', 'casual'] }),
  t({ id: 'jumpsuit', group: 'women', label: 'Jumpsuit', gender: 'women', pieces: one('jumpsuit', 'one-piece', 'Jumpsuit', 'jumpsuit'), pattern: 'solid', colors: col(['Black', 'Navy', 'Olive', 'Burgundy', 'Cream', 'Camel']), occasions: ['date', 'business'] }),
  t({ id: 'skirt', group: 'women', label: 'A-line skirt', gender: 'women', pieces: one('skirt', 'bottoms', 'Skirt', 'skirt'), pattern: 'solid', colors: col(['Black', 'Navy', 'Burgundy', 'Camel', 'Grey', 'Cream', 'Olive', 'Red', 'Blush']) }),
  t({ id: 'midi', group: 'women', label: 'Pleated midi skirt', gender: 'women', pieces: one('midiSkirt', 'bottoms', 'Midi skirt', 'midi skirt'), pattern: 'solid', colors: col(['Camel', 'Black', 'Navy', 'Sage', 'Blush', 'Burgundy', 'Cream', 'Olive']) }),
  t({ id: 'wideleg', group: 'women', label: 'Wide-leg trousers', gender: 'women', pieces: one('wideLeg', 'bottoms', 'Wide-leg trousers', 'wide-leg trousers'), pattern: 'solid', colors: col(['Black', 'Navy', 'Cream', 'Camel', 'Grey', 'Olive', 'Burgundy']), occasions: ['business', 'formal', 'date'] }),
  t({ id: 'leggings', group: 'women', label: 'Leggings', gender: 'women', pieces: one('leggings', 'bottoms', 'Leggings', 'leggings'), pattern: 'solid', colors: col(['Black', 'Charcoal', 'Navy', 'Olive', 'Burgundy']) }),
  t({ id: 'necklace', group: 'women', label: 'Necklace', gender: 'women', pieces: one('necklace', 'accessories', 'Necklace', 'necklace'), pattern: 'solid', colors: [{ name: 'Gold', hex: '#C9A24B', metal: 'gold', word: 'gold' }, { name: 'Silver', hex: '#C3C6CB', metal: 'silver', word: 'silver' }] }),
  t({ id: 'earrings', group: 'women', label: 'Hoop earrings', gender: 'women', pieces: one('earrings', 'accessories', 'Earrings', 'earrings'), pattern: 'solid', colors: [{ name: 'Gold', hex: '#C9A24B', metal: 'gold', word: 'gold' }, { name: 'Silver', hex: '#C3C6CB', metal: 'silver', word: 'silver' }] }),
  t({ id: 'bracelet', group: 'women', label: 'Bracelet', gender: 'unisex', pieces: one('bracelet', 'accessories', 'Bracelet', 'bracelet'), pattern: 'solid', colors: [{ name: 'Gold', hex: '#C9A24B', metal: 'gold', word: 'gold' }, { name: 'Silver', hex: '#C3C6CB', metal: 'silver', word: 'silver' }] }),
  t({ id: 'ring', group: 'women', label: 'Ring', gender: 'unisex', pieces: one('ring', 'accessories', 'Ring', 'ring'), pattern: 'solid', colors: [{ name: 'Gold', hex: '#C9A24B', metal: 'gold', word: 'gold' }, { name: 'Silver', hex: '#C3C6CB', metal: 'silver', word: 'silver' }] }),
];

// ---------------------------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------------------------

const PATTERN_WORD: Partial<Record<PatternId, string>> = {
  pinstripe: 'pinstripe', chalk: 'chalk-stripe', check: 'check', windowpane: 'windowpane', herringbone: 'herringbone', houndstooth: 'houndstooth',
  stripe: 'striped', plaid: 'plaid', dots: 'polka-dot', tweed: 'tweed',
};

export interface Variant {
  key: string;
  type: CatType;
  color: ColorDef;
  look: Look;
}

export function variantFor(type: CatType, color: ColorDef): Variant {
  const pattern = color.pattern ?? type.pattern;
  return {
    key: `${type.id}:${color.name}:${color.hex}:${color.word ?? ''}:${color.metal ?? ''}`,
    type,
    color,
    look: { base: color.hex, pattern, accent: color.accent, metal: color.metal ?? type.metal },
  };
}

export function customColor(hex: string): ColorDef {
  return { name: nearestColorName(hex), hex };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function pieceName(v: Variant, piece: PieceDef): string {
  const pat = v.color.word ? '' : PATTERN_WORD[v.look.pattern] ?? '';
  const colorName = v.color.hex.startsWith('#') && !LIB[v.color.name] && v.color.word == null ? v.color.name : v.color.name;
  if (v.color.word && /(steel|gold|gunmetal|silver|tortoise|wayfarer)/i.test(v.color.word)) {
    // jewellery/eyewear/watch: "Gold hoop earrings", "Steel & brown leather watch"
    if (/leather|strap|bracelet/.test(v.color.word)) return cap(`${v.color.word} ${piece.noun}`.replace(/ watch watch/, ' watch'));
    return cap(`${v.color.word} ${piece.noun}`);
  }
  return cap([colorName, v.color.word, pat, piece.noun].filter(Boolean).join(' ').replace(/\s+/g, ' ')).replace(/ ([A-Z])/g, (m) => m.toLowerCase());
}

const occFor = (f: number): Occasion[] => (f >= 5 ? ['formal', 'business', 'date'] : f === 4 ? ['business', 'formal', 'date'] : f === 3 ? ['business', 'casual', 'date'] : f === 2 ? ['casual', 'date', 'business'] : ['casual']);

export function fieldsFor(v: Variant, piece: PieceDef, partOf?: string): GarmentFields {
  const sub = findSub(piece.category, piece.sub);
  const warmth = sub?.warmth ?? 1;
  const formality = sub?.formality ?? 3;
  const gender: Gender = v.type.gender;
  const pat = v.look.pattern;
  const knownPattern = pat === 'pinstripe' || pat === 'stripe' || pat === 'chalk' ? 'striped' : pat === 'check' || pat === 'windowpane' || pat === 'plaid' || pat === 'houndstooth' ? 'checked' : 'solid';
  return {
    name: pieceName(v, piece),
    gender,
    category: piece.category,
    subcategory: piece.sub,
    layer: defaultLayerFor(piece.category, piece.sub),
    warmth: Math.max(piece.category === 'shoes' || piece.category === 'accessories' ? 0 : 1, warmth),
    primaryColor: v.look.metal && v.type.group === 'accessories' && /watch|aviators|cufflinks|necklace|earrings|bracelet|ring/.test(v.type.id) ? v.color.hex : v.color.hex,
    secondaryColors: [],
    pattern: knownPattern,
    season: v.type.seasons ?? defaultSeasonsFor(warmth, piece.category),
    occasions: v.type.occasions ?? occFor(formality),
    formality,
    notes: partOf ? `Part of: ${partOf}` : undefined,
    status: 'clean',
    favorite: false,
  };
}

export function searchTypes(list: CatType[], q: string): CatType[] {
  const query = q.trim().toLowerCase();
  if (!query) return list;
  const words = query.split(/\s+/);
  return list.filter((ty) => {
    const hay = `${ty.label} ${ty.blurb ?? ''} ${ty.keywords ?? ''} ${ty.pieces.map((p) => p.noun + ' ' + p.sub).join(' ')} ${ty.colors.map((c) => c.name + ' ' + (c.word ?? '')).join(' ')}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
