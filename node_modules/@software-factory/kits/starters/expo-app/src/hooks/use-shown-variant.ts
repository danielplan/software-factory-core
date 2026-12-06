import { useSyncExternalStore } from 'react';
import { shownVariant, whenVariantChanges } from '@/lib/prototype-mode';

/**
 * The prototype's variant shown now ('A', 'B', …), and the screen shows
 * again when it changes (the team pressed "Show on your phone" on the
 * factory's board); null in the real app and without variants. Only the
 * places where the variants differ ask for it.
 */
export function useShownVariant(): string | null {
  return useSyncExternalStore(whenVariantChanges, shownVariant, shownVariant);
}
