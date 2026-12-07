import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

export function Screen({ children, style, edges = ['top'], safe = true }) {
  const { colors } = useTheme();
  const Container = safe ? SafeAreaView : View;
  const props = safe ? { edges } : {};

  return (
    <Container style={[styles.container, { backgroundColor: colors.background }, style]} {...props}>
      {children}
    </Container>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
