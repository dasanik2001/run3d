import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  View,
  type View as RNView,
} from 'react-native';
import { ModalBackdrop } from './ModalBackdrop';
import type { SavedActivity } from '../types/activity';
import { captureAndShareTransparentPng } from '../services/shareActivityImage';
import { ActivityShareCard } from './ActivityShareCard';
import { colors } from '../theme';

type Props = {
  activity: SavedActivity | null;
  routeColor?: string;
  onClose: () => void;
  onError?: (message: string) => void;
};

export function ShareActivityCapture({
  activity,
  routeColor,
  onClose,
  onError,
}: Props) {
  const cardRef = useRef<RNView>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!activity) return;

    setBusy(true);
    const id = setTimeout(() => {
      void captureAndShareTransparentPng(cardRef, 'Share your Run3D activity')
        .catch((e) => {
          onError?.(e instanceof Error ? e.message : 'Could not share image.');
        })
        .finally(() => {
          setBusy(false);
          onClose();
        });
    }, 350);

    return () => clearTimeout(id);
  }, [activity, onClose, onError]);

  if (!activity) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <ModalBackdrop onDismiss={onClose} style={styles.backdrop}>
        <View style={styles.box}>
          {busy && (
            <>
              <ActivityIndicator color={colors.orange} size="large" />
              <Text style={styles.text}>Creating share image…</Text>
            </>
          )}
        </View>
        <View style={styles.offscreen} pointerEvents="none">
          <ActivityShareCard
            ref={cardRef}
            activity={activity}
            routeColor={routeColor}
          />
        </View>
      </ModalBackdrop>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  box: {
    padding: 32,
    alignItems: 'center',
    gap: 16,
  },
  text: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  offscreen: {
    position: 'absolute',
    left: -2000,
    top: 0,
    opacity: 1,
  },
});
