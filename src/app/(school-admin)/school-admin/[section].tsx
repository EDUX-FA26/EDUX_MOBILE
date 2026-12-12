import { useLocalSearchParams } from 'expo-router';
import { AdministrationSection } from '../../../features/administration/Administration';

export default function Section() {
  const { section } = useLocalSearchParams<{ section: string }>();
  return <AdministrationSection role="school_admin" section={section} />;
}
