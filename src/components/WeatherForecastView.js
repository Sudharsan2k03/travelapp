import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { Card } from './Card';
import { ForecastRow, getWeatherIconProps, mapWeatherIcon } from './ForecastRow';
import { formatTemp, formatWindSpeed } from '../utils/format';

export { mapWeatherIcon, getWeatherIconProps };

export function WeatherForecastView({ data, units = 'metric' }) {
  const { colors, typography, spacing, radius } = useTheme();

  if (!data?.current) return null;

  const { current, daily = [], isCached, fetchedAt, error } = data;
  const lastUpdatedText = fetchedAt
    ? new Date(fetchedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : '';
  const currentIcon = getWeatherIconProps(current.icon, current.description || current.condition);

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
              marginBottom: spacing.sm,
            },
          ]}
        >
          <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
          <Text style={[typography.caption, { color: colors.warning, marginLeft: spacing.sm, flex: 1 }]}>
            {error ? `${error} ` : ''}Last updated at {lastUpdatedText}
          </Text>
        </View>
      ) : null}

      <Card style={{ padding: spacing.lg, marginBottom: spacing.md }}>
        <View style={styles.currentRow}>
          <View style={[styles.iconBox, { backgroundColor: colors.primarySoft, borderRadius: radius.card }]}>
            <Ionicons name={currentIcon.name} size={32} color={currentIcon.color} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Text style={[styles.tempLarge, { color: colors.text }]}>
              {formatTemp(current.temp, units)}
            </Text>
            <Text
              style={[typography.body, { color: colors.textMuted, textTransform: 'capitalize' }]}
              numberOfLines={1}
            >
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
            <Text style={[typography.bodyBold, { color: colors.text }]}>
              {current.humidity ?? '--'}%
            </Text>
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
        <Card style={{ padding: spacing.lg }}>
          <Text style={[styles.forecastTitle, { color: colors.text }]}>
            5-Day Forecast
          </Text>
          {daily.map((day, idx) => (
            <ForecastRow
              key={day.date}
              day={day}
              units={units}
              showBorder={idx < daily.length - 1}
            />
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
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tempLarge: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 32,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 10,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  forecastTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },
});
