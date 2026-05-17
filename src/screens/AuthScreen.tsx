import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Screen } from '../components/Screen';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme';
import { EdgeSwipeBack } from '../components/EdgeSwipeBack';

type Step = 'email' | 'code';

export function AuthScreen() {
  const { sendMagicCode, verifyMagicCode, signInDev, isConfigured, isDevBypass } =
    useAuth();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!isConfigured) {
    return (
      <Screen style={styles.safe}>
        <View style={styles.container}>
          <Text style={styles.title}>Setup required</Text>
          <Text style={styles.hint}>
            Add your Supabase project keys to a `.env` file in the project root:
          </Text>
          <Text style={styles.code}>
            EXPO_PUBLIC_SUPABASE_URL=your-project-url{'\n'}
            EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
          </Text>
          <Text style={styles.hint}>
            Then run the SQL in `supabase/schema.sql` in the Supabase SQL editor,
            enable Email auth, and restart Expo with `npx expo start -c`.
          </Text>
        </View>
      </Screen>
    );
  }

  const onSendCode = async () => {
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      await sendMagicCode(email);
      setStep('code');
      if (isDevBypass) {
        setInfo('Dev mode: enter any 6 digits (e.g. 000000). No email sent.');
      } else {
        setInfo(`We sent a login code to ${email.trim().toLowerCase()}`);
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not send code.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const goToEmailStep = useCallback(() => {
    setStep('email');
    setCode('');
    setError(null);
    setInfo(null);
  }, []);

  const onVerify = async () => {
    setLoading(true);
    setError(null);
    try {
      await verifyMagicCode(email, code);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid or expired code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <EdgeSwipeBack
      style={styles.flex}
      enabled={step === 'code'}
      onBack={goToEmailStep}
    >
    <Screen style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          <Text style={styles.brand}>Run3D</Text>
          <Text style={styles.title}>
            {step === 'email' ? 'Create account or sign in' : 'Enter your code'}
          </Text>
          <Text style={styles.subtitle}>
            {step === 'email'
              ? 'We email you a 6-digit code. No password needed.'
              : 'Check your inbox (and spam) for the 6-digit code—not a sign-in link.'}
          </Text>
         

          {step === 'email' ? (
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              value={email}
              onChangeText={setEmail}
              editable={!loading}
            />
          ) : (
            <TextInput
              style={styles.input}
              placeholder="123456"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              maxLength={8}
              value={code}
              onChangeText={setCode}
              editable={!loading}
            />
          )}

          {info && <Text style={styles.info}>{info}</Text>}
          {error && <Text style={styles.error}>{error}</Text>}

          <Pressable
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={() => void (step === 'email' ? onSendCode() : onVerify())}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.textOnOrange} />
            ) : (
              <Text style={styles.btnText}>
                {step === 'email' ? 'Send magic code' : 'Verify & continue'}
              </Text>
            )}
          </Pressable>

          {step === 'code' && (
            <Pressable
              style={styles.link}
              onPress={goToEmailStep}
              disabled={loading}
            >
              <Text style={styles.linkText}>Use a different email</Text>
            </Pressable>
          )}

          {isDevBypass && (
            <Pressable
              style={styles.devBtn}
              onPress={() => {
                setLoading(true);
                setError(null);
                void signInDev(email || 'dev@run3d.local').catch((e) => {
                  setError(e instanceof Error ? e.message : 'Dev login failed.');
                }).finally(() => setLoading(false));
              }}
              disabled={loading}
            >
              <Text style={styles.devBtnText}>
                Dev login (skip email — no rate limit)
              </Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </Screen>
    </EdgeSwipeBack>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  brand: {
    color: colors.tealLight,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderMuted,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 16,
  },
  btn: {
    backgroundColor: colors.orange,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: colors.orangeDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  btnDisabled: {
    opacity: 0.7,
  },
  btnText: {
    color: colors.textOnOrange,
    fontSize: 16,
    fontWeight: '800',
  },
  link: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  linkText: {
    color: colors.tealLight,
    fontSize: 14,
    fontWeight: '600',
  },
  error: {
    color: '#fecdd3',
    fontSize: 14,
  },
  info: {
    color: colors.tealMuted,
    fontSize: 14,
  },
  hint: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  setupHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 4,
  },
  code: {
    color: colors.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 12,
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 8,
    lineHeight: 18,
  },
  devBtn: {
    marginTop: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.5)',
    backgroundColor: colors.warningDim,
    alignItems: 'center',
  },
  devBtnText: {
    color: '#fde68a',
    fontSize: 14,
    fontWeight: '700',
  },
});
