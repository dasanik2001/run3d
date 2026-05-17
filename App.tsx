import './src/tasks/locationTask';
import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, useColorScheme, View } from 'react-native';
import { colors } from './src/theme';
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import { AppErrorBoundary } from './src/components/AppErrorBoundary';
import { ActivityBootSplash } from './src/components/ActivityBootSplash';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { RootActivityNavigator } from './src/navigation/RootActivityNavigator';
import { AuthScreen } from './src/screens/AuthScreen';

/** Avoid a one-frame flash of the boot splash when auth resolves instantly. */
const SPLASH_DELAY_MS = 120;

function AppGate() {
  const { user, loading } = useAuth();
  const [showSplash, setShowSplash] = useState(false);

  useEffect(() => {
    if (!loading) {
      setShowSplash(false);
      return;
    }
    const id = setTimeout(() => setShowSplash(true), SPLASH_DELAY_MS);
    return () => clearTimeout(id);
  }, [loading]);

  if (loading && showSplash) {
    return <ActivityBootSplash />;
  }

  if (loading) {
    return <View style={styles.holding} />;
  }

  if (!user) {
    return <AuthScreen />;
  }

  return <RootActivityNavigator />;
}

export default function App() {
  const colorScheme = useColorScheme();

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style={colorScheme === 'light' ? 'dark' : 'light'} />
      <AppErrorBoundary>
        <AuthProvider>
          <AppGate />
        </AuthProvider>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  holding: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
