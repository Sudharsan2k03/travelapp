import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';

export function Stepper({ label, value, min = 1, max = 365, onChange, suffix = 'days' }) {
  const { colors, typography, spacing, radius } = useTheme();

  const handleDec = () => {
    if (value > min) onChange(value - 1);
  };
  const handleInc = () => {
    if (value < max) onChange(value + 1);
  };

  return (
    <View style={[styles.row, { marginBottom: spacing.md }]}>
      {label ? (
        <Text style={[typography.body, { color: colors.text, flex: 1 }]}>{label}</Text>
      ) : null}
      <View
        style={[
          styles.controls,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            borderRadius: radius.input,
          },
        ]}
      >
        <Pressable
          onPress={handleDec}
          disabled={value <= min}
          style={[styles.btn, { opacity: value <= min ? 0.35 : 1 }]}
          accessibilityLabel="Decrease"
        >
          <Ionicons name="remove" size={18} color={colors.text} />
        </Pressable>
        <Text style={[typography.bodyBold, { color: colors.text, minWidth: 64, textAlign: 'center' }]}>
          {value} {suffix}
        </Text>
        <Pressable
          onPress={handleInc}
          disabled={value >= max}
          style={[styles.btn, { opacity: value >= max ? 0.35 : 1 }]}
          accessibilityLabel="Increase"
        >
          <Ionicons name="add" size={18} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 4,
    height: 44,
  },
  btn: {
    padding: 8,
  },
});
