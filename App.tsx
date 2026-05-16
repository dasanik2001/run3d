import './src/tasks/locationTask';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors } from './src/theme';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { RootActivityNavigator } from './src/navigation/RootActivityNavigator';
import { AuthScreen } from './src/screens/AuthScreen';

function AppGate() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.orange} />
      </View>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return <RootActivityNavigator />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppGate />
    </AuthProvider>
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
