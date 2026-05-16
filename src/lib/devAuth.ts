import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';

const DEV_AUTH_KEY = 'run3d:dev-auth';
export const DEV_USER_ID = '00000000-0000-4000-8000-000000000001';

/** Enabled in development unless explicitly turned off in .env */
export function isDevAuthBypassEnabled(): boolean {
  if (!__DEV__) return false;
  return process.env.EXPO_PUBLIC_AUTH_DEV_BYPASS !== 'false';
}

export function isRateLimitAuthError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('rate limit') ||
    lower.includes('over_email_send_rate_limit') ||
    lower.includes('too many requests')
  );
}

export function createDevUser(email: string): User {
  const normalized = email.trim().toLowerCase() || 'dev@run3d.local';
  return {
    id: DEV_USER_ID,
    app_metadata: { provider: 'dev' },
    user_metadata: { dev: true },
    aud: 'authenticated',
    created_at: new Date().toISOString(),
    email: normalized,
    phone: '',
    role: 'authenticated',
    updated_at: new Date().toISOString(),
  } as User;
}

export async function loadDevUser(): Promise<User | null> {
  try {
    const raw = await AsyncStorage.getItem(DEV_AUTH_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export async function saveDevUser(user: User): Promise<void> {
  await AsyncStorage.setItem(DEV_AUTH_KEY, JSON.stringify(user));
}

export async function clearDevUser(): Promise<void> {
  await AsyncStorage.removeItem(DEV_AUTH_KEY);
}
