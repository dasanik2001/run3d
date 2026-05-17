import { useCallback, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MainApp } from '../MainApp';
import { ActivityModePager } from '../components/ActivityModePager';
import { ModeTabDock } from '../components/ModeTabDock';
import {
  ShellActionBar,
  SHELL_ACTION_BAR_GAP,
  SHELL_ACTION_BAR_HEIGHT,
} from '../components/ShellActionBar';
import { type ModeTabId } from '../components/ModeMotionTabs';
import { RideApp } from './RideApp';
import { ActivityShellProvider } from '../contexts/ActivityShellContext';
import { useAuth } from '../contexts/AuthContext';
import { useModeTabSwipe } from '../hooks/useModeTabSwipe';
import { colors } from '../theme';
import { getTimeGreeting } from '../utils/greeting';

export type AppMode = ModeTabId;

const DOCK_BOTTOM_GAP = 6;
const TOP_BAR_BODY = 36;
const TOP_BAR_CHROME_PAD = 14;
const TAB_DOCK_HEIGHT = 72;

export function ActivityHomeScreen() {
  return (
    <ActivityShellProvider>
      <ActivityHomeContent />
    </ActivityShellProvider>
  );
}

function ActivityHomeContent() {
  const { user, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<AppMode>('run');

  const switchMode = useCallback((next: AppMode) => {
    setMode(next);
  }, []);

  const {
    panHandlers,
    translateX,
    tabPosition,
    pagerWidth,
    setPagerWidth,
    snapToIndex,
  } = useModeTabSwipe({
    activeId: mode,
    onChange: switchMode,
  });

  const onSelectTabIndex = useCallback(
    (index: number) => {
      snapToIndex(index, true, true);
    },
    [snapToIndex],
  );

  const dockBottom = Math.max(insets.bottom, 10) + DOCK_BOTTOM_GAP;
  const shellActionReserve =
    SHELL_ACTION_BAR_HEIGHT + SHELL_ACTION_BAR_GAP * 2;
  const shellBottomInset =
    dockBottom + TAB_DOCK_HEIGHT + shellActionReserve;
  const shellTopInset = insets.top + TOP_BAR_BODY + TOP_BAR_CHROME_PAD;

  return (
    <View style={styles.root}>
      <ActivityModePager
        translateX={translateX}
        pagerWidth={pagerWidth}
        onLayoutWidth={setPagerWidth}
      >
        <MainApp
          embedded
          shellActive={mode === 'run'}
          shellBottomInset={shellBottomInset}
          shellTopInset={shellTopInset}
        />
        <RideApp
          embedded
          shellActive={mode === 'ride'}
          shellBottomInset={shellBottomInset}
          shellTopInset={shellTopInset}
        />
      </ActivityModePager>

      <View
        style={[
          styles.topBar,
          {
            minHeight: shellTopInset,
            paddingTop: insets.top + 8,
            paddingBottom: TOP_BAR_CHROME_PAD,
            paddingLeft: 12 + insets.left,
            paddingRight: 12 + insets.right,
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.topBarRow} pointerEvents="auto">
          <Text style={styles.greeting} numberOfLines={1}>
            {getTimeGreeting()}
          </Text>
          <Pressable onPress={() => void signOut()} hitSlop={8}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>
      </View>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: dockBottom,
            paddingLeft: 12 + insets.left,
            paddingRight: 12 + insets.right,
          },
        ]}
        pointerEvents="box-none"
      >
        <ShellActionBar />
        <ModeTabDock
          activeId={mode}
          onChange={switchMode}
          tabPosition={tabPosition}
          onSelectIndex={onSelectTabIndex}
          panHandlers={panHandlers}
        />
      </View>
    </View>
  );
}

/** @deprecated Use ActivityHomeScreen */
export const ModeSelectScreen = ActivityHomeScreen;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    justifyContent: 'flex-end',
    backgroundColor: colors.safeAreaChromeDark,
    zIndex: 20,
    elevation: 20,
  },
  topBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greeting: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
    zIndex: 20,
    elevation: 20,
  },
  signOutText: {
    color: colors.tealLight,
    fontSize: 13,
    fontWeight: '600',
  },
});
