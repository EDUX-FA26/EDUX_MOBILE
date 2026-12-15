import { useState } from 'react';
import { Switch, View, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { Button, InputField } from '../../components/ui/Primitives';
import { ItemCard, MutationError, WorkspaceScreen, useCopy } from '../../components/ui/WorkspaceScreen';
import { PublicRegistrationApi } from '../../services/api/platform.service';
import { SchoolContextService } from '../../services/api/auth.service';
import { useAuthStore } from '../../store/authStore';
import { useSchoolStore } from '../../store/schoolStore';
import { useAppTheme } from '../../theme/ThemeProvider';

function readToken(value: string) {
  const trimmed = value.trim();
  const candidate = trimmed.match(/(?:[?#&])token=([a-f0-9]{64})(?:[&#]|$)/i)?.[1] ?? trimmed;
  return /^[a-f0-9]{64}$/i.test(candidate) ? candidate : '';
}

function useInviteToken() {
  const params = useLocalSearchParams<{ token?: string }>();
  const [value, setValue] = useState(typeof params.token === 'string' ? params.token : '');
  return { value, setValue, token: readToken(value) };
}

export function VerifyCampus() {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const { value, setValue, token } = useInviteToken();
  const [correct, setCorrect] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const preview = useMutation({ mutationFn: PublicRegistrationApi.previewCampusVerification });
  const confirmation = useMutation({
    mutationFn: (version: string) => PublicRegistrationApi.confirmCampusVerification(token, version),
  });
  const data = confirmation.data?.data ?? preview.data?.data;
  const busy = preview.isPending || confirmation.isPending;

  return <WorkspaceScreen title={copy('Xác nhận triển khai cơ sở', 'Confirm campus deployment')}>
    <InputField label={copy('Liên kết xác nhận từ email', 'Verification link from email')} value={value}
      autoCapitalize="none" autoCorrect={false} secureTextEntry editable={!busy} onChangeText={next => {
        setValue(next); setCorrect(false); setAccepted(false); preview.reset(); confirmation.reset();
      }} />
    <Button label={copy('Xem thông tin cơ sở', 'Review campus details')} disabled={!token || busy}
      loading={preview.isPending} onPress={() => { confirmation.reset(); preview.mutate(token); }} />
    <MutationError error={preview.error || confirmation.error} />
    {data ? <>
      <ItemCard title={data.campus.name} detail={[data.campus.code, data.campus.address, data.campus.representativeEmail,
        copy('Số sinh viên dự kiến', 'Projected students') + ' · ' + (data.campus.projectedStudentCount ?? '—')].filter(Boolean).join('\n')} />
      <ItemCard title={copy('Thỏa thuận triển khai', 'Deployment agreement') + ' · ' + data.agreement.version}
        detail={(copy('vi', 'en') === 'vi' ? data.agreement.vi : data.agreement.en).join('\n\n')} />
      {data.status === 'confirmed' ? <ItemCard title={copy('Đã xác nhận triển khai', 'Deployment confirmed')}
        detail={copy('Kiểm tra hộp thư của địa chỉ trên để nhận hướng dẫn tiếp nhận quyền School Admin. Nếu chưa có email, liên hệ người phụ trách cơ sở.', 'Check the inbox for instructions to accept School Admin access. Contact the campus coordinator if the email has not arrived.')} />
        : <>
          <View style={{ gap: 12 }}>
            {[[copy('Thông tin cơ sở chính xác', 'Campus details are correct'), correct, setCorrect],
              [copy('Đồng ý thỏa thuận triển khai', 'I accept the deployment agreement'), accepted, setAccepted]].map(([label, checked, update]) =>
              <View key={String(label)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={{ color: colors.text, flex: 1 }}>{String(label)}</Text>
                <Switch accessibilityLabel={String(label)} disabled={busy} value={Boolean(checked)} onValueChange={update as (value: boolean) => void} />
              </View>)}
          </View>
          <Button label={copy('Xác nhận triển khai', 'Confirm deployment')} loading={confirmation.isPending}
            disabled={!correct || !accepted || busy}
            onPress={() => confirmation.mutate(data.agreement.version)} />
        </>}
    </> : null}
  </WorkspaceScreen>;
}

export function CampusInvitation() {
  const copy = useCopy();
  const { value, setValue, token } = useInviteToken();
  const user = useAuthStore(state => state.user);
  const resolveWorkspace = useSchoolStore(state => state.resolveWorkspace);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const preview = useMutation({ mutationFn: PublicRegistrationApi.getCampusInvitation });
  const acceptance = useMutation({
    mutationFn: () => user ? SchoolContextService.acceptInvitation(token)
      : PublicRegistrationApi.acceptNewCampusInvitation(token, name.trim(), password),
    onSuccess: async () => {
      setValue(''); setPassword('');
      if (user) await resolveWorkspace({ userId: user.id, globalRole: user.platform_role ?? user.role, isAuthenticated: true });
    },
  });
  const data = preview.data?.data;
  let content = null;
  if (data && !acceptance.isSuccess) {
    if (!user && data.accountExists) {
      content = <Button label={copy('Đăng nhập bằng email nhận lời mời', 'Sign in with the invited address')}
        onPress={() => router.push('/(auth)/login' as never)} />;
    } else if (user?.is_first_login || user?.must_change_password) {
      content = <Button label={copy('Đổi mật khẩu để tiếp tục', 'Change password to continue')}
        onPress={() => router.push('/(auth)/first-login-change-password' as never)} />;
    } else {
      content = <>
        {!user ? <>
          <InputField label={copy('Họ và tên', 'Full name')} value={name} onChangeText={setName} maxLength={150} />
          <InputField label={copy('Mật khẩu mới', 'New password')} value={password} onChangeText={setPassword} secureTextEntry />
        </> : <ItemCard title={copy('Tài khoản đang đăng nhập', 'Current account')} detail={user.email} />}
        <Button label={copy('Tiếp nhận School Admin', 'Accept School Admin access')} loading={acceptance.isPending}
          disabled={!token || (!user && (!name.trim() || password.length < 8))} onPress={() => acceptance.mutate()} />
      </>;
    }
  }
  return <WorkspaceScreen title={copy('Tiếp nhận cơ sở', 'Accept campus invitation')}>
    {!acceptance.isSuccess ? <>
      <InputField label={copy('Liên kết lời mời từ email', 'Invitation link from email')} value={value}
        autoCapitalize="none" autoCorrect={false} secureTextEntry editable={!preview.isPending && !acceptance.isPending} onChangeText={next => {
          setValue(next); preview.reset(); acceptance.reset();
        }} />
      <Button label={copy('Kiểm tra lời mời', 'Check invitation')} disabled={!token || acceptance.isPending}
        loading={preview.isPending} onPress={() => preview.mutate(token)} />
      {data ? <ItemCard title={data.schoolName || data.schoolCode} detail={data.accountExists && !user
        ? copy('Sau khi đăng nhập, mở lại lời mời này để tiếp nhận cơ sở.', 'After signing in, reopen this invitation to accept access.') : undefined}>{content}</ItemCard> : null}
      <MutationError error={preview.error || acceptance.error} />
    </> : <ItemCard title={copy('Đã tiếp nhận quyền School Admin', 'School Admin access accepted')}>
      <Button label={user ? copy('Chọn cơ sở', 'Select campus') : copy('Đăng nhập', 'Sign in')}
        onPress={() => router.replace((user ? '/(auth)/select-school' : '/(auth)/login') as never)} />
    </ItemCard>}
  </WorkspaceScreen>;
}
