import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

export function ProgressBar({ progress = 0, color, height = 8, style }) {
  const { colors, radius } = useTheme();
  const clamped = Math.max(0, Math.min(1, Number(progress) || 0));

  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: colors.surfaceAlt,
          borderRadius: radius.pill,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${clamped * 100}%`,
            backgroundColor: color || colors.primary,
            borderRadius: radius.pill,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
