export function deviceId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(
    bytes,
    (v, i) =>
      ([4, 6, 8, 10].includes(i) ? "-" : "") + v.toString(16).padStart(2, "0"),
  ).join("");
}
export async function designsCache() {
  if (window.isSecureContext && "caches" in window)
    return caches.open("princorr-designs");
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open("princorr-designs", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  function run(action: (s: IDBObjectStore) => IDBRequest) {
    return new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction("files", "readwrite"),
        req = action(tx.objectStore("files"));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  }
  return {
    put: async (k: string, v: Response) => {
      const blob = await v.blob();
      await run((s) => s.put(blob, k));
    },
    match: async (k: string) => {
      const blob = await run((s) => s.get(k));
      return blob instanceof Blob ? new Response(blob) : undefined;
    },
    delete: async (k: string) => !!(await run((s) => s.delete(k))),
  };
}
