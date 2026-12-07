import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TripsProvider } from './src/context/TripsContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <TripsProvider>
        <ThemeProvider>
          <RootNavigator />
        </ThemeProvider>
      </TripsProvider>
    </SafeAreaProvider>
  );
}
