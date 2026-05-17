import type { ReactNode } from 'react';
import { StyleSheet, useColorScheme, View, type ViewProps } from 'react-native';
import {
  useSafeAreaInsets,
  type Edge,
} from 'react-native-safe-area-context';
import { colors } from '../theme';

type Props = ViewProps & {
  edges?: Edge[];
  /** Renders inside the top chrome band (status bar + this content share the grey strip). */
  topChrome?: ReactNode;
};

function edgeInset(
  edges: Edge[],
  edge: Edge,
  value: number,
): number {
  return edges.includes(edge) ? value : 0;
}

/** Full-screen layout with painted safe-area bands (grey in light mode). */
export function useSafeAreaChromeColor(): string {
  const scheme = useColorScheme();
  return scheme === 'light' ? colors.safeAreaChromeLight : colors.safeAreaChromeDark;
}

export function Screen({
  style,
  edges = ['top', 'right', 'bottom', 'left'],
  topChrome,
  children,
  ...rest
}: Props) {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const chromeBg =
    scheme === 'light' ? colors.safeAreaChromeLight : colors.safeAreaChromeDark;

  const top = edgeInset(edges, 'top', insets.top);
  const bottom = edgeInset(edges, 'bottom', insets.bottom);
  const left = edgeInset(edges, 'left', insets.left);
  const right = edgeInset(edges, 'right', insets.right);

  const showTopChrome = top > 0 || topChrome != null;

  return (
    <View style={[styles.screen, style]} {...rest}>
      {showTopChrome ? (
        <View
          style={[
            styles.topChrome,
            {
              paddingTop: top,
              paddingLeft: left,
              paddingRight: right,
              backgroundColor: chromeBg,
            },
          ]}
        >
          {topChrome}
        </View>
      ) : null}
      <View
        style={[
          styles.content,
          {
            paddingLeft: left,
            paddingRight: right,
          },
        ]}
      >
        {children}
      </View>
      {bottom > 0 ? (
        <View style={[styles.band, { height: bottom, backgroundColor: chromeBg }]} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  band: {
    width: '100%',
  },
  topChrome: {
    width: '100%',
    paddingBottom: 14,
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
});
