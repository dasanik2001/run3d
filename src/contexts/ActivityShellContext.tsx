import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type ShellActionButton = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'dangerOutline';
};

export type ShellActionState = {
  visible: boolean;
  primary?: ShellActionButton;
  secondary?: ShellActionButton;
  link?: { label: string; onPress: () => void };
};

const EMPTY: ShellActionState = { visible: false };

function buttonEqual(
  a?: ShellActionButton,
  b?: ShellActionButton,
): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return (
    a.label === b.label &&
    a.disabled === b.disabled &&
    a.loading === b.loading &&
    (a.variant ?? 'primary') === (b.variant ?? 'primary')
  );
}

function shellActionsEqual(a: ShellActionState, b: ShellActionState): boolean {
  if (a.visible !== b.visible) return false;
  if (!a.visible) return true;
  if (!buttonEqual(a.primary, b.primary)) return false;
  if (!buttonEqual(a.secondary, b.secondary)) return false;
  return (a.link?.label ?? null) === (b.link?.label ?? null);
}

type ContextValue = {
  actions: ShellActionState;
  setActions: (state: ShellActionState) => void;
};

const ActivityShellContext = createContext<ContextValue | null>(null);

export function ActivityShellProvider({ children }: { children: ReactNode }) {
  const [actions, setActionsState] = useState<ShellActionState>(EMPTY);

  const setActions = useCallback((next: ShellActionState) => {
    setActionsState((prev) =>
      shellActionsEqual(prev, next) ? prev : next,
    );
  }, []);

  const value = useMemo(
    () => ({
      actions,
      setActions,
    }),
    [actions, setActions],
  );

  return (
    <ActivityShellContext.Provider value={value}>
      {children}
    </ActivityShellContext.Provider>
  );
}

export function useActivityShell() {
  const ctx = useContext(ActivityShellContext);
  if (!ctx) {
    throw new Error('useActivityShell must be used within ActivityShellProvider');
  }
  return ctx;
}

export function useActivityShellOptional() {
  return useContext(ActivityShellContext);
}

/** Register footer actions when this mode is the active shell tab. */
export function useRegisterShellActions(
  shellActive: boolean,
  state: ShellActionState,
  deps: React.DependencyList,
) {
  const ctx = useActivityShellOptional();
  const setActionsRef = useRef(ctx?.setActions);
  setActionsRef.current = ctx?.setActions;
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (!shellActive) return;
    setActionsRef.current?.(stateRef.current);
    return () => {
      setActionsRef.current?.(EMPTY);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shellActive, ...deps]);
}
