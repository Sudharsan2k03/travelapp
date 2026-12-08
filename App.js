import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { TripsProvider, useTrips } from './src/context/TripsContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { AppSplash } from './src/components/AppSplash';
import { colors } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function AppContent({ startTime }) {
  const { loading } = useTrips();
  const hidNative = useRef(false);
  const [splashDone, setSplashDone] = useState(false);

  const hideNativeSplash = useCallback(() => {
    if (!hidNative.current) {
      hidNative.current = true;
      SplashScreen.hideAsync().catch(() => {});
    }
  }, []);

  const handleSplashFinish = useCallback(() => {
    setSplashDone(true);
  }, []);

  useEffect(() => {
    if (!loading) {
      hideNativeSplash();
    }
  }, [loading, hideNativeSplash]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }} onLayout={hideNativeSplash}>
      {splashDone ? <RootNavigator /> : null}
      {!splashDone ? (
        <AppSplash
          startTime={startTime}
          ready={!loading}
          onFinish={handleSplashFinish}
        />
      ) : null}
    </View>
  );
}

export default function App() {
  const startTime = useRef(Date.now()).current;

  return (
    <SafeAreaProvider>
      <TripsProvider>
        <AppContent startTime={startTime} />
      </TripsProvider>
    </SafeAreaProvider>
  );
}
