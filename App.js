import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { AppProvider } from './src/context/AppContext';
import { Colors, FontSize, Spacing } from './src/theme/colors';

const appFonts = Platform.select({
  ios: {
    regular: { fontFamily: 'System', fontWeight: '400' },
    medium: { fontFamily: 'System', fontWeight: '500' },
    bold: { fontFamily: 'System', fontWeight: '600' },
    heavy: { fontFamily: 'System', fontWeight: '700' },
  },
  default: {
    regular: { fontFamily: 'sans-serif', fontWeight: 'normal' },
    medium: { fontFamily: 'sans-serif-medium', fontWeight: 'normal' },
    bold: { fontFamily: 'sans-serif', fontWeight: '600' },
    heavy: { fontFamily: 'sans-serif', fontWeight: '700' },
  },
});

import DashboardScreen from './src/screens/DashboardScreen';
import InvestmentsScreen from './src/screens/InvestmentsScreen';
import CardsScreen from './src/screens/CardsScreen';
import LoanScreen from './src/screens/LoanScreen';
import InsightsScreen from './src/screens/InsightsScreen';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Dashboard: '◉',
  Investments: '📊',
  Cards: '💳',
  Loan: '🏠',
  Insights: '💡',
};

const TabIcon = ({ name, focused }) => (
  <View style={[styles.tabIconWrap, focused && styles.tabIconActive]}>
    <Text style={[styles.tabIcon, focused && styles.tabIconFocused]}>
      {TAB_ICONS[name]}
    </Text>
  </View>
);

const AppNavigator = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarIcon: ({ focused }) => (
        <TabIcon name={route.name} focused={focused} />
      ),
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarStyle: styles.tabBar,
      tabBarLabelStyle: styles.tabLabel,
      tabBarItemStyle: styles.tabItem,
    })}
  >
    <Tab.Screen name="Dashboard" component={DashboardScreen} />
    <Tab.Screen name="Investments" component={InvestmentsScreen} />
    <Tab.Screen name="Cards" component={CardsScreen} />
    <Tab.Screen name="Loan" component={LoanScreen} />
    <Tab.Screen name="Insights" component={InsightsScreen} />
  </Tab.Navigator>
);

export default function App() {
  return (
    <AppProvider>
      <NavigationContainer
        theme={{
          dark: true,
          colors: {
            primary: Colors.primary,
            background: Colors.bg,
            card: Colors.bgCard,
            text: Colors.textPrimary,
            border: Colors.border,
            notification: Colors.accent,
          },
          fonts: appFonts,
        }}
      >
        <StatusBar style="light" />
        <AppNavigator />
      </NavigationContainer>
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.bgCard,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    height: 70,
    paddingBottom: 8,
    paddingTop: 8,
  },
  tabLabel: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    marginTop: 2,
  },
  tabItem: {
    paddingTop: 4,
  },
  tabIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconActive: {
    backgroundColor: Colors.primaryGlow,
  },
  tabIcon: {
    fontSize: 18,
  },
  tabIconFocused: {
    fontSize: 20,
  },
});
