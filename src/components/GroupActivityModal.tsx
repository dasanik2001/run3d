import { useEffect, useState } from 'react';
import { ModalBackdrop } from './ModalBackdrop';
import { normalizeInviteCode } from '../services/groupActivityService';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

type Props = {
  visible: boolean;
  inviteCode: string | null;
  onClose: () => void;
  onCreateInvite: () => Promise<string>;
  onJoin: (code: string) => Promise<string>;
  onLeave: () => void;
  /** When true, copy reflects live ride pointers (no 1 km filter). */
  rideMode?: boolean;
};

export function GroupActivityModal({
  visible,
  inviteCode,
  onClose,
  onCreateInvite,
  onJoin,
  onLeave,
  rideMode = false,
}: Props) {
  const insets = useSafeAreaInsets();
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localCode, setLocalCode] = useState<string | null>(inviteCode);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const code = localCode ?? inviteCode;

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }

    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const run = async (fn: () => Promise<string>) => {
    setLoading(true);
    setError(null);
    try {
      const c = await fn();
      setLocalCode(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const runJoin = async () => {
    const normalized = normalizeInviteCode(joinCode);
    if (normalized.length < 4) {
      setError('Enter a valid invite code.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const c = await onJoin(normalized);
      setLocalCode(c);
      setJoinCode('');
      Keyboard.dismiss();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const sheetBottom =
    keyboardHeight > 0
      ? keyboardHeight
      : Math.max(insets.bottom, Platform.OS === 'ios' ? 28 : 16);

  const dismiss = () => {
    Keyboard.dismiss();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={dismiss}
      statusBarTranslucent
    >
      <ModalBackdrop onDismiss={dismiss} style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            {
              marginBottom: sheetBottom,
              maxHeight: keyboardHeight > 0 ? '72%' : '88%',
            },
          ]}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            bounces={false}
            contentContainerStyle={styles.sheetContent}
          >
            <Text style={styles.title}>Group activity</Text>
            <Text style={styles.sub}>
              {rideMode
                ? 'Invite friends to join your ride. Everyone’s live location appears on the map.'
                : 'Invite a friend to record together. When within 1 km, you’ll see each other on the map.'}
            </Text>

            {code ? (
              <View style={styles.codeBox}>
                <Text style={styles.codeLabel}>Invite code</Text>
                <Text style={styles.code}>{code}</Text>
                <Text style={styles.hint}>Share this code with your friend</Text>
              </View>
            ) : (
              <Pressable
                style={styles.primary}
                disabled={loading}
                onPress={() => void run(onCreateInvite)}
              >
                <Text style={styles.primaryText}>Create invite code</Text>
              </Pressable>
            )}

            <Text style={styles.or}>Join with a code</Text>
            <TextInput
              style={styles.input}
              placeholder="ABC123"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              value={joinCode}
              onChangeText={setJoinCode}
              returnKeyType="done"
              onSubmitEditing={() => void runJoin()}
            />
            <Pressable
              style={styles.secondary}
              disabled={loading}
              onPress={() => void runJoin()}
            >
              <Text style={styles.secondaryText}>Join group</Text>
            </Pressable>

            {code && (
              <Pressable
                style={styles.leave}
                onPress={() => {
                  onLeave();
                  setLocalCode(null);
                  onClose();
                }}
              >
                <Text style={styles.leaveText}>Leave group</Text>
              </Pressable>
            )}

            {error && <Text style={styles.error}>{error}</Text>}

            <Pressable
              style={styles.close}
              onPress={() => {
                Keyboard.dismiss();
                onClose();
              }}
            >
              <Text style={styles.closeText}>Done</Text>
            </Pressable>
          </ScrollView>
        </View>
      </ModalBackdrop>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    zIndex: 10,
    elevation: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  sheetContent: {
    padding: 24,
    paddingBottom: 8,
    gap: 12,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  sub: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  codeBox: {
    backgroundColor: colors.bg,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.tealGlow,
  },
  codeLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  code: {
    color: colors.tealLight,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 6,
    marginVertical: 8,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 12,
  },
  primary: {
    backgroundColor: colors.orange,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: colors.orangeDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  primaryText: {
    color: colors.textOnOrange,
    fontWeight: '800',
    fontSize: 16,
  },
  or: {
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
    fontSize: 13,
  },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.borderMuted,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 18,
    textAlign: 'center',
    letterSpacing: 4,
  },
  secondary: {
    borderWidth: 1.5,
    borderColor: colors.tealGlow,
    backgroundColor: colors.tealDim,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryText: {
    color: colors.tealLight,
    fontWeight: '700',
    fontSize: 15,
  },
  leave: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  leaveText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  error: {
    color: '#fecdd3',
    fontSize: 13,
    textAlign: 'center',
  },
  close: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  closeText: {
    color: colors.tealLight,
    fontSize: 16,
    fontWeight: '700',
  },
});
