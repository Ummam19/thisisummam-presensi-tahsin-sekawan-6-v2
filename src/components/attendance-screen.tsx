import { useEffect, useState } from "react";
import { Moon, RefreshCw, Sun } from "lucide-react";
import { GOOGLE_DOC_URL } from "@/lib/attendance-source";
import type { AttendanceResponse, ParticipantRecap } from "@/lib/attendance-types";

type Props = {
  data: AttendanceResponse | null;
  refreshing: boolean;
  updateError: string | null;
  onRefresh: () => void;
};

function useTheme() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  useEffect(() => {
    let stored: "dark" | "light" = "dark";
    try {
      stored = localStorage.getItem("presensi-theme") === "light" ? "light" : "dark";
    } catch {
      stored = "dark";
    }
    setTheme(stored);
    document.documentElement.classList.toggle("light", stored === "light");
  }, []);

  const choose = (next: "dark" | "light") => {
    setTheme(next);
    document.documentElement.classList.toggle("light", next === "light");
    try {
      localStorage.setItem("presensi-theme", next);
    } catch {
      /* keep the visual choice even if storage is blocked */
    }
  };

  return { theme, choose };
}

function SiteHeader({
  updated,
  refreshing,
  onRefresh,
  refreshDisabled,
}: {
  updated: string;
  refreshing: boolean;
  onRefresh: () => void;
  refreshDisabled: boolean;
}) {
  const { theme, choose } = useTheme();
  return (
    <header className="topbar">
      <div className="brand">
        <h1 className="brand-name">Presensi Tahsin Sekawan 6</h1>
        <p className="brand-sub">Kehadiran kelompok, dibaca langsung dari Google Docs</p>
      </div>
      <div className="controls">
        <p className="updated" aria-live="polite">
          {updated}
        </p>
        <button
          type="button"
          className="refresh-btn"
          onClick={onRefresh}
          disabled={refreshDisabled || refreshing}
        >
          <RefreshCw className={refreshing ? "spin" : undefined} size={18} aria-hidden="true" />
          {refreshing ? "Memuat" : "Muat ulang"}
        </button>
        <div className="theme-switch" role="group" aria-label="Mode tampilan">
          <button
            type="button"
            className="theme-btn"
            data-mode="dark"
            aria-pressed={theme === "dark"}
            aria-label="Mode gelap"
            onClick={() => choose("dark")}
          >
            <Moon size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="theme-btn"
            data-mode="light"
            aria-pressed={theme === "light"}
            aria-label="Mode terang"
            onClick={() => choose("light")}
          >
            <Sun size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}

function RecapCard({ person }: { person: ParticipantRecap }) {
  const stats = [
    { key: "hadir", label: "Hadir", value: person.hadir, hot: "is-hadir" },
    { key: "izin", label: "Izin", value: person.izin, hot: "" },
    { key: "sakit", label: "Sakit", value: person.sakit, hot: "" },
    { key: "alpa", label: "Alpa", value: person.alpa, hot: "is-alpa" },
  ] as const;
  return (
    <article className="recap">
      {person.no ? <p className="recap-kicker">No. {person.no.replace(/\.$/, "")}</p> : <p className="recap-kicker">Peserta</p>}
      <h3 className="recap-name">
        <span className="recap-label">Nama</span>
        {person.nameless ? "Tanpa nama" : person.name}
      </h3>
      <dl className="recap-stats">
        {stats.map((stat) => (
          <div key={stat.key} className={stat.value > 0 ? stat.hot : "is-zero"}>
            <dt>{stat.label}</dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

export function AttendanceScreen({ data, refreshing, updateError, onRefresh }: Props) {
  const loading = data === null;
  const failed = data !== null && !data.ok;
  const ready = data?.ok === true;
  const updated = loading
    ? "Membaca dokumen…"
    : ready
      ? `Diperbarui ${data.fetchedLabel}`
      : "Belum berhasil dimuat";

  return (
    <main className="app">
      <SiteHeader
        updated={updated}
        refreshing={refreshing || loading}
        onRefresh={onRefresh}
        refreshDisabled={loading}
      />

      {updateError && ready ? (
        <p className="callout" role="alert">
          {updateError}
        </p>
      ) : null}

      {loading ? (
        <section className="panel status-panel" aria-busy="true">
          <h2 className="status-title">Membaca tabel presensi…</h2>
          <p className="status-copy">Data diambil dari Google Docs. Tidak ada angka sementara.</p>
        </section>
      ) : null}

      {failed ? (
        <section className="panel status-panel" role="alert">
          <h2 className="status-title">Data belum bisa ditampilkan</h2>
          <p className="status-copy">{data.error}</p>
          <button type="button" className="refresh-btn" onClick={onRefresh} disabled={refreshing}>
            <RefreshCw className={refreshing ? "spin" : undefined} size={18} aria-hidden="true" />
            Coba lagi
          </button>
        </section>
      ) : null}

      {ready ? (
        <>
          <section className="panel table-panel" aria-busy={refreshing}>
            <div className="panel-head">
              <h2 className="section-title">Tabel presensi</h2>
              <p className="section-copy">Halaman pertama dokumen. Simbol ditampilkan apa adanya.</p>
            </div>
            {data.preamble.length > 0 ? (
              <div className="doc-meta">
                {data.preamble.map((line) => (
                  <p key={line} className="doc-chip">
                    {line}
                  </p>
                ))}
              </div>
            ) : null}
            <ul className="legend">
              <li>
                <span className="legend-mark">✓</span> Hadir
              </li>
              <li>
                <span className="legend-mark">I</span> Izin
              </li>
              <li>
                <span className="legend-mark">S</span> Sakit
              </li>
              <li>
                <span className="legend-mark">A</span> Alpa
              </li>
              <li>Sel kosong tidak dihitung</li>
            </ul>
            <p className="scroll-hint">Geser ke samping untuk melihat seluruh tanggal. Nama peserta tetap di kiri.</p>
            <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabel presensi, geser menyamping bila perlu">
              <table className="presensi">
                <caption className="sr-only">Presensi peserta Tahsin Sekawan 6</caption>
                <tbody>
                  {data.rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.cells.map((cell, cellIndex) => {
                        const Tag = row.kind === "header" ? "th" : "td";
                        const sticky =
                          cell.sticky === "no" ? "is-no" : cell.sticky === "name" ? "is-name" : "";
                        const edge = cell.sticky === "name" && !row.cells.some((item) => item.sticky === "no") ? "is-edge" : "";
                        return (
                          <Tag
                            key={cellIndex}
                            className={`cell tone-${cell.tone} ${sticky} ${edge}`.trim()}
                            colSpan={cell.colspan > 1 ? cell.colspan : undefined}
                            rowSpan={cell.rowspan > 1 ? cell.rowspan : undefined}
                            title={cell.tone === "unknown" ? "Simbol tidak dihitung" : undefined}
                          >
                            {cell.text ? (
                              cell.text
                            ) : (
                              <span className="cell-blank" aria-label="Kosong">
                                {"\u00a0"}
                              </span>
                            )}
                          </Tag>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="fineprint">
              <a className="doc-link" href={GOOGLE_DOC_URL} target="_blank" rel="noreferrer noopener">
                Buka dokumen sumber
              </a>
              . Perubahan di Google Docs muncul setelah muat ulang, bukan secara instan.
            </p>
          </section>

          {data.warnings.length > 0 ? (
            <section className="callout" aria-label="Peringatan pembacaan">
              <h2 className="callout-title">Perlu dicek di dokumen</h2>
              <ul>
                {data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="recap-section" aria-label="Rekapitulasi peserta">
            <div className="panel-head">
              <h2 className="section-title">Rekapitulasi</h2>
              <p className="section-copy">
                {data.participants.length > 0
                  ? `${data.participants.length} peserta. Setiap simbol dihitung sekali pada barisnya sendiri.`
                  : "Belum ada baris peserta pada tabel halaman pertama."}
              </p>
            </div>
            {data.participants.length > 0 ? (
              <div className="recap-grid">
                {data.participants.map((person, index) => (
                  <RecapCard key={`${person.no}-${person.name}-${index}`} person={person} />
                ))}
              </div>
            ) : null}
          </section>
        </>
      ) : null}
    </main>
  );
}
