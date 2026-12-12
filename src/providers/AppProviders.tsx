import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../config/queryClient';
import { AppThemeProvider } from '../theme/ThemeProvider';
import { LanguageProvider } from '../locales';
import { useAuthStore } from '../store/authStore';
import { useSchoolStore } from '../store/schoolStore';
import { disconnectSocket, getSocket, initSocket } from '../config/socket';

function RuntimeCoordinator({ children }: { children: React.ReactNode }) {
  const { user, accessToken, bootstrapped, bootstrap } = useAuthStore();
  const { status: schoolStatus, currentTenant, resolveWorkspace } = useSchoolStore();
  const appStateRef = useRef(AppState.currentState);
  const userId = user?.id || '';
  const userRole = user?.platform_role ?? user?.role;
  const isAuthenticated = Boolean(userId && accessToken);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (!bootstrapped) return;
    if (!isAuthenticated) {
      resolveWorkspace({ userId: '', isAuthenticated: false });
      return;
    }
    resolveWorkspace({
      userId,
      globalRole: userRole,
      isAuthenticated: true,
    });
  }, [bootstrapped, isAuthenticated, userId, userRole, resolveWorkspace]);

  // Socket.IO connection synchronized strictly with Auth + School Context
  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      disconnectSocket();
      return;
    }
    if (schoolStatus === 'loading' || schoolStatus === 'idle') {
      disconnectSocket();
      return;
    }

    const schoolId = currentTenant?.schoolId || null;
    const instance = initSocket(accessToken, schoolId);
    if (!instance) return;

    const handleStreakUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ['learning', 'streak'] });
      queryClient.invalidateQueries({ queryKey: ['learning', 'heatmap'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    };

    const handleNotificationEvent = () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'notifications'] });
      queryClient.invalidateQueries({ queryKey: ['platform', 'notifications'] });
    };

    instance.on('learning:streak-updated', handleStreakUpdate);
    instance.on('notification:new', handleNotificationEvent);
    instance.on('notifications:new', handleNotificationEvent);
    instance.on('new_notification', handleNotificationEvent);

    return () => {
      instance.off('learning:streak-updated', handleStreakUpdate);
      instance.off('notification:new', handleNotificationEvent);
      instance.off('notifications:new', handleNotificationEvent);
      instance.off('new_notification', handleNotificationEvent);
    };
  }, [isAuthenticated, userId, accessToken, schoolStatus, currentTenant?.schoolId]);

  // Reconnect socket & refresh stale data when returning to foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;
      if ((prev === 'background' || prev === 'inactive') && nextState === 'active') {
        const sock = getSocket();
        if (sock && !sock.connected) {
          sock.connect();
        }
        queryClient.invalidateQueries();
      }
    });
    return () => sub.remove();
  }, []);

  return <>{children}</>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AppThemeProvider>
        <LanguageProvider>
          <RuntimeCoordinator>{children}</RuntimeCoordinator>
        </LanguageProvider>
      </AppThemeProvider>
    </QueryClientProvider>
  );
}
