import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Keyboard,
  type KeyboardEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { DestinationSearch } from '../components/DestinationSearch';
import { RideSetupMap } from '../components/RideSetupMap';
import { EdgeSwipeBack } from '../components/EdgeSwipeBack';
import { GroupActivityModal } from '../components/GroupActivityModal';
import { GroupInviteButton, GroupInviteHint } from '../components/GroupInviteButton';
import { RideMap } from '../components/RideMap';
import { useAuth } from '../contexts/AuthContext';
import {
  useRegisterShellActions,
  type ShellActionState,
} from '../contexts/ActivityShellContext';
import { useGroupActivity } from '../hooks/useGroupActivity';
import { useRideSession } from '../hooks/useRideSession';
import {
  SCREEN_WIDTH,
  runStackSpring,
  type StackPopControls,
} from '../navigation/stackTransition';
import { formatDistance, formatDuration } from '../utils/geo';
import { colors } from '../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const POP_DISTANCE_RATIO = 0.33;
const POP_VELOCITY = 0.4;
const SETUP_HEADER_BODY = 58;
const SETUP_SHEET_FRACTION = 0.5;
/** Matches shell footer / Start navigation horizontal inset. */
const SETUP_SHEET_PAD_H = 12;
const SETUP_SHEET_PAD_TOP = 4;
const SETUP_SHEET_PAD_INNER = 16;
const SETUP_SHEET_GAP = 10;

type Props = {
  onBack?: () => void;
  stackPop?: StackPopControls;
  /** Hosted inside tab shell — no back-to-modes or parent stack swipe. */
  embedded?: boolean;
  shellBottomInset?: number;
  shellTopInset?: number;
  shellActive?: boolean;
};

