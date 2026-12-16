export type MarkTone =
  | "header"
  | "identity"
  | "empty"
  | "hadir"
  | "izin"
  | "sakit"
  | "alpa"
  | "unknown";

export type ViewCell = {
  text: string;
  colspan: number;
  rowspan: number;
  sticky: "no" | "name" | null;
  tone: MarkTone;
};

export type ViewRow = {
  kind: "header" | "data" | "blank";
  cells: ViewCell[];
};

export type ParticipantRecap = {
  name: string;
  nameless: boolean;
  no: string;
  hadir: number;
  izin: number;
  sakit: number;
  alpa: number;
};

export type AttendanceCode =
  | "invalid_link"
  | "not_public"
  | "unreachable"
  | "no_table"
  | "bad_structure"
  | "too_large";

export type AttendanceErr = {
  ok: false;
  code: AttendanceCode;
  error: string;
};

export type ParsedAttendance =
  | {
      ok: true;
      preamble: string[];
      rows: ViewRow[];
      participants: ParticipantRecap[];
      warnings: string[];
      unknownCount: number;
    }
  | AttendanceErr;

export type AttendanceResponse =
  | {
      ok: true;
      fetchedAt: string;
      fetchedLabel: string;
      preamble: string[];
      rows: ViewRow[];
      participants: ParticipantRecap[];
      warnings: string[];
      unknownCount: number;
    }
  | AttendanceErr;

export const ATTENDANCE_ERRORS: Record<AttendanceCode, string> = {
  invalid_link: "Tautan Google Docs tidak valid. Periksa konfigurasi dokumen.",
  not_public:
    "Dokumen tidak dapat dibaca. Atur akses menjadi “Siapa saja yang memiliki tautan → Viewer”, lalu coba lagi.",
  unreachable: "Google Docs tidak dapat diakses. Periksa koneksi internet, lalu coba lagi.",
  no_table: "Tabel presensi tidak ditemukan pada halaman pertama dokumen.",
  bad_structure:
    "Struktur tabel pada halaman pertama tidak dikenali, jadi rekap kehadiran tidak dihitung.",
  too_large:
    "Tabel pada halaman pertama terlalu besar untuk dibaca dengan aman, jadi rekap tidak dihitung.",
};

export function attendanceError(code: AttendanceCode, error = ATTENDANCE_ERRORS[code]): AttendanceErr {
  return { ok: false, code, error };
}
