import { test } from "node:test";
import assert from "node:assert/strict";
import { jpegsToPdf } from "./pdf";

test("pdf: every xref entry points at its object, one page per picture", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0x00, 0x80, 0xff, 0xd9]);
  const pdf = Buffer.from(jpegsToPdf([{ jpeg, width: 10, height: 14 }, { jpeg, width: 10, height: 14 }])).toString("latin1");
  const start = Number(pdf.match(/startxref\n(\d+)/)![1]);
  assert.ok(pdf.slice(start).startsWith("xref\n0 9\n"));
  [...pdf.slice(start).matchAll(/^(\d{10}) 00000 n/gm)].forEach((m, i) => assert.ok(pdf.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)));
  assert.equal(pdf.match(/\/Type \/Page /g)!.length, 2);
});
