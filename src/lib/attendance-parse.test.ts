import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { classifyMark, parseAttendanceHtml } from "./attendance-parse.ts";

const fixture = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "fixtures/presensi-export.html"),
  "utf8",
);

test("classifies only the agreed symbols", () => {
  assert.equal(classifyMark("✓"), "hadir");
  assert.equal(classifyMark("✔"), "hadir");
  assert.equal(classifyMark("✅"), "hadir");
  assert.equal(classifyMark("√"), "hadir");
  assert.equal(classifyMark("I"), "izin");
  assert.equal(classifyMark("i"), "izin");
  assert.equal(classifyMark("S"), "sakit");
  assert.equal(classifyMark("s"), "sakit");
  assert.equal(classifyMark("A"), "alpa");
  assert.equal(classifyMark(""), "empty");
  assert.equal(classifyMark("\u00a0"), "empty");
  assert.equal(classifyMark("X"), "unknown");
  assert.equal(classifyMark("v"), "unknown");
  assert.equal(classifyMark("✓ I"), "unknown");
  assert.equal(classifyMark("", true), "unknown");
});

test("prompt example counts each symbol once per cell", () => {
  const html = `
    <p>ABSEN UJI</p>
    <p>Mentor: Uji</p>
    <table>
      <tr>
        <td rowspan="2">No.</td>
        <td rowspan="2">Nama</td>
        <td colspan="7">Tanggal</td>
      </tr>
      <tr>
        <td>1/12</td><td>2/12</td><td>3/12</td><td>4/12</td><td>5/12</td><td>6/12</td><td>7/12</td>
      </tr>
      <tr>
        <td>1.</td><td>Ahmad</td><td>✓</td><td>✓</td><td>I</td><td>S</td><td>A</td><td>✓</td><td></td>
      </tr>
      <tr>
        <td>2.</td><td>Budi</td><td>i</td><td>✔</td><td></td><td>X</td><td>v</td><td>A</td><td>S</td>
      </tr>
      <tr>
        <td>3.</td><td></td><td>I</td><td></td><td></td><td></td><td></td><td></td><td></td>
      </tr>
      <tr>
        <td>4.</td><td>Cici</td><td>✓ I</td><td></td><td></td><td></td><td></td><td></td><td></td>
      </tr>
      <tr>
        <td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>
      </tr>
    </table>
    <table>
      <tr><td>No</td><td>Nama</td><td>Nilai</td></tr>
      <tr><td>9</td><td>Ghost</td><td>✓</td></tr>
    </table>
  `;
  const parsed = parseAttendanceHtml(html);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(
    parsed.participants.map((p) => ({ name: p.name, nameless: p.nameless, hadir: p.hadir, izin: p.izin, sakit: p.sakit, alpa: p.alpa })),
    [
      { name: "Ahmad", nameless: false, hadir: 3, izin: 1, sakit: 1, alpa: 1 },
      { name: "Budi", nameless: false, hadir: 1, izin: 1, sakit: 1, alpa: 1 },
      { name: "", nameless: true, hadir: 0, izin: 1, sakit: 0, alpa: 0 },
      { name: "Cici", nameless: false, hadir: 0, izin: 0, sakit: 0, alpa: 0 },
    ],
  );
  assert.equal(parsed.participants.some((p) => p.name === "Ghost"), false);
  assert.ok(parsed.preamble.some((line) => line.includes("ABSEN UJI")));
  assert.equal(parsed.preamble.some((line) => line.includes("Ghost")), false);
  assert.ok(parsed.unknownCount >= 3);
  const flat = parsed.rows.flatMap((row) => row.cells.map((cell) => cell.text));
  assert.ok(flat.includes("✓"));
  assert.ok(flat.includes("1/12"));
  assert.equal(flat.includes("Ghost"), false);
});

test("session header S and M are not attendance marks", () => {
  const html = `
    <table>
      <tr><td rowspan="3">No.</td><td rowspan="3">Nama</td><td colspan="2">Tanggal</td></tr>
      <tr><td>M</td><td>S</td></tr>
      <tr><td>15/12</td><td>16/12</td></tr>
      <tr><td>1.</td><td>Siti</td><td>✓</td><td></td></tr>
    </table>
  `;
  const parsed = parseAttendanceHtml(html);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.participants.length, 1);
  assert.equal(parsed.participants[0]?.name, "Siti");
  assert.equal(parsed.participants[0]?.hadir, 1);
  assert.equal(parsed.participants[0]?.sakit, 0);
  assert.equal(parsed.unknownCount, 0);
  assert.ok(parsed.rows[0]?.cells.some((cell) => cell.text === "Nama" && cell.rowspan === 3));
  assert.ok(parsed.rows[2]?.cells.some((cell) => cell.text === "16/12"));
});

test("real export: first table only, six participants, header letters not counted", () => {
  const parsed = parseAttendanceHtml(fixture);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(
    parsed.participants.map((p) => ({
      name: p.name,
      hadir: p.hadir,
      izin: p.izin,
      sakit: p.sakit,
      alpa: p.alpa,
    })),
    [
      { name: "Akbar Firmansyah", hadir: 1, izin: 0, sakit: 0, alpa: 1 },
      { name: "Ishaq", hadir: 2, izin: 0, sakit: 0, alpa: 0 },
      { name: "M. Irfansyah", hadir: 0, izin: 1, sakit: 0, alpa: 1 },
      { name: "Muammar Rabbani", hadir: 1, izin: 1, sakit: 0, alpa: 0 },
      { name: "Muhammad Ismail", hadir: 1, izin: 0, sakit: 0, alpa: 1 },
      { name: "Sless Krey", hadir: 1, izin: 0, sakit: 0, alpa: 1 },
    ],
  );
  assert.equal(parsed.unknownCount, 0);
  assert.equal(parsed.participants.some((p) => /daffa|ghost|yudi/i.test(p.name)), false);
  assert.ok(parsed.preamble.some((line) => line.includes("NOVEMBER 2026")));
  assert.ok(parsed.preamble.some((line) => line.includes("Mentor: Rendra Fadhilah")));
  assert.equal(parsed.preamble.some((line) => line.includes("OKTOBER")), false);
  assert.equal(parsed.preamble.some((line) => line.includes("LEMBAR LAPORAN")), false);
  const texts = parsed.rows.flatMap((row) => row.cells.map((cell) => cell.text));
  assert.ok(texts.includes("15/12"));
  assert.ok(texts.includes("19/12"));
  assert.ok(texts.includes("Nama"));
  assert.equal(texts.includes("Daffa Ramadhan Abiyyu"), false);
  assert.equal(texts.includes("Al-Buruj"), false);
});

test("missing name column does not invent a recap", () => {
  const parsed = parseAttendanceHtml("<table><tr><td>Judul</td><td>Catatan</td></tr><tr><td>A</td><td>✓</td></tr></table>");
  assert.equal(parsed.ok, false);
  if (parsed.ok) return;
  assert.equal(parsed.code, "bad_structure");
});

test("no table is an error", () => {
  const parsed = parseAttendanceHtml("<p>Kosong</p>");
  assert.equal(parsed.ok, false);
  if (parsed.ok) return;
  assert.equal(parsed.code, "no_table");
});
