import { t as attendanceError } from "./attendance-types-k9EKV2iU.mjs";
import { t as parseHTML } from "../_libs/linkedom.mjs";
import { i as googleDocId, r as googleDocExportUrls, t as GOOGLE_DOC_URL } from "./attendance-source-D8SsTm13.mjs";
// node_modules/.nitro/vite/services/ssr/assets/attendance-fetch.server-3FTwkk7z.js
var HADIR = /* @__PURE__ */ new Set([
	"✓",
	"✔",
	"☑",
	"√",
	"✅"
]);
function cleanCell(raw) {
	return raw.replace(/\u00a0/g, " ").replace(/[\u200b\u200c\u200d\uFEFF]/g, "").replace(/[ \t]*\n[ \t]*/g, " ").replace(/[ \t]{2,}/g, " ").trim();
}
function normLabel(text) {
	return cleanCell(text).toLowerCase();
}
function classifyMark(text, hasImage = false) {
	const folded = cleanCell(text).normalize("NFKC").replace(/\uFE0F/g, "");
	if (!folded) return hasImage ? "unknown" : "empty";
	if (HADIR.has(folded)) return "hadir";
	if (/^i$/i.test(folded)) return "izin";
	if (/^s$/i.test(folded)) return "sakit";
	if (/^a$/i.test(folded)) return "alpa";
	return "unknown";
}
function isDate(text) {
	return /^\d{1,2}\s*[./-]\s*\d{1,2}(\s*[./-]\s*\d{2,4})?$/.test(normLabel(text));
}
function isHeaderLabel(text) {
	const n = normLabel(text);
	if (!n) return true;
	return n === "nama" || n === "name" || n === "peserta" || n === "tanggal" || n === "nomor" || /^no\.?$/.test(n);
}
function isBenignHeaderText(text) {
	const n = normLabel(text);
	if (!n) return true;
	if (isHeaderLabel(text) || isDate(text)) return true;
	return /^(senin|selasa|rabu|kamis|jumat|jum['’]?at|sabtu|minggu)$/.test(n);
}
function isStrongMark(text) {
	const kind = classifyMark(text);
	return kind === "hadir" || kind === "izin" || kind === "alpa";
}
function looksLikeSessionBand(texts) {
	if (texts.length < 2) return false;
	return texts.every((text) => /^[ms]$/i.test(normLabel(text)));
}
function readSpan(el, name) {
	const raw = el.getAttribute(name);
	if (!raw) return 1;
	const n = Number.parseInt(raw, 10);
	if (!Number.isFinite(n) || n < 1) return 1;
	if (n > (name === "colspan" ? 500 : 80)) return "too_large";
	return n;
}
function elementChildren(el) {
	const out = [];
	for (const node of el.childNodes) if (node.nodeType === 1) out.push(node);
	return out;
}
function cellPlainText(td) {
	const parts = [];
	const walk = (node) => {
		if (node.nodeType === 3) {
			parts.push(node.textContent ?? "");
			return;
		}
		if (node.nodeType !== 1) return;
		const el = node;
		const tag = el.tagName.toUpperCase();
		if (tag === "BR") {
			parts.push("\n");
			return;
		}
		if ((tag === "P" || tag === "DIV" || tag === "LI" || /^H[1-6]$/.test(tag)) && parts.length > 0) parts.push("\n");
		for (const child of el.childNodes) walk(child);
	};
	for (const child of td.childNodes) walk(child);
	return cleanCell(parts.join(""));
}
function tableRows(table) {
	const rows = [];
	for (const child of elementChildren(table)) {
		const tag = child.tagName.toUpperCase();
		if (tag === "TR") rows.push(child);
		else if (tag === "THEAD" || tag === "TBODY" || tag === "TFOOT") {
			for (const tr of elementChildren(child)) if (tr.tagName.toUpperCase() === "TR") rows.push(tr);
		}
	}
	return rows;
}
function collectPreamble(document, table) {
	const lines = [];
	const walk = (node) => {
		if (node === table) return false;
		if (node.nodeType !== 1) return true;
		const el = node;
		const tag = el.tagName.toUpperCase();
		if (tag === "TABLE") return false;
		if (tag === "SCRIPT" || tag === "STYLE") return true;
		if (typeof el.contains === "function" && el.contains(table)) {
			for (const child of el.childNodes) if (!walk(child)) return false;
			return true;
		}
		if (tag === "P" || tag === "LI" || /^H[1-6]$/.test(tag)) {
			const text = cleanCell(el.textContent ?? "");
			if (text) lines.push(text);
			return true;
		}
		for (const child of el.childNodes) if (!walk(child)) return false;
		return true;
	};
	const body = document.body;
	const roots = body && typeof body.contains === "function" && body.contains(table) ? [...body.childNodes] : [...document.childNodes];
	for (const child of roots) if (!walk(child)) break;
	return lines.slice(0, 8);
}
function freshText(grid, r, c) {
	const slot = grid[r]?.[c];
	if (!slot || slot.originR !== r || slot.originC !== c) return "";
	return slot.text;
}
function isHeaderContinuation(grid, r, nameCol, noCol) {
	const row = grid[r];
	if (!row) return false;
	if (!isHeaderLabel(freshText(grid, r, nameCol))) return false;
	if (noCol >= 0) {
		const no = freshText(grid, r, noCol);
		if (!isHeaderLabel(no)) {
			if (/^\d+\.?$/.test(no.trim())) return false;
			return false;
		}
	}
	const nonEmpty = [];
	for (let c = 0; c < row.length; c++) {
		const slot = row[c];
		if (!slot || slot.originR !== r || slot.originC !== c) continue;
		if (slot.text) nonEmpty.push(slot.text);
	}
	if (nonEmpty.length === 0) return true;
	if (nonEmpty.some((text) => isStrongMark(text))) return false;
	if (looksLikeSessionBand(nonEmpty)) return true;
	return nonEmpty.every((text) => isBenignHeaderText(text));
}
function columnLabel(grid, col, headerEnd) {
	const parts = [];
	const seen = /* @__PURE__ */ new Set();
	for (let r = 0; r < headerEnd; r++) {
		const slot = grid[r]?.[col];
		if (!slot || slot.originC !== col || slot.originR !== r) continue;
		const text = slot.text.trim();
		if (!text) continue;
		const n = normLabel(text);
		if (n === "tanggal" || n === "nama" || n === "name" || /^no\.?$/.test(n)) continue;
		if (seen.has(n)) continue;
		seen.add(n);
		parts.push(text);
	}
	parts.sort((a, b) => Number(isDate(b)) - Number(isDate(a)));
	return parts.length > 0 ? parts.join(" · ") : `Kolom ${col + 1}`;
}
function personLabel(name, no, nameless) {
	if (!nameless && name) return name;
	return no ? `peserta tanpa nama (No. ${no})` : "peserta tanpa nama";
}
function parseAttendanceHtml(html) {
	let document;
	try {
		document = parseHTML(html).document;
	} catch {
		return attendanceError("bad_structure", "Isi dokumen tidak bisa dibaca sebagai tabel.");
	}
	const table = document.querySelector("table");
	if (!table) return attendanceError("no_table");
	const preamble = collectPreamble(document, table);
	const trs = tableRows(table);
	if (trs.length === 0) return attendanceError("no_table");
	if (trs.length > 300) return attendanceError("too_large");
	const rawRows = [];
	for (const tr of trs) {
		const cells = [];
		for (const el of elementChildren(tr)) {
			const tag = el.tagName.toUpperCase();
			if (tag !== "TD" && tag !== "TH") continue;
			const colspan = readSpan(el, "colspan");
			const rowspan = readSpan(el, "rowspan");
			if (colspan === "too_large" || rowspan === "too_large") return attendanceError("too_large");
			cells.push({
				text: cellPlainText(el),
				hasImage: el.querySelector("img") !== null,
				colspan,
				rowspan
			});
		}
		rawRows.push(cells);
	}
	const occupied = /* @__PURE__ */ new Map();
	for (let r = 0; r < rawRows.length; r++) {
		let c = 0;
		for (const cell of rawRows[r] ?? []) {
			while (occupied.has(`${r},${c}`)) c += 1;
			const slot = {
				text: cell.text,
				hasImage: cell.hasImage,
				originR: r,
				originC: c,
				colspan: cell.colspan,
				rowspan: cell.rowspan
			};
			for (let dr = 0; dr < cell.rowspan; dr++) for (let dc = 0; dc < cell.colspan; dc++) {
				const key = `${r + dr},${c + dc}`;
				if (r + dr > 300 || c + dc > 500) return attendanceError("too_large");
				occupied.set(key, slot);
			}
			c += cell.colspan;
			if (c > 500) return attendanceError("too_large");
		}
	}
	let maxR = rawRows.length - 1;
	let maxC = 0;
	for (const key of occupied.keys()) {
		const [rs, cs] = key.split(",").map((part) => Number(part));
		if (rs > maxR) maxR = rs;
		if (cs > maxC) maxC = cs;
	}
	if (maxC > 500 || maxR > 300) return attendanceError("too_large");
	const grid = [];
	for (let r = 0; r <= maxR; r++) {
		const row = [];
		for (let c = 0; c <= maxC; c++) row.push(occupied.get(`${r},${c}`) ?? null);
		grid.push(row);
	}
	let nameSlot = null;
	let noSlot = null;
	const origins = [];
	const seenOrigin = /* @__PURE__ */ new Set();
	for (let r = 0; r < grid.length; r++) for (let c = 0; c < (grid[r]?.length ?? 0); c++) {
		const slot = grid[r]?.[c];
		if (!slot || slot.originR !== r || slot.originC !== c) continue;
		const id = `${slot.originR},${slot.originC}`;
		if (seenOrigin.has(id)) continue;
		seenOrigin.add(id);
		origins.push(slot);
		const n = normLabel(slot.text);
		if ((n === "nama" || n === "name" || n === "peserta") && (!nameSlot || r < nameSlot.originR || r === nameSlot.originR && c < nameSlot.originC)) nameSlot = slot;
		if ((/^no\.?$/.test(n) || n === "nomor") && (!noSlot || r < noSlot.originR || r === noSlot.originR && c < noSlot.originC)) noSlot = slot;
	}
	if (!nameSlot) return attendanceError("bad_structure");
	const nameCol = nameSlot.originC;
	const noCol = noSlot ? noSlot.originC : -1;
	let headerEnd = nameSlot.originR + nameSlot.rowspan;
	if (noSlot) headerEnd = Math.max(headerEnd, noSlot.originR + noSlot.rowspan);
	let extra = 0;
	while (headerEnd < grid.length && extra < 4 && isHeaderContinuation(grid, headerEnd, nameCol, noCol)) {
		headerEnd += 1;
		extra += 1;
	}
	if (headerEnd <= nameSlot.originR) return attendanceError("bad_structure");
	const skip = /* @__PURE__ */ new Set();
	const cover = (slot) => {
		for (let dc = 0; dc < slot.colspan; dc++) skip.add(slot.originC + dc);
	};
	cover(nameSlot);
	if (noSlot) cover(noSlot);
	for (const slot of origins) {
		if (slot.originR >= headerEnd) continue;
		const n = normLabel(slot.text);
		if (/keterangan|catatan|^notes?$|^comment/.test(n)) cover(slot);
	}
	const toneAt = /* @__PURE__ */ new Map();
	const participants = [];
	const detailWarnings = [];
	let unknownCount = 0;
	let namelessCount = 0;
	const rowKindAt = (r) => {
		if (r < headerEnd) return "header";
		const row = grid[r] ?? [];
		for (let c = 0; c < row.length; c++) {
			const slot = row[c];
			if (slot && slot.originR === r && slot.originC === c && (slot.text || slot.hasImage)) return "data";
		}
		return "blank";
	};
	for (let r = headerEnd; r < grid.length; r++) {
		if (rowKindAt(r) !== "data") continue;
		const name = freshText(grid, r, nameCol);
		const no = noCol >= 0 ? freshText(grid, r, noCol) : "";
		const nameless = !cleanCell(name);
		if (nameless) namelessCount += 1;
		const recap = {
			name,
			nameless,
			no,
			hadir: 0,
			izin: 0,
			sakit: 0,
			alpa: 0
		};
		const who = personLabel(name, no, nameless);
		const row = grid[r] ?? [];
		for (let c = 0; c < row.length; c++) {
			if (skip.has(c)) continue;
			const slot = row[c];
			if (!slot || slot.originR !== r || slot.originC !== c) continue;
			const kind = classifyMark(slot.text, slot.hasImage);
			toneAt.set(`${r},${c}`, kind);
			if (kind === "empty") continue;
			if (kind === "unknown") {
				unknownCount += 1;
				if (detailWarnings.length < 12) {
					const where = columnLabel(grid, c, headerEnd);
					if (slot.hasImage && !slot.text) detailWarnings.push(`Sel bergambar pada ${who} (${where}) tidak dihitung.`);
					else detailWarnings.push(`Simbol “${slot.text}” pada ${who} (${where}) tidak dikenali, jadi tidak dihitung.`);
				}
				continue;
			}
			recap[kind] += 1;
		}
		participants.push(recap);
	}
	const warnings = [];
	if (unknownCount > 0) {
		warnings.push(`Rekap hanya menjumlahkan ✓, I, S, dan A. ${unknownCount} sel berisi simbol lain dan tidak ditambahkan.`);
		warnings.push(...detailWarnings);
		if (unknownCount > detailWarnings.length) warnings.push(`Dan ${unknownCount - detailWarnings.length} simbol lain tidak dikenali.`);
	}
	if (namelessCount > 0) warnings.push(namelessCount === 1 ? "Ada peserta tanpa nama. Baris itu tetap direkap sendiri dan tidak digabung dengan peserta lain." : `Ada ${namelessCount} peserta tanpa nama. Setiap baris tetap direkap sendiri.`);
	return {
		ok: true,
		preamble,
		rows: rawRows.map((raw, r) => {
			const kind = r < grid.length ? rowKindAt(r) : "blank";
			const cells = [];
			let c = 0;
			for (const cell of raw) {
				while (grid[r]?.[c] && (grid[r]?.[c]?.originR !== r || grid[r]?.[c]?.originC !== c)) c += 1;
				let sticky = null;
				if (c === nameCol) sticky = "name";
				else if (noCol >= 0 && c === noCol) sticky = "no";
				let tone = "empty";
				if (kind === "header" || r < headerEnd) tone = "header";
				else if (skip.has(c)) tone = "identity";
				else tone = toneAt.get(`${r},${c}`) ?? "empty";
				cells.push({
					text: cell.text,
					colspan: cell.colspan,
					rowspan: cell.rowspan,
					sticky,
					tone
				});
				c += cell.colspan;
			}
			return {
				kind: r < headerEnd ? "header" : kind,
				cells
			};
		}),
		participants,
		warnings,
		unknownCount
	};
}
function fetchedLabel(iso) {
	const date = new Date(iso);
	return `${new Intl.DateTimeFormat("id-ID", {
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		timeZone: "Asia/Jakarta",
		hourCycle: "h23"
	}).format(date)} WIB`;
}
var BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
function looksPrivate(status, finalUrl, html) {
	const sample = html.slice(0, 12e3).toLowerCase();
	const url = finalUrl.toLowerCase();
	if (url.includes("accounts.google.com") || url.includes("servicelogin")) return "not_public";
	if (status === 401 || status === 403) return "not_public";
	if (status === 404) return "invalid_link";
	const hasTable = /<table[\s>]/i.test(html);
	if (!hasTable && (sample.includes("you need access") || sample.includes("request access") || sample.includes("need permission"))) return "not_public";
	if (!hasTable && (sample.includes("does not exist") || sample.includes("file not found"))) return "invalid_link";
	if (!hasTable) return "no_table";
	return null;
}
async function fetchAttendance() {
	const id = googleDocId(GOOGLE_DOC_URL);
	if (!id) return attendanceError("invalid_link");
	let last = attendanceError("unreachable");
	for (const base of googleDocExportUrls(id)) try {
		const url = `${base}&cb=${Date.now()}`;
		const res = await fetch(url, {
			redirect: "follow",
			cache: "no-store",
			signal: AbortSignal.timeout(12e3),
			headers: {
				Accept: "text/html,application/xhtml+xml",
				"User-Agent": BROWSER_UA,
				"Cache-Control": "no-cache",
				Pragma: "no-cache"
			}
		});
		const html = await res.text();
		if (html.length > 2e6) return attendanceError("too_large");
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
		const fetchedAt = (/* @__PURE__ */ new Date()).toISOString();
		return {
			...parsed,
			fetchedAt,
			fetchedLabel: fetchedLabel(fetchedAt)
		};
	} catch {
		last = attendanceError("unreachable");
	}
	return last;
}
export { fetchAttendance };
