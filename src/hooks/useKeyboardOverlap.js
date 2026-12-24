/**
 * How many pixels of a full-screen view the software keyboard covers.
 *
 * Used by bottom sheets inside a <Modal>, where KeyboardAvoidingView is unreliable (the keyboard can
 * open with autoFocus before the sheet has been laid out, and then nothing moves). The view passed in
 * must be the full-screen container itself, not the part that gets padded, so adding the padding
 * never changes what is measured. If the system already resized the window (Android adjustResize),
 * the keyboard does not overlap the container and the result is 0, so nothing is moved twice.
 */
import { useEffect, useState } from 'react';
import { Dimensions, Keyboard, Platform } from 'react-native';

export default function useKeyboardOverlap(containerRef) {
  const [overlap, setOverlap] = useState(0);

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;

    const update = (event) => {
      const keyboardTop = event?.endCoordinates?.screenY;
      const keyboardHeight = event?.endCoordinates?.height ?? 0;
      const node = containerRef?.current;
      if (!node?.measureInWindow || keyboardTop == null) {
        setOverlap(keyboardHeight);
        return;
      }
      node.measureInWindow((_x, y, _width, height) => {
        const bottom = Number.isFinite(y) && Number.isFinite(height) && height > 0
          ? y + height
          : Dimensions.get('window').height;
        setOverlap(Math.max(0, Math.round(bottom - keyboardTop)));
      });
    };
    const reset = () => setOverlap(0);

    const subs = Platform.OS === 'ios'
      ? [
          Keyboard.addListener('keyboardWillShow', update),
          Keyboard.addListener('keyboardWillChangeFrame', update),
          Keyboard.addListener('keyboardWillHide', reset),
        ]
      : [
          Keyboard.addListener('keyboardDidShow', update),
          Keyboard.addListener('keyboardDidHide', reset),
        ];

    // The keyboard may already be open (autoFocus) when the sheet mounts.
    if (Keyboard.isVisible?.()) {
      const metrics = Keyboard.metrics?.();
      if (metrics) update({ endCoordinates: metrics });
    }

    return () => subs.forEach((sub) => sub?.remove?.());
  }, [containerRef]);

  return overlap;
}
