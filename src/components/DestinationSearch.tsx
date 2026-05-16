import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
};

export function DestinationSearch({
  onSelect,
  selectedName,
  currentLocation,
}: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (query.trim().length < 2) {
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
  }, [query, currentLocation?.latitude, currentLocation?.longitude]);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Destination</Text>
      <TextInput
        style={styles.input}
        placeholder="Search address or place…"
        placeholderTextColor={colors.textMuted}
        value={query}
        onChangeText={setQuery}
      />
      {currentLocation && (
        <Text style={styles.sortHint}>Sorted nearest to you</Text>
      )}
      {selectedName && (
        <Text style={styles.selected} numberOfLines={2}>
          Selected: {selectedName}
        </Text>
      )}
      {loading && <ActivityIndicator color={colors.orange} style={styles.loader} />}
      {error && <Text style={styles.error}>{error}</Text>}
      {!loading && results.length > 0 && results.length < MIN_PLACE_SUGGESTIONS && (
        <Text style={styles.fewHint}>
          Showing {results.length} match{results.length === 1 ? '' : 'es'} — try a
          broader search for more options
        </Text>
      )}
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        style={styles.list}
        ListEmptyComponent={
          !loading && query.trim().length >= 2 ? (
            <Text style={styles.empty}>No places found. Try different keywords.</Text>
          ) : null
        }
        renderItem={({ item, index }) => (
          <Pressable style={styles.row} onPress={() => onSelect(item)}>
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
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    marginHorizontal: 16,
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.surface,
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
  selected: {
    color: colors.tealMuted,
    fontSize: 13,
    marginTop: 8,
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
    marginTop: 8,
    maxHeight: 320,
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
