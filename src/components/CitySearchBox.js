import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { useDebounce } from '../hooks/useDebounce';
import { searchCities } from '../services/geocoding';
import { Input } from './Input';

export function CitySearchBox({ onSelectCity, placeholder = 'Search city (e.g. Ooty, IN)' }) {
  const { colors, typography, spacing, radius } = useTheme();
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, 400);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const trimmed = debounced.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    searchCities(trimmed, 6).then(({ results: list, error: err }) => {
      if (!active) return;
      setLoading(false);
      setResults(list || []);
      setError(err || '');
    });

    return () => {
      active = false;
    };
  }, [debounced]);

  const handleSelect = (city) => {
    setQuery('');
    setResults([]);
    setError('');
    onSelectCity(city);
  };

  return (
    <View>
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder={placeholder}
        autoCorrect={false}
        returnKeyType="search"
        containerStyle={{ marginBottom: spacing.xs }}
      />
      {loading ? (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[typography.caption, { color: colors.textMuted, marginLeft: spacing.sm }]}>
            Searching cities...
          </Text>
        </View>
      ) : null}
      {!loading && error ? (
        <Text style={[typography.caption, { color: colors.warning, marginBottom: spacing.sm }]}>
          {error}
        </Text>
      ) : null}
      {results.length > 0 ? (
        <View
          style={[
            styles.dropdown,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.input,
              marginBottom: spacing.md,
            },
          ]}
        >
          {results.map((city, idx) => (
            <Pressable
              key={`${city.lat}_${city.lon}_${idx}`}
              onPress={() => handleSelect(city)}
              style={({ pressed }) => [
                styles.resultRow,
                {
                  borderBottomColor: colors.border,
                  borderBottomWidth: idx < results.length - 1 ? 1 : 0,
                  padding: spacing.md,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons name="location-outline" size={18} color={colors.primary} style={{ marginRight: spacing.sm }} />
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyBold, { color: colors.text }]} numberOfLines={1}>
                  {city.name}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
                  {[city.state, city.country].filter(Boolean).join(', ')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  dropdown: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
