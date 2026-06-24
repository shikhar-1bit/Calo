import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator, BottomTabBar } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Home, PlusCircle, Activity, Settings } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';

import HomeScreen from '../screens/HomeScreen';
import LogScreen from '../screens/LogScreen';
import ProgressScreen from '../screens/ProgressScreen';
import SettingsScreen from '../screens/SettingsScreen';
import LibraryScreen from '../screens/LibraryScreen';
import AuthScreen from '../screens/AuthScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import ScannerScreen from '../screens/ScannerScreen';
import CustomFoodScreen from '../screens/CustomFoodScreen';
import TemplatesScreen from '../screens/TemplatesScreen';
import CreateTemplateScreen from '../screens/CreateTemplateScreen';
import RecentFoodsScreen from '../screens/RecentFoodsScreen';
import AIScannerScreen from '../screens/AIScannerScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const IconHome = ({ color }) => (
  <Home color={color} size={24} strokeWidth={2} />
);
const IconLog = ({ color }) => (
  <PlusCircle color={color} size={24} strokeWidth={2} />
);
const IconProgress = ({ color }) => (
  <Activity color={color} size={24} strokeWidth={2} />
);
const IconSettings = ({ color }) => (
  <Settings color={color} size={24} strokeWidth={2} />
);

function TabNavigator() {
  const { theme } = useTheme();
  const c = theme.colors;

  return (
    <Tab.Navigator
      tabBar={(props) => (
        <View style={{ backgroundColor: theme.dark ? '#000000' : '#FFFFFF', borderTopColor: c.border, borderTopWidth: 1 }}>
          <BottomTabBar {...props} style={{ backgroundColor: 'transparent', elevation: 0, shadowOpacity: 0, borderTopWidth: 0 }} />
        </View>
      )}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.tabActive,
        tabBarInactiveTintColor: c.tabInactive,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{ tabBarLabel: 'Home', tabBarIcon: ({ color }) => <IconHome color={color} /> }}
      />
      <Tab.Screen
        name="LogTab"
        component={LogScreen}
        options={{ tabBarLabel: 'Log', tabBarIcon: ({ color }) => <IconLog color={color} /> }}
      />
      <Tab.Screen
        name="ProgressTab"
        component={ProgressScreen}
        options={{ tabBarLabel: 'Progress', tabBarIcon: ({ color }) => <IconProgress color={color} /> }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{ tabBarLabel: 'Settings', tabBarIcon: ({ color }) => <IconSettings color={color} /> }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, needsOnboarding, loading } = useAuth();
  const { theme } = useTheme();

  if (loading) return null;

  const linking = {
    prefixes: ['calo://'],
    config: {
      screens: {
        Main: {
          screens: {
            HomeTab: 'home/:action?',
            LogTab: 'log',
            ProgressTab: 'progress',
            SettingsTab: 'settings',
          }
        },
        Scanner: 'scanner',
        AIScanner: 'aiscanner',
      }
    }
  };

  return (
    <NavigationContainer 
      linking={linking}
      theme={{
      ...(theme.dark ? DarkTheme : DefaultTheme),
      colors: {
        ...(theme.dark ? DarkTheme.colors : DefaultTheme.colors),
        background: theme.colors.bg,
        card: theme.colors.card,
        text: theme.colors.textPrimary,
        border: theme.colors.border,
        primary: theme.colors.accent,
      }
    }}>
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.bg } }}>
        {!user ? (
          <Stack.Screen name="Auth" component={AuthScreen} />
        ) : needsOnboarding ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          <>
            <Stack.Screen name="Main" component={TabNavigator} />
            <Stack.Screen name="Library" component={LibraryScreen} options={{ animation: 'fade' }} />
            <Stack.Screen name="Scanner" component={ScannerScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="AIScanner" component={AIScannerScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="CustomFood" component={CustomFoodScreen} options={{ animation: 'fade' }} />
            <Stack.Screen name="Templates" component={TemplatesScreen} options={{ animation: 'fade' }} />
            <Stack.Screen name="CreateTemplate" component={CreateTemplateScreen} options={{ animation: 'fade' }} />
            <Stack.Screen name="RecentFoods" component={RecentFoodsScreen} options={{ animation: 'fade' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  iconPlaceholder: { width: 24, height: 24, borderWidth: 2 },
});
