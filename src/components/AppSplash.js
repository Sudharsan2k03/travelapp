import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text } from 'react-native';
import { colors, spacing } from '../theme';

const MIN_SPLASH_MS = 2000;
const FADE_DURATION_MS = 300;

export function AppSplash({ startTime, ready, onFinish }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!ready || finishedRef.current) return;

    const complete = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setHidden(true);
      onFinishRef.current?.();
    };

    const elapsed = Date.now() - startTime;
    const remaining = Math.max(0, MIN_SPLASH_MS - elapsed);

    const fadeTimer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: FADE_DURATION_MS,
        useNativeDriver: true,
      }).start(() => complete());
    }, remaining);

    // Safety fallback in case an Android animation callback is dropped
    const fallbackTimer = setTimeout(complete, remaining + FADE_DURATION_MS + 400);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(fallbackTimer);
    };
  }, [ready, startTime, opacity]);

  if (hidden) return null;

  return (
    <Animated.View style={[styles.container, { opacity }]} pointerEvents="auto">
      <Image
        source={require('../../assets/icon.png')}
        style={styles.icon}
        resizeMode="contain"
      />
      <Text style={styles.title}>Travel Packing Assistant</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    elevation: 9999,
    paddingHorizontal: spacing.xl,
  },
  icon: {
    width: 180,
    height: 180,
    borderRadius: 36,
    marginBottom: spacing.xl,
  },
  title: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
});
