// node_modules/.nitro/vite/services/ssr/assets/attendance-source-D8SsTm13.js
/**
* Satu-satunya sumber data presensi.
* Ganti URL bila dokumen pindah. Akses dokumen harus
* "Siapa saja yang memiliki tautan → Viewer".
* Yang diproses hanya tabel pertama (halaman pertama).
*/
var GOOGLE_DOC_URL = "https://docs.google.com/document/d/1TGxF21bauV8JJ97UyBUj-ZP4CgQ179Vo/edit?usp=sharing&ouid=100080793838470903286&rtpof=true&sd=true";
var REFRESH_MS = 6e4;
function googleDocId(url) {
	return url.match(/\/document\/d\/([a-zA-Z0-9_-]+)/)?.[1] ?? null;
}
function googleDocExportUrls(id) {
	return [`https://docs.google.com/document/d/${id}/export?format=html`, `https://docs.google.com/document/export?format=html&id=${encodeURIComponent(id)}`];
}
export { googleDocId as i, REFRESH_MS as n, googleDocExportUrls as r, GOOGLE_DOC_URL as t };