export function RideApp({
  onBack,
  stackPop,
  embedded,
  shellBottomInset = 0,
  shellTopInset = 0,
  shellActive = false,
}: Props) {
  const insets = useSafeAreaInsets();
  const [layoutHeight, setLayoutHeight] = useState(0);
  const setupHeaderH =
    (embedded ? shellTopInset : insets.top) + SETUP_HEADER_BODY;
  const setupBodyH = Math.max(
    0,
    (layoutHeight > 0 ? layoutHeight : 0) - setupHeaderH,
  );
  const setupSheetH = setupBodyH * SETUP_SHEET_FRACTION;
  const setupScrollRef = useRef<ScrollView>(null);
  const keyboardLift = useRef(new Animated.Value(0)).current;

  const dismissSetupKeyboard = useCallback(() => {
    Keyboard.dismiss();
  }, []);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const animateLift = (toValue: number, duration: number) => {
      Animated.timing(keyboardLift, {
        toValue,
        duration,
        useNativeDriver: false,
      }).start();
    };

    const onShow = (e: KeyboardEvent) => {
      const lift = Math.max(0, e.endCoordinates.height - insets.bottom);
      animateLift(lift, Platform.OS === 'ios' ? e.duration : 250);
      requestAnimationFrame(() => {
        setupScrollRef.current?.scrollToEnd({ animated: true });
      });
    };

    const onHide = (e: KeyboardEvent) => {
      animateLift(0, Platform.OS === 'ios' ? (e.duration ?? 250) : 250);
    };

    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [insets.bottom, keyboardLift]);
  const { user } = useAuth();
  const displayName = user?.email?.split('@')[0] ?? 'You';
  const userId = user?.id ?? '';

  const {
    groupId,
    inviteCode,
    startInvite,
    joinInvite,
    leaveGroup,
    refreshGroup,
  } = useGroupActivity(null, false);

  useEffect(() => {
    void refreshGroup();
  }, [refreshGroup]);

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [navLayerVisible, setNavLayerVisible] = useState(false);
  const navProgress = useRef(new Animated.Value(0)).current;
  const navAnimatingRef = useRef(false);

  const ride = useRideSession({
    userId,
    displayName,
    groupId,
  });

  useEffect(() => {
    if (ride.phase !== 'navigating' || navLayerVisible || navAnimatingRef.current) {
      return;
    }
    setNavLayerVisible(true);
    navProgress.setValue(0);
    navAnimatingRef.current = true;
    runStackSpring(navProgress, 1, () => {
      navAnimatingRef.current = false;
    });
  }, [ride.phase, navLayerVisible, navProgress]);

  const endRideAnimated = useCallback(() => {
    if (!navLayerVisible || navAnimatingRef.current) return;
    navAnimatingRef.current = true;
    runStackSpring(navProgress, 0, (finished) => {
      navAnimatingRef.current = false;
      if (finished) {
        ride.endRide();
        setNavLayerVisible(false);
      }
    });
  }, [navLayerVisible, navProgress, ride]);

  const applyPhaseGesture = useCallback(
    (dx: number) => {
      const p = Math.max(0, Math.min(1, 1 - dx / SCREEN_WIDTH));
      navProgress.setValue(p);
    },
    [navProgress],
  );

  const finishPhaseGesture = useCallback(
    (dx: number, vx: number) => {
      const shouldPop =
        dx >= SCREEN_WIDTH * POP_DISTANCE_RATIO ||
        (dx > 48 && vx > POP_VELOCITY);

      if (shouldPop) {
        endRideAnimated();
        return;
      }

      navAnimatingRef.current = true;
      runStackSpring(navProgress, 1, () => {
        navAnimatingRef.current = false;
      });
    },
    [endRideAnimated, navProgress],
  );

  const phaseStackPop = useMemo<StackPopControls>(
    () => ({
      onGestureMove: applyPhaseGesture,
      onGestureEnd: finishPhaseGesture,
    }),
    [applyPhaseGesture, finishPhaseGesture],
  );

  const handleSwipeBack = useCallback(() => {
    if (groupModalOpen) {
      setGroupModalOpen(false);
      return;
    }
    if (ride.phase === 'navigating' || navLayerVisible) {
      endRideAnimated();
      return;
    }
    onBack?.();
  }, [groupModalOpen, ride.phase, navLayerVisible, endRideAnimated, onBack]);

  const canInteractivePop = !groupModalOpen;
  const interactivePop = canInteractivePop
    ? ride.phase === 'navigating' || navLayerVisible
      ? phaseStackPop
      : embedded
        ? undefined
        : stackPop
    : undefined;

  const shellActions = useMemo((): ShellActionState => {
    if (!embedded || !shellActive) {
      return { visible: false };
    }
    if (ride.phase === 'navigating' || navLayerVisible) {
      return {
        visible: true,
        primary: {
          label: 'End ride',
          onPress: endRideAnimated,
          variant: 'danger',
        },
      };
    }
    if (ride.phase === 'setup') {
      return {
        visible: true,
        primary: {
          label: groupId ? 'Start ride for group' : 'Start navigation',
          onPress: () => void ride.beginNavigation(),
          disabled: ride.loading || !ride.destination || !ride.start,
          loading: ride.loading,
          variant: 'primary',
        },
      };
    }
    return { visible: false };
  }, [
    embedded,
    shellActive,
    ride.phase,
    ride.loading,
    ride.destination,
    ride.start,
    ride.beginNavigation,
    navLayerVisible,
    groupId,
    endRideAnimated,
  ]);

  useRegisterShellActions(embedded && shellActive, shellActions, [
    embedded,
    shellActive,
    ride.phase,
    ride.loading,
    ride.destination?.latitude,
    ride.destination?.longitude,
    ride.start?.latitude,
    ride.start?.longitude,
    navLayerVisible,
    groupId,
  ]);

  const setupTranslateX = navProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -SCREEN_WIDTH * 0.1],
  });

  const navTranslateX = navProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_WIDTH, 0],
  });

  const setupDestination = useMemo(
    () =>
      ride.destination
        ? {
            latitude: ride.destination.latitude,
            longitude: ride.destination.longitude,
          }
        : null,
    [ride.destination],
  );

  const setupContent = (
    <View style={styles.flex}>
      <RideSetupMap
        start={ride.start}
        destination={setupDestination}
        onMapPress={dismissSetupKeyboard}
      />
      <View style={styles.setupOverlay} pointerEvents="box-none">
        <View
          style={[
            styles.setupHeaderChrome,
            {
              paddingTop: embedded ? shellTopInset : insets.top,
              paddingLeft: insets.left + 12,
              paddingRight: insets.right + 12,
            },
          ]}
          pointerEvents="auto"
        >
          <View style={styles.header}>
            {!embedded && onBack ? (
              <Pressable onPress={onBack} hitSlop={12}>
                <Text style={styles.back}>← Back</Text>
              </Pressable>
            ) : (
              <View style={styles.headerSpacer} />
            )}
            <Text style={styles.headerTitle}>Ready to roll?</Text>
            <GroupInviteButton
              groupId={groupId}
              onPress={() => setGroupModalOpen(true)}
            />
          </View>
        </View>

        <View style={styles.setupMapTouch} pointerEvents="none" />

        <Animated.View
          style={[
            styles.setupBottom,
            {
              height: setupSheetH,
              bottom: keyboardLift,
              left: SETUP_SHEET_PAD_H + insets.left,
              right: SETUP_SHEET_PAD_H + insets.right,
              marginBottom: shellBottomInset,
              marginTop: SETUP_SHEET_PAD_TOP,
            },
          ]}
          pointerEvents="box-none"
        >
          <ScrollView
            ref={setupScrollRef}
            style={styles.setupScroll}
            contentContainerStyle={[
              styles.setupScrollContent,
              styles.setupScrollContentPad,
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            bounces={false}
            nestedScrollEnabled
          >
          <View style={[styles.panelCard, styles.routeFieldCard, styles.setupSheetItem]}>
            <Text style={styles.startLabel}>Start</Text>
            <Text style={styles.startValue}>Current location</Text>
            <Pressable
              style={styles.refreshBtn}
              onPress={() => void ride.refreshStart()}
            >
              <Text style={styles.refresh}>Refresh GPS</Text>
            </Pressable>
          </View>

          <GroupInviteHint
            groupId={groupId}
            inviteCode={inviteCode}
            variant="sheet"
          />

          {ride.isGroupDestination && ride.groupPlan && (
            <View
              style={[styles.panelCard, styles.groupDestBanner, styles.setupSheetItem]}
            >
              <Text style={styles.groupDestTitle}>Group destination</Text>
              <Text style={styles.groupDestSub} numberOfLines={2}>
                Set by {ride.groupPlan.setByName}
                {ride.waitingForGroupStart
                  ? ' · Waiting for someone to start the ride'
                  : ''}
              </Text>
            </View>
          )}

          <View style={[styles.panelCard, styles.routeFieldCard, styles.setupSheetItem]}>
            <DestinationSearch
              currentLocation={ride.start}
              onSelect={ride.setDestination}
              selectedName={ride.destination?.name ?? null}
              overlay
            />
          </View>

          {ride.error ? (
            <Text style={[styles.error, styles.setupSheetItem]}>{ride.error}</Text>
          ) : null}

          {!embedded && (
            <Pressable
              style={[styles.startBtn, styles.setupSheetItem, ride.loading && styles.disabled]}
              disabled={ride.loading || !ride.destination || !ride.start}
              onPress={() => void ride.beginNavigation()}
            >
              {ride.loading ? (
                <ActivityIndicator color={colors.textOnOrange} />
              ) : (
                <Text style={styles.startBtnText}>
                  {groupId ? 'Start ride for group' : 'Start navigation'}
                </Text>
              )}
            </Pressable>
          )}
          </ScrollView>
        </Animated.View>
      </View>
    </View>
  );

  const navContent = (
    <>
      {ride.start && ride.destination && ride.route && (
        <RideMap
          start={ride.start}
          destination={{
            latitude: ride.destination.latitude,
            longitude: ride.destination.longitude,
          }}
          route={ride.route.coordinates}
          userLocation={ride.userLocation}
          userSpeedMps={ride.userLocation?.speed ?? null}
          peerMarkers={ride.peerMarkers}
          userMarkerColor={ride.userMarkerColor}
          navigating
        />
      )}
      <View style={styles.navOverlay} pointerEvents="box-none">
        <View
          style={[
            styles.navHeaderChrome,
            {
              paddingTop: insets.top,
              paddingLeft: insets.left + 12,
              paddingRight: insets.right + 12,
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.navHeader}>
            {embedded ? (
              <View style={styles.headerSpacer} />
            ) : (
              <Pressable onPress={endRideAnimated} hitSlop={12}>
                <Text style={styles.end}>End ride</Text>
              </Pressable>
            )}
            <GroupInviteButton
              groupId={groupId}
              onPress={() => setGroupModalOpen(true)}
            />
          </View>
        </View>
        <View
          style={[
            styles.navBody,
            { paddingLeft: insets.left, paddingRight: insets.right },
          ]}
          pointerEvents="box-none"
        >
        <View style={styles.navPanel} pointerEvents="none">
          <Text style={styles.dest} numberOfLines={2}>
            → {ride.destination?.name}
          </Text>
          <View style={styles.navRow}>
            <View style={styles.navStat}>
              <Text style={styles.navLabel}>Remaining</Text>
              <Text style={styles.navValue}>
                {formatDistance(ride.remainingM)}
              </Text>
            </View>
            <View style={styles.navStat}>
              <Text style={styles.navLabel}>ETA</Text>
              <Text style={styles.navValue}>
                {ride.etaSec != null ? formatDuration(ride.etaSec) : '—'}
              </Text>
            </View>
          </View>
          {ride.peerMarkers.length > 0 && (
            <Text style={styles.peers}>
              Riding with:{' '}
              {ride.peerMarkers.map((p) => p.displayName).join(', ')}
            </Text>
          )}
          {ride.arrived && (
            <Text style={styles.arrived}>
              You’ve arrived at your destination
            </Text>
          )}
        </View>
        </View>
      </View>
    </>
  );

  return (
    <EdgeSwipeBack
      style={styles.root}
      onBack={handleSwipeBack}
      enabled={!embedded || ride.phase === 'navigating' || navLayerVisible}
      interactivePop={interactivePop}
      onLayout={(e) => setLayoutHeight(e.nativeEvent.layout.height)}
    >
      <StatusBar style="light" />
      <View style={styles.stack}>
        <Animated.View
          style={[styles.stackLayer, { transform: [{ translateX: setupTranslateX }] }]}
        >
          {setupContent}
        </Animated.View>
        {navLayerVisible && (
          <Animated.View
            style={[
              styles.stackLayer,
              styles.navLayer,
              { transform: [{ translateX: navTranslateX }] },
            ]}
          >
            {navContent}
          </Animated.View>
        )}
      </View>

      <GroupActivityModal
        visible={groupModalOpen}
        inviteCode={inviteCode}
        rideMode
        onClose={() => setGroupModalOpen(false)}
        onCreateInvite={startInvite}
        onJoin={joinInvite}
        onLeave={leaveGroup}
      />
    </EdgeSwipeBack>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  stack: {
    flex: 1,
    overflow: 'hidden',
  },
  stackLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  navLayer: {
    backgroundColor: colors.bg,
    shadowColor: '#000',
    shadowOffset: { width: -4, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 12,
  },
  setupOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'column',
  },
  setupHeaderChrome: {
    backgroundColor: colors.safeAreaChromeDark,
    paddingBottom: 10,
    flexShrink: 0,
  },
  /** Map pass-through above the floating form sheet */
  setupMapTouch: {
    flex: 1,
    minHeight: 0,
  },
  /** 50% form sheet — inset like shell Start navigation button */
  setupBottom: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: colors.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  setupScroll: {
    flex: 1,
  },
  setupScrollContent: {
    gap: SETUP_SHEET_GAP,
    flexGrow: 1,
  },
  setupScrollContentPad: {
    paddingTop: SETUP_SHEET_PAD_INNER,
    paddingBottom: SETUP_SHEET_PAD_INNER,
    paddingHorizontal: SETUP_SHEET_PAD_INNER,
  },
  setupSheetItem: {
    marginTop: 0,
  },
  panelCard: {
    backgroundColor: 'rgba(11, 30, 34, 0.92)',
    borderRadius: 14,
    paddingVertical: SETUP_SHEET_PAD_INNER,
    paddingHorizontal: SETUP_SHEET_PAD_INNER,
    borderWidth: 1,
    borderColor: colors.border,
  },
  routeFieldCard: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSpacer: { width: 56 },
  back: { color: colors.tealLight, fontSize: 16, fontWeight: '600' },
  headerTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  startLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  startValue: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  refreshBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingVertical: 4,
  },
  refresh: {
    color: colors.tealLight,
    fontSize: 13,
    fontWeight: '600',
  },
  groupDestBanner: {
    backgroundColor: 'rgba(249, 115, 22, 0.22)',
    borderColor: colors.orangeGlow,
  },
  groupDestTitle: {
    color: colors.orangeLight,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  groupDestSub: {
    color: colors.text,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  error: {
    color: '#fecdd3',
    textAlign: 'center',
    paddingVertical: 8,
    paddingHorizontal: SETUP_SHEET_PAD_INNER,
  },
  startBtn: {
    marginTop: SETUP_SHEET_PAD_TOP,
    backgroundColor: colors.orange,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: colors.orangeDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  disabled: { opacity: 0.6 },
  startBtnText: { color: colors.textOnOrange, fontSize: 17, fontWeight: '800' },
  navOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'column',
  },
  navHeaderChrome: {
    width: '100%',
    paddingBottom: 10,
    backgroundColor: colors.safeAreaChromeDark,
  },
  navBody: {
    flex: 1,
  },
  navHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  end: { color: colors.danger, fontSize: 16, fontWeight: '700' },
  navPanel: {
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: 'rgba(11, 30, 34, 0.92)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dest: { color: colors.text, fontSize: 14, fontWeight: '600', marginBottom: 12 },
  navRow: { flexDirection: 'row', gap: 16 },
  navStat: { flex: 1 },
  navLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  navValue: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 4 },
  peers: { color: colors.tealMuted, fontSize: 12, marginTop: 10 },
  arrived: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
    textAlign: 'center',
  },
});
