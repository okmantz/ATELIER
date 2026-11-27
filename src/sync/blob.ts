/** Largest picture the cloud will take (a Firestore document is capped at 1 MiB; leave headroom for the envelope). */
export const MAX_CLOUD_BLOB = 860_000;

/**
 * Makes sure a picture fits in a cloud document. Small pictures pass straight through; big photos are
 * re-encoded a little smaller (the full-size original stays on this device).
 */
export async function fitForCloud(blob: Blob, maxBytes = MAX_CLOUD_BLOB): Promise<Blob> {
  if (blob.size <= maxBytes) return blob;
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return blob;
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(blob);
  } catch {
    return blob;
  }
  try {
    const hasAlpha = blob.type === 'image/png' || blob.type === 'image/webp';
    let scale = Math.min(1, Math.sqrt(maxBytes / blob.size) * 1.1);
    let quality = 0.86;
    for (let i = 0; i < 6; i++) {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bmp.width * scale));
      c.height = Math.max(1, Math.round(bmp.height * scale));
      c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
      const out = await new Promise<Blob | null>((res) => c.toBlob(res, hasAlpha ? 'image/webp' : 'image/jpeg', quality));
      if (out && out.size <= maxBytes) return out;
      scale *= 0.8;
      quality = Math.max(0.6, quality - 0.06);
    }
  } finally {
    bmp.close();
  }
  return blob;
}

export async function blobToBytes(b: Blob): Promise<Uint8Array> {
  return new Uint8Array(await b.arrayBuffer());
}
