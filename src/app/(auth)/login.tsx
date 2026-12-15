import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { Eye, EyeOff, GraduationCap, ShieldCheck } from 'lucide-react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Button, Card, InputField } from '../../components/ui/Primitives';
import { useAuthStore } from '../../store/authStore';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { env, isGoogleAuthConfigured } from '../../config/env';
import { SPACING } from '../../theme/tokens';

WebBrowser.maybeCompleteAuthSession();

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Vui lòng nhập Email hoặc Username'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const { login, googleLogin, isLoading, error, clearError } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);

  const discovery = AuthSession.useAutoDiscovery('https://accounts.google.com');
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'eduxmobile' });
  const googleClientId = env.GOOGLE_ANDROID_CLIENT_ID || env.GOOGLE_IOS_CLIENT_ID || env.GOOGLE_CLIENT_ID;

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
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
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
    await promptAsync();
  };

  return (
    <ScreenContainer>
      <AppHeader title={t.common.appName} showSettingsActions />

      <Animated.View entering={FadeInDown.duration(400)} style={styles.hero}>
        <View
          style={[
            styles.logoBox,
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.primaryBorder,
              shadowColor: colors.primary,
              shadowOpacity: 0.22,
              shadowRadius: 16,
              elevation: 6,
            },
          ]}
        >
          <GraduationCap size={38} color={colors.primary} />
        </View>
        <Text style={[styles.heroTitle, { color: colors.text }]}>{t.auth.welcomeTitle}</Text>
        <Text style={[styles.heroSub, { color: colors.textMuted }]}>{t.auth.welcomeSubtitle}</Text>
      </Animated.View>

      <Animated.View entering={FadeInUp.duration(420).delay(100)}>
        <Card>
        {error ? (
          <View style={[styles.errBanner, { backgroundColor: colors.errorSoft, borderColor: colors.error }]}>
            <Text style={{ color: colors.error, fontSize: 13, fontWeight: '600' }}>{error}</Text>
          </View>
        ) : null}

        <Controller
          control={control}
          name="identifier"
          render={({ field: { onChange, onBlur, value } }) => (
            <InputField
              label={t.auth.identifierLabel}
              placeholder={t.auth.identifierPlaceholder}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.identifier?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <InputField
              label={t.auth.passwordLabel}
              placeholder={t.auth.passwordPlaceholder}
              secureTextEntry={!showPassword}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.password?.message}
              rightElement={
                <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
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
          <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>
            {t.auth.forgotPassword}
          </Text>
        </Pressable>

        <Button label={t.auth.loginButton} onPress={handleSubmit(onSubmit)} loading={isLoading} />

        <Button
          label={t.auth.googleLoginButton}
          variant="outline"
          onPress={handleGooglePress}
          disabled={isLoading}
          icon={<ShieldCheck size={18} color={colors.primary} />}
        />
      </Card>
      </Animated.View>

      <Card>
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
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
    gap: 8,
  },
  logoBox: {
    width: 68,
    height: 68,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  heroSub: {
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: SPACING.md,
  },
  errBanner: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
});
