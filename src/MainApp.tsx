import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ActivityHistoryModal } from './components/ActivityHistoryModal';
import { ActivityMap } from './components/ActivityMap';
import { ActivityPlaybackControls } from './components/ActivityPlaybackControls';
import { BackgroundBanner } from './components/BackgroundBanner';
import { EdgeSwipeBack } from './components/EdgeSwipeBack';
import { ControlBar } from './components/ControlBar';
import { GroupActivityModal } from './components/GroupActivityModal';
import { GroupInviteButton, GroupInviteHint } from './components/GroupInviteButton';
import { PersonSelector } from './components/PersonSelector';
import { SavedToast } from './components/SavedToast';
import { ShareActivityCapture } from './components/ShareActivityCapture';
import { ShareRunButton } from './components/ShareRunButton';
import { StatsOverlay } from './components/StatsOverlay';
import { useAuth } from './contexts/AuthContext';
import {
  useRegisterShellActions,
  type ShellActionState,
} from './contexts/ActivityShellContext';
import { useActivityTracker } from './hooks/useActivityTracker';
import { useRecordingSession } from './hooks/useRecordingSession';
import { useGroupActivity } from './hooks/useGroupActivity';
import { useRoutePlayback } from './hooks/useRoutePlayback';
import { loadParticipantRuns } from './services/groupActivityService';
import type { SavedActivity } from './types/activity';
import { type ParticipantRun, type PeerMapMarker } from './types/group';
import { buildParticipantColorMap, colorForUserId } from './utils/participantColor';
import { getNearbyPeerMarkers } from './utils/nearbyPeers';
import type { TrackPoint } from './utils/geo';
import { colors } from './theme';
import type { StackPopControls } from './navigation/stackTransition';

type ReplayState = {
  participants: ParticipantRun[];
  selectedUserId: string;
};

type MainAppProps = {
  onBack?: () => void;
  stackPop?: StackPopControls;
  /** Hosted inside tab shell — no back-to-modes or stack swipe. */
  embedded?: boolean;
  /** Clears the floating tab dock at the bottom of the home shell. */
  shellBottomInset?: number;
  /** Clears the account bar at the top of the home shell. */
  shellTopInset?: number;
  /** This mode is the selected tab in the home shell. */
  shellActive?: boolean;
};

