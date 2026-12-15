import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileUp } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { AdminApi } from '../../../services/api/admin.service';
import { pickDocumentAsset } from '../../../utils/fileHelper';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function SchoolAdminClassesScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [importing, setImporting] = useState(false);

  const query = useQuery({
    queryKey: ['admin', 'classes', currentTenant?.schoolId],
    queryFn: () => AdminApi.getClasses(),
  });

  if (query.isLoading) return <LoadingView />;

  const list: Array<Record<string, unknown>> =
    query.data?.data?.classes || query.data?.data || [];

  const handleImportClasses = async () => {
    try {
      const asset = await pickDocumentAsset();
      if (!asset) return;
      setImporting(true);
      await AdminApi.importClassesExcel(asset);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'classes'] });
      Alert.alert('EDUTRACK', 'Import lớp học thành công!');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setImporting(false);
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.schoolAdmin.classes} showBack />

      <Button
        label="Import Classes Excel"
        icon={<FileUp size={16} color="#FFFFFF" />}
        loading={importing}
        onPress={handleImportClasses}
      />

      {list.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {list.map((c) => (
            <Card key={String(c.id)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                    {String(c.class_code || c.name || 'Class')}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {String(c.subject_name || '')} • {String(c.lecturer_name || 'TBA')}
                  </Text>
                </View>
                <Badge label={`${String(c.student_count ?? 0)}/${String(c.max_students ?? 30)}`} tone="info" />
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
