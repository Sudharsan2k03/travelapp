import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../theme';
import { TabNavigator } from './TabNavigator';
import { TripFormScreen } from '../screens/TripFormScreen';
import { TripDetailScreen } from '../screens/TripDetailScreen';
import { DestinationWeatherScreen } from '../screens/DestinationWeatherScreen';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const { colors } = useTheme();

  const navTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen
          name="MainTabs"
          component={TabNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="TripForm"
          component={TripFormScreen}
          options={({ route }) => ({
            title: route.params?.tripId ? 'Edit Trip' : 'New Trip',
          })}
        />
        <Stack.Screen
          name="TripDetail"
          component={TripDetailScreen}
          options={{ title: 'Trip Details' }}
        />
        <Stack.Screen
          name="DestinationWeather"
          component={DestinationWeatherScreen}
          options={({ route }) => ({
            title: route.params?.destination?.name || 'Destination Weather',
          })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
