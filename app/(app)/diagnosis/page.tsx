import { appPage } from '@/lib/seo';
import DiagnosisMode from '@/components/diagnosis/DiagnosisMode';

export const metadata = appPage('Diagnosis mode · Quark');

export default function DiagnosisPage() {
  return <DiagnosisMode />;
}
