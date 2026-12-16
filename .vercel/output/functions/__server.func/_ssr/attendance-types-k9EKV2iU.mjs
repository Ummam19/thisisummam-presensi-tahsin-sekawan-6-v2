// node_modules/.nitro/vite/services/ssr/assets/attendance-types-k9EKV2iU.js
var ATTENDANCE_ERRORS = {
	invalid_link: "Tautan Google Docs tidak valid. Periksa konfigurasi dokumen.",
	not_public: "Dokumen tidak dapat dibaca. Atur akses menjadi “Siapa saja yang memiliki tautan → Viewer”, lalu coba lagi.",
	unreachable: "Google Docs tidak dapat diakses. Periksa koneksi internet, lalu coba lagi.",
	no_table: "Tabel presensi tidak ditemukan pada halaman pertama dokumen.",
	bad_structure: "Struktur tabel pada halaman pertama tidak dikenali, jadi rekap kehadiran tidak dihitung.",
	too_large: "Tabel pada halaman pertama terlalu besar untuk dibaca dengan aman, jadi rekap tidak dihitung."
};
function attendanceError(code, error = ATTENDANCE_ERRORS[code]) {
	return {
		ok: false,
		code,
		error
	};
}
export { attendanceError as t };
