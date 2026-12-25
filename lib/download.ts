// Copies of binder pages, taken out as files. One file downloads as it is; more than one comes as a zip.
import { api, API_URL } from '@/lib/api';
import type { BinderPage } from '@/lib/binders';
import type { ApiSavedWork, Stage2GradingAndAffectOutput } from '@/types/birdBrains';

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const clean = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Page';

/** The files behind some pages. `missing` counts pages whose photo is no longer stored. */
export async function pageFiles(token: string, pages: BinderPage[], saved: ApiSavedWork[], graded: Stage2GradingAndAffectOutput[]): Promise<{ files: File[]; missing: number }> {
  const files: File[] = [];
  let missing = 0;
  for (const page of pages) {
    const work = saved.find((w) => w.savedId === page.id);
    if (work) {
      for (let i = 0; i < work.files.length; i++) {
        files.push(new File([await api.savedFile(token, work.savedId, i)], work.files[i].name, { type: work.files[i].mimeType }));
      }
      continue;
    }
    const g = graded.find((x) => x.gradingId === page.id);
    const urls = g ? (await api.getSubmission(token, g.submissionId)).fileUrls : [];
    let got = 0;
    for (const path of urls) {
      const res = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 410) continue;
      if (!res.ok) throw new Error('A page could not be downloaded. Check your connection and try again.');
      const blob = await res.blob();
      got += 1;
      files.push(new File([blob], `${clean(page.title)}${urls.length > 1 ? ` ${got}` : ''}.${EXT[blob.type] ?? 'jpg'}`, { type: blob.type }));
    }
    if (!got) missing += 1;
  }
  return { files, missing };
}

/** Hand files to the browser's downloads. */
export async function download(files: File[], name: string) {
  const one = files.length === 1;
  const url = URL.createObjectURL(one ? files[0] : await zip(files));
  const a = Object.assign(document.createElement('a'), { href: url, download: one ? files[0].name : `${clean(name)}.zip` });
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(data: Uint8Array) {
  let c = 0xffffffff;
  for (const b of data) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A plain zip with nothing compressed: photos, PDFs and Office files already are. */
export async function zip(files: File[]): Promise<Blob> {
  const parts: BlobPart[] = [];
  const index: Uint8Array<ArrayBuffer>[] = [];
  const used = new Set<string>();
  let at = 0;
  for (const file of files) {
    const [, stem, ext] = /^(.*?)(\.[^.]*)?$/.exec(clean(file.name))!;
    let name = stem + (ext ?? '');
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${stem} (${n})${ext ?? ''}`;
    used.add(name.toLowerCase());
    const title = new TextEncoder().encode(name);
    const data = new Uint8Array(await file.arrayBuffer());
    // Shared by the entry and the index: version, UTF-8 names, stored, 1 Jan 1980, checksum, sizes, name length.
    const shared = new DataView(new ArrayBuffer(26));
    [20, 0x800, 0, 0, 0x21].forEach((v, i) => shared.setUint16(i * 2, v, true));
    shared.setUint32(10, crc32(data), true);
    shared.setUint32(14, data.length, true);
    shared.setUint32(18, data.length, true);
    shared.setUint16(22, title.length, true);
    const entry = new Uint8Array(30 + title.length);
    entry.set([0x50, 0x4b, 3, 4]);
    entry.set(new Uint8Array(shared.buffer), 4);
    entry.set(title, 30);
    const row = new Uint8Array(46 + title.length);
    row.set([0x50, 0x4b, 1, 2, 20, 0]);
    row.set(new Uint8Array(shared.buffer), 6);
    new DataView(row.buffer).setUint32(42, at, true);
    row.set(title, 46);
    parts.push(entry, data);
    index.push(row);
    at += entry.length + data.length;
  }
  const size = index.reduce((n, r) => n + r.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, at, true);
  return new Blob([...parts, ...index, end.buffer], { type: 'application/zip' });
}
