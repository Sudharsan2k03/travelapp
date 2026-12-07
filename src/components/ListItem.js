import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';

export function ListItem({
  title,
  subtitle,
  leftIcon,
  rightText,
  rightElement,
  onPress,
  onLongPress,
  style,
}) {
  const { colors, typography, spacing, radius } = useTheme();
  const Wrapper = onPress || onLongPress ? Pressable : View;

  return (
    <Wrapper
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed } = {}) => [
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.input,
          padding: spacing.md,
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {leftIcon ? (
        <View style={[styles.iconWrap, { backgroundColor: colors.surfaceAlt, borderRadius: radius.input, marginRight: spacing.md }]}>
          <Ionicons name={leftIcon} size={20} color={colors.primary} />
        </View>
      ) : null}
      <View style={styles.content}>
        <Text style={[typography.bodyBold, { color: colors.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightText ? (
        <Text style={[typography.captionBold, { color: colors.textMuted, marginLeft: spacing.sm }]}>
          {rightText}
        </Text>
      ) : null}
      {rightElement}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  iconWrap: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
});
