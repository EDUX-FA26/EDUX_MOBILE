import React, { useEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, InputField } from '../../components/ui/Primitives';
import { ItemCard, MutationError, WorkspaceScreen, useCopy } from '../../components/ui/WorkspaceScreen';
import { StudentVersions, type ChangedFile } from '../../services/api/studentVersions';
import { pickDocumentAsset } from '../../utils/fileHelper';
import { useSchoolStore } from '../../store/schoolStore';
import { useAuthStore } from '../../store/authStore';
import { useAppTheme } from '../../theme/ThemeProvider';

export default function Versions() {
  const { assignmentId } = useLocalSearchParams<{ assignmentId: string }>();
  const school = useSchoolStore(s => s.currentTenant?.schoolId);
  const user = useAuthStore(s => s.user?.id);
  const client = useQueryClient();
  const copy = useCopy();
  const { colors } = useAppTheme();
  const [note, setNote] = useState('');
  const [base, setBase] = useState('');
  const [target, setTarget] = useState('');
  const [file, setFile] = useState<ChangedFile>();
  const key = ['student-versions', school, user, assignmentId];
  const versions = useQuery({
    queryKey: key, queryFn: () => StudentVersions.list(assignmentId),
    enabled: Boolean(assignmentId && school),
    refetchInterval: q => q.state.data?.some(v => v.status === 'PROCESSING') ? 5000 : false,
  });
  const rows = versions.data ?? [];
  const activeId = rows.find(v => v.is_active)?.id;
  useEffect(() => {
    if (!activeId) return;
    for (const queryKey of [['submission', 'mine', school, assignmentId], ['student', 'submissions', school], ['dashboard', 'student', school]]) {
      void client.invalidateQueries({ queryKey });
    }
  }, [client, activeId, school, assignmentId]);
  const ready = rows.filter(v => v.status === 'COMPLETED');
  const comparing = base !== target && [base,target].every(id => ready.some(v => v.id === id));
  const diff = useQuery({
    queryKey: [...key, base, target], enabled: comparing,
    queryFn: () => StudentVersions.compare(base, target),
  });
  const content = useQuery({
    queryKey: [...key, base, target, file?.file_path], enabled: comparing && !!file,
    queryFn: () => StudentVersions.file(base, target, file!),
  });
  const action = useMutation({
    mutationFn: async (id: string | null) => {
      if (id) {
        await StudentVersions.activate(id);
        return copy('Đã chọn phiên bản', 'Version selected');
      }
      const asset = await pickDocumentAsset({ type: ['application/zip','application/x-zip-compressed'] });
      if (!asset) return;
      await StudentVersions.upload(assignmentId, asset, note);
      setNote('');
      return copy('Đã nhận ZIP, đang xử lý', 'ZIP received for processing');
    },
    onSuccess: async message => {
      if (!message) return;
      Alert.alert('EDUX', message);
      await Promise.all([key, ['submission','mine',school,assignmentId], ['student','submissions',school]]
        .map(queryKey => client.invalidateQueries({ queryKey })));
    },
  });
  return <WorkspaceScreen title={copy('Phiên bản bài nộp','Submission versions')} query={versions}>
    <InputField value={note} onChangeText={setNote} placeholder={copy('Ghi chú phiên bản','Release notes')} />
    <Button label={copy('Nộp phiên bản ZIP','Submit ZIP version')} loading={action.isPending}
      disabled={!versions.isSuccess || rows.some(v => v.status === 'PROCESSING')} onPress={() => Alert.alert(
        copy('Nộp phiên bản mới?', 'Submit a new version?'),
        copy('Sau khi xử lý thành công, ZIP sẽ thay thế phiên bản đang dùng và được tính là bài nộp chính thức.', 'After processing, this ZIP will become the active submission.'),
        [{ text: copy('Hủy','Cancel'), style: 'cancel' }, { text: copy('Chọn ZIP và nộp','Select ZIP and submit'), onPress: () => action.mutate(null) }],
      )} />
    <MutationError error={action.error || diff.error || content.error} />
    {versions.isSuccess && !rows.length ? <ItemCard title={copy('Chưa có phiên bản','No versions yet')} /> : null}
    {rows.map(v => <ItemCard key={v.id} title={[v.version_number || 'v' + v.version_no, v.status, v.is_active && copy('Đang dùng','Active')].filter(Boolean).join(' · ')} detail={v.release_note}>
      {v.status === 'COMPLETED' && !v.is_active ? <Button variant="secondary" disabled={action.isPending}
        label={copy('Dùng phiên bản này','Use this version')} onPress={() => Alert.alert(copy('Nộp lại bằng phiên bản này?', 'Resubmit this version?'), v.version_number, [
          { text: copy('Hủy','Cancel'), style: 'cancel' }, { text: copy('Xác nhận','Confirm'), onPress: () => action.mutate(v.id) },
        ])} /> : null}
      {ready.length > 1 && v.status === 'COMPLETED' ? <>
        <Button label={copy('Bản gốc','Base')} variant={base === v.id ? 'primary' : 'secondary'}
          onPress={() => { setBase(v.id); setFile(undefined); if (target === v.id) setTarget(''); }} />
        <Button label={copy('Bản so sánh','Compare')} disabled={base === v.id} variant={target === v.id ? 'primary' : 'secondary'}
          onPress={() => { setTarget(v.id); setFile(undefined); }} />
      </> : null}
    </ItemCard>)}
    {comparing && diff.isSuccess && !diff.data.length ? <ItemCard title={copy('Không có thay đổi','No changes')} /> : null}
    {comparing && diff.data?.map(f => <Button key={f.file_path} label={f.file_path} multilineLabel variant="secondary" onPress={() => setFile(f)} />)}
    {comparing && file ? <ItemCard title={file.file_path}>
      {content.data?.map((h,i) => <Text selectable key={i} style={{fontFamily:'monospace',color:h.removed ? colors.error : h.added ? colors.success : colors.text}}>
        {h.added ? '+ ' : h.removed ? '- ' : '  '}{h.value}
      </Text>)}
    </ItemCard> : null}
  </WorkspaceScreen>;
}
