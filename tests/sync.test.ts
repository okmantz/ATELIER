import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AtelierDB } from '../src/storage/database';
import { SyncEngine } from '../src/sync/engine';
import { addGarment, removeGarment, updateGarment } from '../src/storage/garments';
import { saveOutfit } from '../src/storage/outfits';
import { FakeCloud, settle } from './helpers-cloud';
import type { GarmentFields } from '../src/types';
import * as dbmod from '../src/storage/database';

const fields = (name: string): GarmentFields => ({
  name, gender: 'unisex', category: 'tops', subcategory: 'T-shirt', layer: 1, warmth: 1, primaryColor: '#F5F3EE',
  secondaryColors: [], pattern: 'solid', season: ['summer'], occasions: ['casual'], formality: 1, status: 'clean', favorite: false,
});
const img = (text: string) => ({ blob: new Blob([text], { type: 'image/webp' }), width: 10, height: 12 });

let n = 0;
const names: string[] = [];
function device(cloud: FakeCloud, onlineRef = { v: true }) {
  const name = `sync-test-${++n}-${Math.random().toString(36).slice(2)}`;
  names.push(name);
  const db = new AtelierDB(name);
  const engine = new SyncEngine(db, cloud.store(), { prepareBlob: async (b) => b, isOnline: () => onlineRef.v, retryMs: 30 });
  return { db, engine, name, online: onlineRef };
}

/** Run `fn` while `d` is the active database. */
async function as<T>(d: { db: AtelierDB }, fn: () => Promise<T>): Promise<T> {
  dbmod.useDatabase(d.db);
  return fn();
}

afterEach(async () => {
  for (const nm of names.splice(0)) await AtelierDB.delete(nm).catch(() => undefined);
});

