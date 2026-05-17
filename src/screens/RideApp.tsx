import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Screen } from '../components/Screen';
import { DestinationSearch } from '../components/DestinationSearch';
import { EdgeSwipeBack } from '../components/EdgeSwipeBack';
import { GroupActivityModal } from '../components/GroupActivityModal';
import { GroupInviteButton, GroupInviteHint } from '../components/GroupInviteButton';
import { RideMap } from '../components/RideMap';
import { useAuth } from '../contexts/AuthContext';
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

type Props = {
  onBack: () => void;
  stackPop: StackPopControls;
};

export function RideApp({ onBack, stackPop }: Props) {
  const insets = useSafeAreaInsets();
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
    onBack();
  }, [groupModalOpen, ride.phase, navLayerVisible, endRideAnimated, onBack]);

  const canInteractivePop = !groupModalOpen;
  const interactivePop = canInteractivePop
    ? ride.phase === 'navigating' || navLayerVisible
      ? phaseStackPop
      : stackPop
    : undefined;

  const setupTranslateX = navProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -SCREEN_WIDTH * 0.1],
  });

  const navTranslateX = navProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_WIDTH, 0],
  });

  const setupContent = (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen style={styles.flex} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.header}>
          <Pressable onPress={onBack} hitSlop={12}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Go for a ride</Text>
          <GroupInviteButton
            groupId={groupId}
            onPress={() => setGroupModalOpen(true)}
          />
        </View>

        <View style={styles.startBox}>
          <Text style={styles.startLabel}>Start</Text>
          <Text style={styles.startValue}>Current location</Text>
          <Pressable onPress={() => void ride.refreshStart()}>
            <Text style={styles.refresh}>Refresh GPS</Text>
          </Pressable>
        </View>

        <GroupInviteHint groupId={groupId} inviteCode={inviteCode} />

        {ride.isGroupDestination && ride.groupPlan && (
          <View style={styles.groupDestBanner}>
            <Text style={styles.groupDestTitle}>Group destination</Text>
            <Text style={styles.groupDestSub} numberOfLines={2}>
              Set by {ride.groupPlan.setByName}
              {ride.waitingForGroupStart
                ? ' · Waiting for someone to start the ride'
                : ''}
            </Text>
          </View>
        )}

        <DestinationSearch
          currentLocation={ride.start}
          onSelect={ride.setDestination}
          selectedName={ride.destination?.name ?? null}
        />

        {ride.error && <Text style={styles.error}>{ride.error}</Text>}

        <Pressable
          style={[styles.startBtn, ride.loading && styles.disabled]}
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
      </Screen>
    </KeyboardAvoidingView>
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
            <Pressable onPress={endRideAnimated} hitSlop={12}>
              <Text style={styles.end}>End ride</Text>
            </Pressable>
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
      interactivePop={interactivePop}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  back: { color: colors.tealLight, fontSize: 16, fontWeight: '600' },
  headerTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  startBox: {
    marginHorizontal: 16,
    padding: 14,
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  startLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  startValue: { color: colors.text, fontSize: 16, fontWeight: '600', marginTop: 4 },
  refresh: { color: colors.tealLight, fontSize: 13, marginTop: 8, fontWeight: '600' },
  groupDestBanner: {
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    backgroundColor: colors.orangeDim,
    borderRadius: 12,
    borderWidth: 1,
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
    marginHorizontal: 16,
    marginBottom: 8,
  },
  startBtn: {
    marginHorizontal: 16,
    marginBottom: 24,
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
