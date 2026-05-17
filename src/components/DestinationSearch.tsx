import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  MIN_PLACE_SUGGESTIONS,
  searchPlaces,
} from '../services/geocoding';
import type { PlaceResult } from '../types/ride';
import { formatDistance, type LatLng } from '../utils/geo';
import { colors } from '../theme';

type Props = {
  onSelect: (place: PlaceResult) => void;
  selectedName: string | null;
  currentLocation: LatLng | null;
  /** When true, styles for use inside a map overlay card (no outer margins). */
  overlay?: boolean;
};

export function DestinationSearch({
  onSelect,
  selectedName,
  currentLocation,
  overlay = false,
}: Props) {
  const inputRef = useRef<TextInput>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(true);

  const dismissSearch = useCallback(() => {
    Keyboard.dismiss();
    inputRef.current?.blur();
    setSearchOpen(false);
    setResults([]);
    setQuery('');
    setError(null);
  }, []);

  useEffect(() => {
    if (selectedName) {
      dismissSearch();
    } else {
      setSearchOpen(true);
    }
  }, [selectedName, dismissSearch]);

  useEffect(() => {
    const event = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const sub = Keyboard.addListener(event, () => {
      inputRef.current?.blur();
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!searchOpen || query.trim().length < 2) {
      setResults([]);
      return;
    }

    const id = setTimeout(() => {
      setLoading(true);
      setError(null);
      void searchPlaces(query, currentLocation)
        .then(setResults)
        .catch((e) => {
          setError(e instanceof Error ? e.message : 'Search failed');
          setResults([]);
        })
        .finally(() => setLoading(false));
    }, 400);

    return () => clearTimeout(id);
  }, [query, searchOpen, currentLocation?.latitude, currentLocation?.longitude]);

  const pickPlace = (item: PlaceResult) => {
    dismissSearch();
    onSelect(item);
  };

  return (
    <View style={overlay ? styles.wrapOverlay : styles.wrap}>
      <Text style={styles.label}>Destination</Text>

      {selectedName && !searchOpen ? (
        <Pressable
          style={styles.selectedRow}
          onPress={() => setSearchOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Change destination"
        >
          <Text style={styles.selected} numberOfLines={2}>
            {selectedName}
          </Text>
          <Text style={styles.change}>Change</Text>
        </Pressable>
      ) : (
        <>
          <TextInput
            ref={inputRef}
            style={styles.input}
            placeholder="Search address or place…"
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            blurOnSubmit
            onSubmitEditing={() => Keyboard.dismiss()}
          />
          {currentLocation && searchOpen && (
            <Text style={styles.sortHint}>Sorted nearest to you</Text>
          )}
          {loading && (
            <ActivityIndicator color={colors.orange} style={styles.loader} />
          )}
          {error && <Text style={styles.error}>{error}</Text>}
          {!loading &&
            results.length > 0 &&
            results.length < MIN_PLACE_SUGGESTIONS && (
              <Text style={styles.fewHint}>
                Showing {results.length} match
                {results.length === 1 ? '' : 'es'} — try a broader search for more
                options
              </Text>
            )}
          {searchOpen && (
            <View style={styles.list}>
              {!loading && query.trim().length >= 2 && results.length === 0 ? (
                <Text style={styles.empty}>
                  No places found. Try different keywords.
                </Text>
              ) : null}
              {results.map((item, index) => (
                <Pressable
                  key={item.id}
                  style={styles.row}
                  onPress={() => pickPlace(item)}
                >
                  <Text style={styles.rowIndex}>{index + 1}</Text>
                  <Text style={styles.rowText} numberOfLines={2}>
                    {item.name}
                  </Text>
                  {item.distanceM != null && (
                    <Text style={styles.rowDistance}>
                      {formatDistance(item.distanceM)}
                    </Text>
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    marginHorizontal: 16,
  },
  wrapOverlay: {
    flexGrow: 0,
    marginHorizontal: 0,
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.borderMuted,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 16,
  },
  sortHint: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 6,
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.tealGlow,
    borderRadius: 12,
    padding: 14,
  },
  selected: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  change: {
    color: colors.tealLight,
    fontSize: 14,
    fontWeight: '700',
  },
  loader: {
    marginTop: 12,
  },
  error: {
    color: '#fecdd3',
    fontSize: 13,
    marginTop: 8,
  },
  fewHint: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 8,
    lineHeight: 18,
  },
  empty: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
  },
  list: {
    marginTop: 10,
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowIndex: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    width: 18,
    textAlign: 'center',
  },
  rowText: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  rowDistance: {
    color: colors.orangeLight,
    fontSize: 13,
    fontWeight: '700',
    minWidth: 52,
    textAlign: 'right',
  },
});