describe('cloud sync', () => {
  let cloud: FakeCloud;
  beforeEach(() => {
    cloud = new FakeCloud();
  });

  it('uploads a new garment with its images, and keeps working after a restart', async () => {
    const a = device(cloud);
    a.engine.start();
    await settle();
    const g = await as(a, () => addGarment({ fields: fields('Tee'), full: img('F'), thumb: img('T'), hasAlpha: true }));
    await settle(120);
    expect(cloud.docs.garments.get(g.id)?.deleted).toBeFalsy();
    expect(cloud.blobs.has(g.imageId)).toBe(true);
    expect(cloud.blobs.has(g.thumbnailId)).toBe(true);
    expect(await a.db.outbox.count()).toBe(0);
    expect(a.engine.getStatus().state).toBe('synced');
    a.engine.stop();
  });

  it('a second device (or a wiped browser) gets everything back from the cloud', async () => {
    const a = device(cloud);
    a.engine.start();
    await settle();
    const g = await as(a, () => addGarment({ fields: fields('Navy blazer'), full: img('FULL'), thumb: img('THUMB'), hasAlpha: true }));
    await as(a, () => saveOutfit({ name: 'Look', garmentIds: [g.id], score: 80, occasion: 'casual', season: 'any' }));
    await settle(150);
    a.engine.stop();

    const b = device(cloud); // empty database = new phone / cleared site data
    b.engine.start();
    await settle(200);
    const got = await b.db.garments.get(g.id);
    expect(got?.name).toBe('Navy blazer');
    expect(await b.db.outfits.count()).toBe(1);
    const thumb = await b.db.images.get(g.thumbnailId);
    expect(thumb && (await thumb.blob.text())).toBe('THUMB');
    expect(await b.db.outbox.count()).toBe(0); // downloading must not echo back as new uploads
    b.engine.stop();
  });

  it('propagates edits and deletions in real time', async () => {
    const a = device(cloud);
    const b = device(cloud);
    a.engine.start();
    b.engine.start();
    await settle();
    const g = await as(a, () => addGarment({ fields: fields('Tee'), full: img('F'), thumb: img('T'), hasAlpha: true }));
    await settle(200);
    expect((await b.db.garments.get(g.id))?.name).toBe('Tee');
    await as(a, () => updateGarment(g.id, { name: 'Renamed' }));
    await settle(150);
    expect((await b.db.garments.get(g.id))?.name).toBe('Renamed');
    await as(a, () => removeGarment(g.id));
    await settle(200);
    expect(await b.db.garments.get(g.id)).toBeUndefined();
    expect(await b.db.images.get(g.imageId)).toBeUndefined();
    a.engine.stop();
    b.engine.stop();
  });

  it('keeps changes made offline and uploads them when the connection returns', async () => {
    const a = device(cloud);
    a.engine.start();
    await settle();
    cloud.offline = true;
    a.online.v = false;
    const g = await as(a, () => addGarment({ fields: fields('Offline tee'), full: img('F'), thumb: img('T'), hasAlpha: true }));
    await settle(100);
    expect(a.engine.getStatus().state).toBe('offline');
    expect(await a.db.outbox.count()).toBeGreaterThan(0);
    expect(cloud.docs.garments?.get(g.id)).toBeUndefined();
    cloud.offline = false;
    a.online.v = true;
    await a.engine.pump();
    await settle(100);
    expect(cloud.docs.garments.get(g.id)).toBeTruthy();
    expect(await a.db.outbox.count()).toBe(0);
    a.engine.stop();
  });

  it('survives a refresh while changes are still queued', async () => {
    const a = device(cloud);
    a.engine.start();
    await settle();
    cloud.offline = true;
    a.online.v = false;
    const g = await as(a, () => addGarment({ fields: fields('Queued'), full: img('F'), thumb: img('T'), hasAlpha: true }));
    await settle(80);
    a.engine.stop(); // "refresh"
    cloud.offline = false;
    const again = new SyncEngine(a.db, cloud.store(), { prepareBlob: async (x) => x, retryMs: 30 });
    again.start();
    await settle(200);
    expect(cloud.docs.garments.get(g.id)).toBeTruthy();
    again.stop();
  });

  it('uploads records that only exist locally (first sign-in with an existing wardrobe)', async () => {
    const a = device(cloud);
    const g = await as(a, () => addGarment({ fields: fields('Old piece'), full: img('F'), thumb: img('T'), hasAlpha: true }));
    a.engine.start(); // hooks attach after the data was written
    await settle(200);
    expect(cloud.docs.garments.get(g.id)).toBeTruthy();
    expect(cloud.blobs.has(g.imageId)).toBe(true);
    a.engine.stop();
  });

  it('does not upload a catalogue piece until its finished picture replaces the instant preview', async () => {
    const a = device(cloud);
    a.engine.start();
    await settle();
    const g = await as(a, () => addGarment({ fields: { ...fields('Suit jacket'), pending: 'render' }, full: img('SVG'), thumb: img('SVG'), hasAlpha: true }));
    await settle(120);
    expect(cloud.docs.garments?.get(g.id)).toBeUndefined();
    await as(a, () => updateGarment(g.id, { pending: undefined }, { full: img('HI'), thumb: img('HIT'), hasAlpha: true }));
    await settle(200);
    expect(cloud.docs.garments.get(g.id)).toBeTruthy();
    expect(cloud.blobs.get((await a.db.garments.get(g.id))!.imageId)?.length).toBe(2);
    a.engine.stop();
  });

  it('accounts are separate: a second account on the same device sees none of the first one’s pieces', async () => {
    const cloudB = new FakeCloud();
    const a = device(cloud);
    const b = device(cloudB);
    a.engine.start();
    b.engine.start();
    await settle();
    await as(a, () => addGarment({ fields: fields('Mine'), full: img('F'), thumb: img('T'), hasAlpha: true }));
    await settle(150);
    expect(await a.db.garments.count()).toBe(1);
    expect(await b.db.garments.count()).toBe(0);
    expect(cloudB.docs.garments?.size ?? 0).toBe(0);
    a.engine.stop();
    b.engine.stop();
  });
});
