import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export function ProgressBar({ progress = 0, color, height = 8, style }) {
  const { colors, radius } = useTheme();
  const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
  const fillColor = color || colors.primary;

  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: colors.surfaceSecondary,
          borderRadius: radius.full,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${Math.round(clamped * 100)}%`,
            backgroundColor: fillColor,
            borderRadius: radius.full,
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
