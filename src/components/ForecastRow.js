import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors as themeColors, useTheme } from '../theme';
import { formatTemp, formatWindSpeed } from '../utils/format';

/**
 * Maps OpenWeatherMap icon codes and descriptions to distinct Ionicons and colors.
 * @param {string} owmIcon
 * @param {string} description
 * @returns {{ name: string, color: string }}
 */
export function getWeatherIconProps(owmIcon = '01d', description = '') {
  const desc = (description || '').toLowerCase();

  if (owmIcon.startsWith('01') || desc.includes('clear')) {
    return {
      name: owmIcon.endsWith('n') ? 'moon-outline' : 'sunny-outline',
      color: themeColors.warning,
    };
  }
  if (owmIcon.startsWith('02') || desc.includes('few clouds')) {
    return { name: 'partly-sunny-outline', color: themeColors.warning };
  }
  if (owmIcon.startsWith('03') || desc.includes('scattered clouds')) {
    return { name: 'partly-sunny-outline', color: themeColors.primary };
  }
  if (desc.includes('broken clouds')) {
    return { name: 'cloud-outline', color: themeColors.primary };
  }
  if (owmIcon.startsWith('04') || desc.includes('overcast')) {
    return { name: 'cloudy', color: themeColors.textMuted };
  }
  if (owmIcon.startsWith('09') || owmIcon.startsWith('10') || desc.includes('rain') || desc.includes('drizzle')) {
    return { name: 'rainy-outline', color: themeColors.primary };
  }
  if (owmIcon.startsWith('11') || desc.includes('thunder')) {
    return { name: 'thunderstorm-outline', color: themeColors.warning };
  }
  if (owmIcon.startsWith('13') || desc.includes('snow')) {
    return { name: 'snow-outline', color: themeColors.text };
  }
  if (owmIcon.startsWith('50') || desc.includes('mist') || desc.includes('fog') || desc.includes('haze')) {
    return { name: 'filter-outline', color: themeColors.textMuted };
  }
  return { name: 'cloud-outline', color: themeColors.primary };
}

export function mapWeatherIcon(owmIcon = '01d', description = '') {
  return getWeatherIconProps(owmIcon, description).name;
}

function formatDayParts(dateStr) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) {
    return { dayLabel: dateStr, weekday: '' };
  }
  return {
    dayLabel: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    weekday: date.toLocaleDateString('en-IN', { weekday: 'short' }),
  };
}

export function ForecastRow({ day, units = 'metric', showBorder = true }) {
  const { colors } = useTheme();
  const { dayLabel, weekday } = formatDayParts(day.date);

  const rawDesc = day.description || day.condition || 'Clear';
  const desc = rawDesc.charAt(0).toUpperCase() + rawDesc.slice(1);
  const iconProps = getWeatherIconProps(day.icon, rawDesc);

  const detailParts = [desc];
  if (typeof day.humidity === 'number') {
    detailParts.push(`Humidity ${day.humidity}%`);
  }
  if (typeof day.windSpeed === 'number') {
    detailParts.push(`Wind ${formatWindSpeed(day.windSpeed, units)}`);
  }
  if (typeof day.rainProb === 'number' && day.rainProb > 0) {
    detailParts.push(`Rain ${day.rainProb}%`);
  }

  return (
    <View
      style={[
        styles.container,
        {
          borderBottomColor: colors.border,
          borderBottomWidth: showBorder ? 1 : 0,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.dateCol}>
          <Text style={[styles.dateText, { color: colors.text }]} numberOfLines={1}>
            {dayLabel}{' '}
            {weekday ? (
              <Text style={[styles.weekdayText, { color: colors.textMuted }]}>· {weekday}</Text>
            ) : null}
          </Text>
        </View>

        <View style={styles.iconCol}>
          <Ionicons name={iconProps.name} size={22} color={iconProps.color} />
        </View>

        <View style={styles.tempCol}>
          <Text style={[styles.tempText, { color: colors.text }]}>
            {formatTemp(day.maxTemp, units)} / {formatTemp(day.minTemp, units)}
          </Text>
        </View>
      </View>

      <Text style={[styles.detailText, { color: colors.textMuted }]} numberOfLines={1}>
        {detailParts.join(' · ')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateCol: {
    flex: 1.3,
  },
  dateText: {
    fontSize: 15,
    fontWeight: '600',
  },
  weekdayText: {
    fontSize: 13,
    fontWeight: '400',
  },
  iconCol: {
    flex: 0.5,
    alignItems: 'center',
  },
  tempCol: {
    flex: 1.1,
    alignItems: 'flex-end',
  },
  tempText: {
    fontSize: 15,
    fontWeight: '600',
  },
  detailText: {
    fontSize: 13,
    marginTop: 4,
  },
});
