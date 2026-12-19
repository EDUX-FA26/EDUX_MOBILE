import React, { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { Eye, EyeOff, ArrowRight, ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Button, Card, InputField } from '../../components/ui/Primitives';
import { useAuthStore } from '../../store/authStore';
import { StudentTheme, useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { env, isGoogleAuthConfigured } from '../../config/env';
import { StudyBanner } from '../../components/ui/StudyBanner';

WebBrowser.maybeCompleteAuthSession();

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Vui lòng nhập Email hoặc Username'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  return <StudentTheme><LoginForm /></StudentTheme>;
}

function LoginForm() {
  const { colors } = useAppTheme();
  const { t, language } = useLanguage();
  const vi = language === 'vi';
  const [schoolOpen, setSchoolOpen] = useState(false);
  const Toggle = schoolOpen ? ChevronUp : ChevronDown;
  const { login, googleLogin, isLoading, error, clearError } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);

  const discovery = AuthSession.useAutoDiscovery('https://accounts.google.com');
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'eduxmobile' });
  const googleClientId = Platform.select({ android: env.GOOGLE_ANDROID_CLIENT_ID, ios: env.GOOGLE_IOS_CLIENT_ID }) || env.GOOGLE_CLIENT_ID;

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: googleClientId || 'unconfigured',
      scopes: ['openid', 'profile', 'email'],
      redirectUri,
      responseType: AuthSession.ResponseType.IdToken,
      extraParams: env.GOOGLE_ALLOWED_DOMAIN ? { hd: env.GOOGLE_ALLOWED_DOMAIN } : undefined,
    },
    discovery
  );

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.params?.id_token;
      if (idToken) {
        googleLogin(idToken).then((res) => {
          if (res.ok) {
            router.replace('/' as never);
          }
        });
      }
    }
  }, [response, googleLogin]);

  const {
    control,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    if (isLoading) return;
    clearError();
    const res = await login(values.identifier, values.password);
    if (res.ok) {
      router.replace('/' as never);
    }
  };

  const handleGooglePress = async () => {
    if (!isGoogleAuthConfigured() || !request) {
      Alert.alert('Google Login', t.auth.googleNotConfigured);
      return;
    }
    clearError();
    try {
      const result = await promptAsync();
      if (result.type === 'error') Alert.alert('Google', vi ? 'Đăng nhập Google thất bại.' : 'Google sign-in failed.');
    } catch {
      Alert.alert('Google', vi ? 'Không mở được đăng nhập Google.' : 'Could not open Google sign-in.');
    }
  };

  return (
    <ScreenContainer edges={['top','left','right','bottom']} contentStyle={{ maxWidth: 520, alignSelf: 'center', width: '100%', paddingBottom: 28, gap: 16 }}>
      <AppHeader title={t.common.appName} showSettingsActions />
      <StudyBanner eyebrow={vi ? 'Cổng học tập' : 'Learning portal'}
        title={vi ? 'Chào mừng bạn!' : 'Welcome back!'}
        detail={vi ? 'Đăng nhập bằng tài khoản của trường.' : 'Sign in with your school account.'} />
      <Animated.View entering={FadeInUp.duration(220)}>
        <Card>
        {error ? (
          <View style={[styles.errBanner, { backgroundColor: colors.errorSoft, borderColor: colors.error }]}>
            <Text style={{ color: colors.error, fontSize: 13, fontWeight: '600' }}>{error}</Text>
          </View>
        ) : null}

        <Controller
          control={control}
          name="identifier"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <InputField
              inputRef={ref}
              editable={!isLoading}
              label={t.auth.identifierLabel}
              placeholder={t.auth.identifierPlaceholder}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              returnKeyType="next"
              onSubmitEditing={() => setFocus('password')}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.identifier ? (vi ? 'Nhập email hoặc tên đăng nhập.' : 'Enter your email or username.') : undefined}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <InputField
              inputRef={ref}
              editable={!isLoading}
              label={t.auth.passwordLabel}
              placeholder={t.auth.passwordPlaceholder}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={() => { if (!isLoading) void handleSubmit(onSubmit)(); }}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.password ? (vi ? 'Nhập mật khẩu.' : 'Enter your password.') : undefined}
              rightElement={
                <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? (vi ? 'Ẩn mật khẩu' : 'Hide password') : (vi ? 'Hiện mật khẩu' : 'Show password')} onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                  {showPassword ? (
                    <EyeOff size={18} color={colors.textMuted} />
                  ) : (
                    <Eye size={18} color={colors.textMuted} />
                  )}
                </Pressable>
              }
            />
          )}
        />

        <Pressable
          onPress={() => router.push('/(auth)/forgot-password' as never)}
          style={{ alignSelf: 'flex-end' }}
        >
          <Text style={{ color: colors.primaryDark, fontSize: 14, fontWeight: '700' }}>
            {t.auth.forgotPassword}
          </Text>
        </Pressable>

        <Button icon={<ArrowRight color="#fff" size={18} />} label={t.auth.loginButton} onPress={handleSubmit(onSubmit)} loading={isLoading} />

        {googleClientId ? <Button
          label={t.auth.googleLoginButton}
          variant="outline"
          onPress={handleGooglePress}
          disabled={isLoading || !request}
          icon={<ShieldCheck size={18} color={colors.primary} />}
        /> : null}
      </Card>
      </Animated.View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: schoolOpen }} onPress={() => setSchoolOpen(v => !v)}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 44, gap: 8 }}>
        <Text style={{ color: colors.textSecondary, fontWeight: '600', flexShrink: 1 }}>{vi ? 'Dành cho quản trị viên trường' : 'For school administrators'}</Text>
        <Toggle size={16} color={colors.textMuted} />
      </Pressable>
      {schoolOpen ? <Card>
        <Button
          label={t.auth.registerSchoolLink}
          variant="secondary"
          onPress={() => router.push('/(public)/register-school' as never)}
        />
        <Button
          label={t.auth.haveActivationToken}
          variant="ghost"
          onPress={() => router.push('/(public)/school-admin-activation' as never)}
        />
      </Card> : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  errBanner: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
});
