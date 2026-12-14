import { getDefinition } from "./schema";
import type { CmsValues } from "./types";

/** Only successfully read public values enter this cache. The next request retries storage. */
export function createPublicReader(load: (id: string) => CmsValues | Promise<CmsValues>, warn = () => {
  console.warn("Kiryus: la lectura editorial está temporalmente indisponible. Se mostrará el contenido público de respaldo.");
}) {
  const lastPublished = new Map<string, CmsValues>();
  let nextWarningAt = 0;
  return (id: string) => {
    const definition = getDefinition(id);
    function remember(published: CmsValues) {
      lastPublished.set(id, published);
      return published;
    }
    function fallback() {
      const now = Date.now();
      if (now >= nextWarningAt) {
        nextWarningAt = now + 5 * 60_000;
        warn();
      }
      return lastPublished.get(id) ?? definition.defaults;
    }
    try {
      const result = load(id);
      return result instanceof Promise ? result.then(remember, fallback) : remember(result);
    } catch { return fallback(); }
  };
}
