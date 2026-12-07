import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export function SectionHeader({ title, right, style }) {
  const { colors, typography, spacing } = useTheme();
  return (
    <View style={[styles.row, { marginVertical: spacing.sm }, style]}>
      <Text style={[typography.h3, { color: colors.text }]} numberOfLines={1}>
        {title}
      </Text>
      {right ? <View>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
