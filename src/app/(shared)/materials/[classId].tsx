import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileUp, Trash2 } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Button, Card } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { MaterialApi } from '../../../services/api/studentAcademic.service';
import { downloadAndShareFile, pickDocumentAsset } from '../../../utils/fileHelper';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function ClassMaterialsScreen() {
  const { classId } = useLocalSearchParams<{ classId: string }>();
  const queryClient = useQueryClient();
  const { currentTenant, getEffectiveRole } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const role = getEffectiveRole();
  const canUpload = role === 'lecturer' || role === 'school_admin';
  const [busy, setBusy] = useState(false);

  const query = useQuery({
    queryKey: ['class', 'materials', currentTenant?.schoolId, classId],
    queryFn: () => MaterialApi.getClassMaterials(classId),
    enabled: Boolean(classId),
  });

  if (query.isLoading) return <LoadingView />;

  const materials: Array<Record<string, unknown>> = Array.isArray(query.data?.data)
    ? (query.data.data as unknown as Array<Record<string, unknown>>)
    : [];

  const handleUpload = async () => {
    try {
      const asset = await pickDocumentAsset();
      if (!asset) return;
      setBusy(true);
      await MaterialApi.uploadClassMaterial(classId, { file: asset, title: asset.name });
      await queryClient.invalidateQueries({ queryKey: ['class', 'materials'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async (m: Record<string, unknown>) => {
    try {
      setBusy(true);
      const res = await MaterialApi.getMaterialDownloadUrl(String(m.id));
      const url = res?.data?.url || res?.url || String(m.url || '');
      if (!url) throw new Error('Không tìm thấy file URL.');
      await downloadAndShareFile({ url, fileName: String(m.file_name || m.title || 'material') });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await MaterialApi.deleteClassMaterial(id);
      await queryClient.invalidateQueries({ queryKey: ['class', 'materials'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title="Class Materials" showBack />

      {canUpload ? (
        <Button
          label={t.common.upload}
          icon={<FileUp size={16} color="#FFFFFF" />}
          loading={busy}
          onPress={handleUpload}
        />
      ) : null}

      {materials.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {materials.map((m) => (
            <Card key={String(m.id)}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                {String(m.title || m.file_name || 'Material')}
              </Text>
              <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
                <Button
                  label={t.common.download}
                  variant="secondary"
                  style={{ flex: 1 }}
                  icon={<Download size={16} color={colors.primaryDark} />}
                  onPress={() => handleDownload(m)}
                />
                {canUpload ? (
                  <Button
                    label={t.common.delete}
                    variant="danger"
                    icon={<Trash2 size={16} color="#FFFFFF" />}
                    onPress={() => handleDelete(String(m.id))}
                  />
                ) : null}
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