export function MainApp({
  onBack,
  stackPop,
  embedded,
  shellBottomInset = 0,
  shellTopInset = 0,
  shellActive = false,
}: MainAppProps) {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const displayName = user?.email?.split('@')[0] ?? user?.email ?? 'You';
  const session = useRecordingSession();

  const {
    status,
    points,
    current,
    stats,
    permissionGranted,
    backgroundGranted,
    error,
    warning,
    lastSaved,
    isStarting,
    isFinishing,
    start,
    pause,
    resume,
    stop,
    reset,
    requestPermission,
  } = useActivityTracker({
    userId: user?.id,
    displayName,
  });

  const {
    groupId,
    inviteCode,
    nearbyLive,
    startInvite,
    joinInvite,
    leaveGroup,
  } = useGroupActivity(current, status === 'recording');

  const [historyOpen, setHistoryOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [replayState, setReplayState] = useState<ReplayState | null>(null);
  const [toastActivity, setToastActivity] = useState<SavedActivity | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [shareActivity, setShareActivity] = useState<SavedActivity | null>(null);
  const [shareRouteColor, setShareRouteColor] = useState(colors.mapRoute);
  const [shareError, setShareError] = useState<string | null>(null);

  const selectedParticipant = replayState?.participants.find(
    (p) => p.userId === replayState.selectedUserId,
  );

  const playbackPoints = selectedParticipant?.activity.points ?? [];

  const playback = useRoutePlayback({
    points: playbackPoints,
    autoPlay: replayState != null && playbackPoints.length > 1,
    speed: 1.2,
  });

  const liveColorMap = useMemo(() => {
    if (!user?.id) return new Map<string, string>();
    return buildParticipantColorMap([
      user.id,
      ...nearbyLive.map((l) => l.userId),
    ]);
  }, [user?.id, nearbyLive]);

  const livePeerMarkers: PeerMapMarker[] = useMemo(() => {
    if (replayState || status !== 'recording' || !current) return [];
    return nearbyLive.map((l) => ({
      userId: l.userId,
      displayName: l.displayName,
      point: {
        latitude: l.latitude,
        longitude: l.longitude,
        timestamp: l.updatedAt,
        altitude: null,
        speed: null,
      },
      color: liveColorMap.get(l.userId) ?? colorForUserId(l.userId),
    }));
  }, [replayState, status, current, nearbyLive, liveColorMap]);

  const replayPeerMarkers = useMemo(() => {
    if (!replayState || !playback.currentPoint) return [];
    return getNearbyPeerMarkers(
      playback.currentPoint,
      replayState.selectedUserId,
      replayState.participants,
    );
  }, [replayState, playback.currentPoint, playback.index]);

  const mapPoints: TrackPoint[] = replayState
    ? playback.visiblePoints
    : points;

  const mapCurrent: TrackPoint | null = replayState
    ? playback.currentPoint
    : current;

  const mapStatus = replayState ? 'idle' : status;

  const mapRouteColor = replayState
    ? (selectedParticipant?.color ?? colors.mapRoute)
    : (liveColorMap.get(user?.id ?? '') ?? colors.mapRoute);

  useEffect(() => {
    if (!lastSaved) return;
    setToastActivity(lastSaved);
    const id = setTimeout(() => setToastActivity(null), 5000);
    return () => clearTimeout(id);
  }, [lastSaved]);

  const handleSelectActivity = useCallback(async (activity: SavedActivity) => {
    let participants: ParticipantRun[];

    if (activity.groupId) {
      participants = await loadParticipantRuns(activity.groupId);
    } else {
      participants = [];
    }

    const uid = activity.userId ?? user?.id ?? 'me';
    const has = participants.some((p) => p.activity.id === activity.id);
    if (!has) {
      participants = [
        {
          userId: uid,
          displayName: activity.displayName ?? displayName,
          color: colorForUserId(uid, [
            uid,
            ...participants.map((p) => p.userId),
          ]),
          activity,
        },
        ...participants,
      ];
    }

    setReplayState({
      participants,
      selectedUserId: uid,
    });
  }, [user?.id, displayName]);

  const clearReplay = useCallback(() => {
    setReplayState(null);
    playback.reset();
  }, [playback]);

  const openShare = useCallback((activity: SavedActivity, color?: string) => {
    setShareError(null);
    setShareRouteColor(color ?? colors.mapRoute);
    setShareActivity(activity);
  }, []);

  const selectRunner = useCallback(
    (userId: string) => {
      setReplayState((s) => (s ? { ...s, selectedUserId: userId } : s));
      playback.reset();
    },
    [playback],
  );

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      clearReplay();
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  const handleSwipeBack = useCallback(() => {
    if (historyOpen) {
      setHistoryOpen(false);
      return;
    }
    if (groupModalOpen) {
      setGroupModalOpen(false);
      return;
    }
    if (shareActivity) {
      setShareActivity(null);
      return;
    }
    if (replayState) {
      clearReplay();
      return;
    }
    onBack?.();
  }, [
    historyOpen,
    groupModalOpen,
    shareActivity,
    replayState,
    clearReplay,
    onBack,
  ]);

  const canStackPop =
    !historyOpen &&
    !groupModalOpen &&
    !shareActivity &&
    !replayState;

  const hasRoute = points.length > 0;

  const shellActions = useMemo((): ShellActionState => {
    if (!embedded || !shellActive || replayState) {
      return { visible: false };
    }
    if (status === 'idle') {
      return {
        visible: true,
        primary: {
          label: isStarting ? 'Starting…' : 'Start navigation',
          onPress: () => void start(),
          disabled: isStarting,
          loading: isStarting,
          variant: 'primary',
        },
        ...(hasRoute
          ? {
              link: {
                label: 'Clear route',
                onPress: () => void reset(),
              },
            }
          : {}),
      };
    }
    if (status === 'recording') {
      return {
        visible: true,
        secondary: {
          label: 'Pause',
          onPress: () => void pause(),
          variant: 'secondary',
        },
        primary: {
          label: isFinishing ? 'Saving…' : 'Finish',
          onPress: () => void stop(),
          disabled: isFinishing,
          loading: isFinishing,
          variant: 'danger',
        },
      };
    }
    if (status === 'paused') {
      return {
        visible: true,
        secondary: {
          label: 'Resume',
          onPress: () => void resume(),
          variant: 'secondary',
        },
        primary: {
          label: isFinishing ? 'Saving…' : 'Finish',
          onPress: () => void stop(),
          disabled: isFinishing,
          loading: isFinishing,
          variant: 'dangerOutline',
        },
      };
    }
    return { visible: false };
  }, [
    embedded,
    shellActive,
    replayState,
    status,
    isStarting,
    isFinishing,
    hasRoute,
    start,
    pause,
    resume,
    stop,
    reset,
  ]);

  useRegisterShellActions(embedded && shellActive, shellActions, [
    embedded,
    shellActive,
    replayState,
    status,
    isStarting,
    isFinishing,
    hasRoute,
  ]);

  return (
    <EdgeSwipeBack
      style={styles.root}
      onBack={handleSwipeBack}
      enabled={!embedded}
      interactivePop={!embedded && canStackPop ? stackPop : undefined}
    >
      <StatusBar style="light" />
      <ActivityMap
        points={mapPoints}
        current={mapCurrent}
        status={mapStatus}
        routeColor={mapRouteColor}
        playback={
          replayState
            ? {
                active: true,
                playbackPoint: playback.currentPoint,
                playbackIndex: playback.index,
                allPoints: playbackPoints,
              }
            : undefined
        }
        peerMarkers={replayState ? replayPeerMarkers : livePeerMarkers}
      />
      <View style={styles.overlay} pointerEvents="box-none">
        <View
          style={[
            styles.headerChrome,
            {
              paddingTop: embedded ? shellTopInset : insets.top,
              paddingLeft: insets.left + 12,
              paddingRight: insets.right + 12,
              backgroundColor: colors.safeAreaChromeDark,
            },
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.headerRow}>
            <View style={styles.header} pointerEvents="box-none">
              {onBack && (
                <Pressable style={styles.backBtn} onPress={onBack}>
                  <Text style={styles.backText}>← Modes</Text>
                </Pressable>
              )}
              <View pointerEvents="none">
                {/* <Text style={styles.title}>Run3D</Text> */}
                <Text style={styles.title} numberOfLines={1}>
                  {replayState ? 'Rewind' : 'Track'}
                </Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              {!replayState && (
                <GroupInviteButton
                  groupId={groupId}
                  onPress={() => setGroupModalOpen(true)}
                />
              )}
              <Pressable
                style={styles.historyBtn}
                onPress={() => setHistoryOpen(true)}
              >
                <Text style={styles.historyBtnText}>History</Text>
              </Pressable>
              {!embedded && (
                <Pressable
                  style={styles.signOutBtn}
                  onPress={() => void handleSignOut()}
                  disabled={signingOut}
                >
                  {signingOut ? (
                    <ActivityIndicator size="small" color={colors.tealLight} />
                  ) : (
                    <Text style={styles.signOutText}>Sign out</Text>
                  )}
                </Pressable>
              )}
            </View>
          </View>
        </View>

        <View
          style={{
            paddingLeft: insets.left,
            paddingRight: insets.right,
            paddingBottom: shellBottomInset,
            flex: 1,
          }}
          pointerEvents="box-none"
        >
        {replayState && (
          <>
            <View style={styles.replayBanner}>
              <Text style={styles.replayText}>History playback</Text>
              <Pressable onPress={clearReplay} hitSlop={8}>
                <Text style={styles.replayClose}>Exit</Text>
              </Pressable>
            </View>
            <PersonSelector
              participants={replayState.participants}
              selectedUserId={replayState.selectedUserId}
              onSelect={selectRunner}
            />
            {replayPeerMarkers.length > 0 && (
              <Text style={styles.nearbyHint}>
                {replayPeerMarkers.map((p) => p.displayName).join(', ')} nearby
                (within 1 km at this moment)
              </Text>
            )}
          </>
        )}

        {!replayState && (
          <GroupInviteHint
            groupId={groupId}
            inviteCode={inviteCode}
            suffix={
              nearbyLive.length > 0
                ? `${nearbyLive.map((l) => l.displayName).join(', ')} nearby`
                : undefined
            }
          />
        )}

        {permissionGranted === false && !replayState && (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              Location access is off. Enable it to record your run or ride.
            </Text>
            <Pressable onPress={() => void requestPermission()}>
              <Text style={styles.bannerAction}>Grant permission</Text>
            </Pressable>
          </View>
        )}

        {warning && !replayState && <Text style={styles.warning}>{warning}</Text>}
        {(error || shareError) && (
          <Text style={styles.error} pointerEvents="none">
            {error ?? shareError}
          </Text>
        )}

        {!replayState && (
          <BackgroundBanner
            status={status}
            backgroundGranted={backgroundGranted}
          />
        )}
        <SavedToast
          activity={toastActivity}
          onShare={
            toastActivity
              ? () => openShare(toastActivity)
              : undefined
          }
        />

        {!replayState && (
          <StatsOverlay
            stats={stats}
            status={status}
            startedAt={session?.startedAt}
            pausedAccumMs={session?.pausedAccumMs}
            pauseStartedAt={session?.pauseStartedAt}
          />
        )}

        {replayState && selectedParticipant && (
          <>
            <ShareRunButton
              onPress={() =>
                openShare(
                  selectedParticipant.activity,
                  selectedParticipant.color,
                )
              }
            />
            <ActivityPlaybackControls
              playing={playback.playing}
              progress={playback.progress}
              durationSec={selectedParticipant.activity.durationSec}
              onToggle={playback.toggle}
              onRestart={() => {
                playback.reset();
                if (playbackPoints.length > 1) playback.setPlaying(true);
              }}
            />
          </>
        )}

        {!replayState && !embedded && (
          <ControlBar
            status={status}
            isStarting={isStarting}
            isFinishing={isFinishing}
            onStart={() => void start()}
            onPause={() => void pause()}
            onResume={() => void resume()}
            onStop={() => void stop()}
            onReset={() => void reset()}
            hasRoute={points.length > 0}
          />
        )}
        </View>
      </View>

      <ActivityHistoryModal
        visible={historyOpen}
        onClose={() => setHistoryOpen(false)}
        onSelectActivity={(a) => void handleSelectActivity(a)}
        onShareActivity={(a) => openShare(a)}
      />

      <ShareActivityCapture
        activity={shareActivity}
        routeColor={shareRouteColor}
        onClose={() => setShareActivity(null)}
        onError={(msg) => setShareError(msg)}
      />

      <GroupActivityModal
        visible={groupModalOpen}
        inviteCode={inviteCode}
        onClose={() => setGroupModalOpen(false)}
        onCreateInvite={startInvite}
        onJoin={joinInvite}
        onLeave={leaveGroup}
      />
    </EdgeSwipeBack>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'column',
  },
  headerChrome: {
    width: '100%',
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  header: {
    flex: 1,
    paddingRight: 8,
    minWidth: 0,
  },
  backBtn: {
    marginBottom: 4,
  },
  backText: {
    color: colors.tealLight,
    fontSize: 14,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    alignSelf: 'flex-end',
    flexShrink: 0,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  historyBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: colors.tealDim,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  historyBtnText: {
    color: colors.tealLight,
    fontWeight: '700',
    fontSize: 12,
  },
  signOutBtn: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    justifyContent: 'center',
    minWidth: 56,
  },
  signOutText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  replayBanner: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.warningDim,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.35)',
  },
  replayText: {
    color: '#fde68a',
    fontSize: 13,
    fontWeight: '600',
  },
  replayClose: {
    color: colors.warning,
    fontSize: 13,
    fontWeight: '700',
  },
  nearbyHint: {
    color: colors.tealMuted,
    fontSize: 12,
    marginHorizontal: 16,
    marginTop: 4,
    textAlign: 'center',
  },
  banner: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    backgroundColor: colors.dangerDim,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
  },
  bannerText: {
    color: '#fecdd3',
    fontSize: 13,
  },
  bannerAction: {
    color: colors.orange,
    fontWeight: '700',
    marginTop: 8,
    fontSize: 14,
  },
  warning: {
    color: '#fde68a',
    fontSize: 12,
    marginHorizontal: 16,
    marginTop: 8,
    textAlign: 'center',
  },
  error: {
    color: '#fca5a5',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
  },
});
