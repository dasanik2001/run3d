import './src/tasks/locationTask';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, useColorScheme, View } from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import { AppErrorBoundary } from './src/components/AppErrorBoundary';
import { Screen } from './src/components/Screen';
import { colors } from './src/theme';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { RootActivityNavigator } from './src/navigation/RootActivityNavigator';
import { AuthScreen } from './src/screens/AuthScreen';

function AppGate() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <Screen style={styles.loading}>
        <ActivityIndicator size="large" color={colors.orange} />
      </Screen>
    );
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
  loading: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
