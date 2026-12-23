import { appPage } from '@/lib/seo';
import { UploadPageDoor } from '@/components/account/UploadDoor';

export const metadata = appPage('Upload work · Quark');

/** One page for every kind of upload: worksheet photos, slides and textbook pages. */
export default function UploadPage() {
  return <UploadPageDoor />;
}
