import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../order.html", import.meta.url), "utf8");

test("order form targets the deployed Supabase intake function", () => {
  assert.match(html, /functions\/v1\/zyntra-order-intake/);
  assert.match(html, /sb_publishable_/);
});

test("form has a honeypot and accessible response status", () => {
  assert.match(html, /name="website"/);
  assert.match(html, /aria-live="polite"/);
});

test("public order form does not expose direct crypto payment instructions", () => {
  assert.doesNotMatch(html, /bc1q[a-z0-9]{20,}/i);
  assert.doesNotMatch(html, /name="txid"/i);
  assert.match(html, /لا ترسل أي دفعة قبل استلام عرض وفاتورة/);
});

test("form uses global market options and offers only the defined pilot package", () => {
  assert.match(html, /value="Global"/);
  assert.match(html, /value="starter"/);
  for (const code of ["growth", "pro", "export", "starter_maintenance"]) {
    assert.doesNotMatch(html, new RegExp('value="' + code + '"'));
  }
});

test("pilot scope, booking dependency, and delivery conditions are explicit", async () => {
  const home = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const about = await readFile(new URL("../about.html", import.meta.url), "utf8");
  const how = await readFile(new URL("../how.html", import.meta.url), "utf8");
  assert.match(home, /Pilot price:[\s\S]*Starter \$29/);
  assert.match(about, /5 تصاميم لوسائل التواصل/);
  assert.match(about, /رابط حجز/);
  assert.doesNotMatch(about, /Grok|Powered by Grok/i);
  assert.match(html, /لا يشمل اشتراكات Calendly/);
  assert.match(how, /هدف الباقة التجريبية 72 ساعة/);
  assert.match(how, /تاريخ التسليم الملزم/);
});

test("malformed Supabase key configuration fails closed without uncaught JSON parsing", async () => {
  const api = await readFile(new URL("../supabase/functions/zyntra-order-intake/index.ts", import.meta.url), "utf8");
  assert.match(api, /const configuredKey =/);
  assert.match(api, /catch \{\s*return "";/);
  assert.match(api, /if \(!expectedPublicKey\) return json\(\{ error: "الخدمة غير مهيأة بعد\." \}, 503/);
  assert.doesNotMatch(api, /JSON\.parse\(Deno\.env\.get\("SUPABASE_(?:PUBLISHABLE|SECRET)_KEYS"/);
});
