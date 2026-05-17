import { Animated, StyleSheet, useColorScheme, View } from 'react-native';
import { MainApp } from '../MainApp';
import { ModeSelectScreen } from '../screens/ModeSelectScreen';
import { RideApp } from '../screens/RideApp';
import { colors } from '../theme';
import { useActivityStackTransition } from './useActivityStackTransition';

export function RootActivityNavigator() {
  const colorScheme = useColorScheme();
  const chromeBg =
    colorScheme === 'light' ? colors.safeAreaChromeLight : colors.safeAreaChromeDark;

  const {
    renderedRoute,
    push,
    pop,
    stackPop,
    activityTranslateX,
    modesTranslateX,
    scrimOpacity,
  } = useActivityStackTransition();

  return (
    <View style={[styles.root, { backgroundColor: chromeBg }]}>
      <Animated.View
        style={[
          styles.layer,
          { transform: [{ translateX: modesTranslateX }] },
        ]}
      >
        <ModeSelectScreen onSelect={push} />
      </Animated.View>

      {renderedRoute != null && (
        <>
          <Animated.View
            pointerEvents="none"
            style={[styles.scrim, { opacity: scrimOpacity }]}
          />
          <Animated.View
            style={[
              styles.layer,
              styles.activityLayer,
              { transform: [{ translateX: activityTranslateX }] },
            ]}
          >
            {renderedRoute === 'ride' ? (
              <RideApp onBack={pop} stackPop={stackPop} />
            ) : (
              <MainApp onBack={pop} stackPop={stackPop} />
            )}
          </Animated.View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  layer: {
    ...StyleSheet.absoluteFillObject,
  },
  activityLayer: {
    backgroundColor: colors.bg,
    shadowColor: '#000',
    shadowOffset: { width: -4, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 16,
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
  },
});
