import React from 'react';
import { Tabs } from 'expo-router';
import { BarChart3, CreditCard, Layers, MoreHorizontal, Users } from 'lucide-react-native';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';

export default function SuperadminTabsLayout() {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.superadmin.tabDashboard,
          tabBarIcon: ({ color, size }) => <BarChart3 size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="managers"
        options={{
          title: t.superadmin.tabManagers,
          tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="plans"
        options={{
          title: t.superadmin.tabPlans,
          tabBarIcon: ({ color, size }) => <Layers size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: t.superadmin.tabTransactions,
          tabBarIcon: ({ color, size }) => <CreditCard size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t.superadmin.tabMore,
          tabBarIcon: ({ color, size }) => <MoreHorizontal size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
