import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { formatDate } from '../utils/format';

export function DateField({ label, value, onChange, minimumDate, error, style }) {
  const { colors, typography, spacing, radius } = useTheme();
  const [open, setOpen] = useState(false);

  const dateObj = value instanceof Date ? value : new Date(value || Date.now());

  return (
    <View style={[{ marginBottom: spacing.md }, style]}>
      {label ? (
        <Text style={[typography.captionBold, { color: colors.textMuted, marginBottom: spacing.xs }]}>
          {label}
        </Text>
      ) : null}
      <Pressable
        onPress={() => setOpen(true)}
        style={[
          styles.field,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: error ? colors.danger : colors.border,
            borderRadius: radius.input,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <Ionicons name="calendar-outline" size={18} color={colors.primary} style={{ marginRight: spacing.sm }} />
        <Text style={[typography.body, { color: colors.text }]} numberOfLines={1}>
          {formatDate(dateObj.toISOString())}
        </Text>
      </Pressable>
      {error ? (
        <Text style={[typography.caption, { color: colors.danger, marginTop: spacing.xs }]}>
          {error}
        </Text>
      ) : null}
      {open ? (
        <DateTimePicker
          value={dateObj}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          minimumDate={minimumDate}
          themeVariant="dark"
          onChange={(_, selected) => {
            setOpen(false);
            if (selected) {
              onChange(selected);
            }
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 48,
  },
});
