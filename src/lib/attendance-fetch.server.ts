import { attendanceError, type AttendanceResponse } from "./attendance-types";
import { parseAttendanceHtml } from "./attendance-parse";
import { GOOGLE_DOC_URL, googleDocExportUrls, googleDocId } from "./attendance-source";

function fetchedLabel(iso: string): string {
  const date = new Date(iso);
  const formatted = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
    hourCycle: "h23",
  }).format(date);
  return `${formatted} WIB`;
}

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function looksPrivate(status: number, finalUrl: string, html: string): "not_public" | "invalid_link" | "no_table" | null {
  const sample = html.slice(0, 12_000).toLowerCase();
  const url = finalUrl.toLowerCase();
  if (url.includes("accounts.google.com") || url.includes("servicelogin")) return "not_public";
  if (status === 401 || status === 403) return "not_public";
  if (status === 404) return "invalid_link";
  const hasTable = /<table[\s>]/i.test(html);
  if (!hasTable && (sample.includes("you need access") || sample.includes("request access") || sample.includes("need permission"))) {
    return "not_public";
  }
  if (!hasTable && (sample.includes("does not exist") || sample.includes("file not found"))) return "invalid_link";
  if (!hasTable) return "no_table";
  return null;
}

export async function fetchAttendance(): Promise<AttendanceResponse> {
  const id = googleDocId(GOOGLE_DOC_URL);
  if (!id) return attendanceError("invalid_link");

  let last = attendanceError("unreachable");
  for (const base of googleDocExportUrls(id)) {
    try {
      const url = `${base}&cb=${Date.now()}`;
      const res = await fetch(url, {
        redirect: "follow",
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "User-Agent": BROWSER_UA,
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
      });
      const html = await res.text();
      if (html.length > 2_000_000) return attendanceError("too_large");
      if (!res.ok && res.status >= 500) {
        last = attendanceError("unreachable");
        continue;
      }
      const problem = looksPrivate(res.status, res.url, html);
      if (problem) {
        last = attendanceError(problem);
        if (problem !== "no_table") return last;
        continue;
      }
      const parsed = parseAttendanceHtml(html);
      if (!parsed.ok) return parsed;
      const fetchedAt = new Date().toISOString();
      return { ...parsed, fetchedAt, fetchedLabel: fetchedLabel(fetchedAt) };
    } catch {
      last = attendanceError("unreachable");
    }
  }
  return last;
}
