import type { LayerName } from '@/types';

/** Single place that knows where the renders live. The self-contained
 * exports in `scripts/` replace this module with embedded images. */
export function artworkUrl(name: LayerName) {
  return `/umbra/${name}.webp`;
}
