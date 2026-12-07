import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
}) {
  const { colors, typography, radius, spacing } = useTheme();

  const variantStyle =
    variant === 'danger'
      ? { backgroundColor: colors.danger, borderColor: colors.danger }
      : variant === 'secondary'
      ? { backgroundColor: colors.surfaceAlt, borderColor: colors.border }
      : { backgroundColor: colors.primary, borderColor: colors.primary };

  const textColor = variant === 'secondary' ? colors.text : colors.primaryText;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.base,
        variantStyle,
        {
          borderRadius: radius.input,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.lg,
          opacity: disabled || loading ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <Text style={[typography.bodyBold, { color: textColor }, textStyle]} numberOfLines={1}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function PrimaryButton(props) {
  return <Button {...props} variant="primary" />;
}

export function SecondaryButton(props) {
  return <Button {...props} variant="secondary" />;
}

export function DangerButton(props) {
  return <Button {...props} variant="danger" />;
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
});
