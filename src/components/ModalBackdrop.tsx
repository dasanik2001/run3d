import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors } from '../theme';

type Props = {
  children: ReactNode;
  /** Called when the dimmed area is tapped (same as hardware back). */
  onDismiss: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Tap outside sheet content to dismiss — mirrors back / onRequestClose. */
export function ModalBackdrop({ children, onDismiss, style }: Props) {
  return (
    <View style={[styles.backdrop, style]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
});
