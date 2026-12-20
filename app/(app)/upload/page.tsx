import { appPage } from '@/lib/seo';
import CaptureModal from '@/components/CaptureModal';

export const metadata = appPage('Upload work · Quark');

/** One page for every kind of upload: worksheet photos, slides and textbook pages. */
export default function UploadPage() {
  return <CaptureModal />;
}
