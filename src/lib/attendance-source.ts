/**
 * Satu-satunya sumber data presensi.
 * Ganti URL bila dokumen pindah. Akses dokumen harus
 * "Siapa saja yang memiliki tautan → Viewer".
 * Yang diproses hanya tabel pertama (halaman pertama).
 */
export const GOOGLE_DOC_URL =
  "https://docs.google.com/document/d/1TGxF21bauV8JJ97UyBUj-ZP4CgQ179Vo/edit?usp=sharing&ouid=100080793838470903286&rtpof=true&sd=true";

export const REFRESH_MS = 60_000;

export function googleDocId(url: string): string | null {
  const match = url.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  return match?.[1] ?? null;
}

export function googleDocExportUrls(id: string): string[] {
  return [
    `https://docs.google.com/document/d/${id}/export?format=html`,
    `https://docs.google.com/document/export?format=html&id=${encodeURIComponent(id)}`,
  ];
}
