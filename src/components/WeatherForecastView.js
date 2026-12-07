import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { Card } from './Card';
import { formatDate, formatTemp, formatWindSpeed } from '../utils/format';

export function mapWeatherIcon(owmIcon = '01d') {
  if (owmIcon.startsWith('01')) return 'sunny-outline';
  if (owmIcon.startsWith('02')) return 'partly-sunny-outline';
  if (owmIcon.startsWith('03') || owmIcon.startsWith('04')) return 'cloudy-outline';
  if (owmIcon.startsWith('09') || owmIcon.startsWith('10')) return 'rainy-outline';
  if (owmIcon.startsWith('11')) return 'thunderstorm-outline';
  if (owmIcon.startsWith('13')) return 'snow-outline';
  return 'cloud-outline';
}

export function WeatherForecastView({ data, units = 'metric', compact = false }) {
  const { colors, typography, spacing, radius } = useTheme();

  if (!data?.current) return null;

  const { current, daily = [], isCached, fetchedAt, error } = data;
  const lastUpdatedText = fetchedAt
    ? new Date(fetchedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <View>
      {isCached ? (
        <View
          style={[
            styles.banner,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.warning,
              borderRadius: radius.input,
              padding: spacing.sm,
              marginBottom: spacing.md,
            },
          ]}
        >
          <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
          <Text style={[typography.caption, { color: colors.warning, marginLeft: spacing.sm, flex: 1 }]}>
            {error ? `${error} ` : ''}Last updated at {lastUpdatedText}
          </Text>
        </View>
      ) : null}

      <Card style={{ marginBottom: spacing.md }}>
        <View style={styles.currentRow}>
          <View style={[styles.iconBox, { backgroundColor: colors.primarySoft, borderRadius: radius.card }]}>
            <Ionicons name={mapWeatherIcon(current.icon)} size={compact ? 28 : 38} color={colors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Text style={[compact ? typography.sectionHeader : typography.title, { color: colors.text }]}>
              {formatTemp(current.temp, units)}
            </Text>
            <Text style={[typography.body, { color: colors.textMuted, textTransform: 'capitalize' }]} numberOfLines={1}>
              {current.description || current.condition}
            </Text>
          </View>
        </View>

        <View style={[styles.statsRow, { marginTop: spacing.md, borderTopColor: colors.border }]}>
          <View style={styles.statItem}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>Feels like</Text>
            <Text style={[typography.bodyBold, { color: colors.text }]}>
              {formatTemp(current.feelsLike, units)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>Humidity</Text>
            <Text style={[typography.bodyBold, { color: colors.text }]}>{current.humidity ?? '--'}%</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>Wind</Text>
            <Text style={[typography.bodyBold, { color: colors.text }]}>
              {formatWindSpeed(current.windSpeed, units)}
            </Text>
          </View>
        </View>
      </Card>

      {daily.length > 0 ? (
        <Card>
          <Text style={[typography.sectionHeader, { color: colors.text, marginBottom: spacing.sm }]}>
            5-Day Forecast
          </Text>
          {daily.map((day, idx) => (
            <View
              key={day.date}
              style={[
                styles.dayRow,
                {
                  borderBottomColor: colors.border,
                  borderBottomWidth: idx < daily.length - 1 ? 1 : 0,
                  paddingVertical: spacing.sm,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.text, width: 92 }]} numberOfLines={1}>
                {formatDate(day.date).replace(/ \d{4}$/, '')}
              </Text>
              <Ionicons name={mapWeatherIcon(day.icon)} size={20} color={colors.primary} />
              <View style={styles.rainWrap}>
                <Ionicons name="water-outline" size={14} color={colors.primary} />
                <Text style={[typography.caption, { color: colors.textMuted, marginLeft: 3 }]}>
                  {day.rainProb}%
                </Text>
              </View>
              <Text style={[typography.bodyBold, { color: colors.text, textAlign: 'right', minWidth: 84 }]}>
                {formatTemp(day.minTemp, units)} / {formatTemp(day.maxTemp, units)}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  currentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rainWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 48,
  },
});
