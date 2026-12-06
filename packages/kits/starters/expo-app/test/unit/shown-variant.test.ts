import { act, renderHook } from '@testing-library/react-native';
import { useShownVariant } from '@/hooks/use-shown-variant';
import { showVariant } from '@/lib/prototype-mode';

// A prototype's screens read the variant shown, and show again when the
// factory's board switches the phone to another one.

test('the variant shown, and a switch to another', async () => {
  const { result } = await renderHook(() => useShownVariant());
  expect(result.current).toBeNull();
  await act(() => {
    showVariant('B');
  });
  expect(result.current).toBe('B');
  await act(() => {
    showVariant('A');
  });
  expect(result.current).toBe('A');
});
