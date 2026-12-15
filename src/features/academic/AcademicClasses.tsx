import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, CalendarDays, ChevronRight, Search } from 'lucide-react-native';
import { Badge, Button, Card, InputField } from '../../components/ui/Primitives';
import { EmptyView } from '../../components/ui/StateViews';
import { PageNavigator, WorkspaceScreen, useCopy } from '../../components/ui/WorkspaceScreen';
import { ClassApi } from '../../services/api/studentAcademic.service';
import { getPageCount } from '../../services/api/contracts';
import { useSchoolStore } from '../../store/schoolStore';
import { useAppTheme } from '../../theme/ThemeProvider';
import { RADIUS, SPACING } from '../../theme/tokens';

const pageSize = 20;

export function AcademicClassesScreen({ role }: { role: 'student' | 'lecturer' }) {
  const tenant = useSchoolStore(state => state.currentTenant);
  return <AcademicClassList key={tenant?.schoolId} role={role} schoolId={tenant?.schoolId} schoolName={tenant?.schoolName} />;
}

function AcademicClassList({ role, schoolId, schoolName }: { role: 'student' | 'lecturer'; schoolId?: string; schoolName?: string }) {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const classes = useQuery({
    queryKey: ['academic-classes', role, schoolId, page, search],
    queryFn: () => ClassApi.list({ page, limit: pageSize, search: search || undefined }),
    enabled: Boolean(schoolId),
  });
  const total = classes.data?.pagination.total;
  const pages = getPageCount(classes.data?.pagination);
  const rows = classes.data?.data ?? [];
  const submit = () => {
    setPage(1);
    setSearch(input.trim());
  };
  const clear = () => {
    setInput('');
    setSearch('');
    setPage(1);
  };

  return <WorkspaceScreen title={role === 'student' ? copy('Lớp học của tôi', 'My classes') : copy('Lớp đang giảng dạy', 'Teaching classes')}
    subtitle={schoolName} back={false} query={classes}
    toolbar={<Card>
      <InputField label={copy('Tìm lớp học', 'Find a class')} placeholder={copy('Mã lớp hoặc tên môn học', 'Class code or subject')}
        value={input} onChangeText={setInput} onSubmitEditing={submit} returnKeyType="search" autoCapitalize="none" maxLength={100} />
      <View style={styles.controls}>
        <Button label={copy('Tìm kiếm', 'Search')} variant="secondary" icon={<Search size={17} color={colors.primaryDark} />}
          onPress={submit} disabled={input.trim() === search} />
        {input || search ? <Button label={copy('Xóa tìm kiếm', 'Clear search')} variant="ghost" onPress={clear} /> : null}
      </View>
    </Card>}>
    {total != null ? <Text accessibilityLiveRegion="polite" style={{ color: colors.textSecondary }}>
      {copy(`${total} lớp học`, `${total} classes`)}{search ? ` · “${search}”` : ''}
    </Text> : null}
    {rows.length === 0 ? <EmptyView
      title={search ? copy('Không tìm thấy lớp phù hợp', 'No matching classes') : copy('Chưa có lớp học', 'No classes yet')}
      subtitle={search ? copy('Thử một mã lớp hoặc tên môn khác.', 'Try a different class code or subject.') : undefined}
      actionLabel={search ? copy('Xóa tìm kiếm', 'Clear search') : undefined} onAction={search ? clear : undefined} />
      : rows.map(item => <Pressable key={item.id} accessibilityRole="button"
        accessibilityLabel={copy('Mở lớp ', 'Open class ') + item.class_code}
        style={({ pressed }) => pressed ? styles.pressed : undefined}
        onPress={() => router.push({
          pathname: role === 'student' ? '/(student)/classes/[classId]' : '/(lecturer)/classes/[classId]',
          params: { classId: item.id },
        } as never)}>
        <Card>
          <View style={styles.row}>
            <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}><BookOpen size={22} color={colors.primary} /></View>
            <View style={styles.description}>
              <Text style={[styles.name, { color: colors.text }]}>{item.class_code}</Text>
              {item.subject_name ? <Text style={[styles.meta, { color: colors.textSecondary }]}>{item.subject_name}</Text> : null}
              <View style={styles.details}>
                {item.semester_name ? <Badge label={item.semester_name} tone="info" /> : null}
                {role === 'student' && item.lecturer_name ? <Text style={[styles.meta, { color: colors.textSecondary }]}>{item.lecturer_name}</Text> : null}
              </View>
              {item.schedule_text ? <View style={styles.details}>
                <CalendarDays size={15} color={colors.textMuted} />
                <Text style={[styles.meta, { color: colors.textMuted }]}>{item.schedule_text}</Text>
              </View> : null}
            </View>
            <ChevronRight size={19} color={colors.textMuted} />
          </View>
        </Card>
      </Pressable>)}
    <PageNavigator page={page} count={pages} onChange={setPage} />
  </WorkspaceScreen>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  icon: { width: 44, height: 44, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  description: { flex: 1, minWidth: 0, gap: 5 },
  name: { fontSize: 17, fontWeight: '800' },
  meta: { fontSize: 13, lineHeight: 19, flexShrink: 1 },
  details: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: SPACING.xs },
  controls: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: SPACING.sm },
  pressed: { opacity: 0.75 },
});
