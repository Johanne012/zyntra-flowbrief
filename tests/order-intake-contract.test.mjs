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
  assert.match(html, /لا تدفع قبل استلام فاتورة وتعليمات دفع رسمية/);
});

test("public service form exposes only the defined Starter scope", () => {
  assert.match(html, /value="Global"/);
  assert.match(html, /value="starter"/);
  for (const code of ["growth", "pro", "export", "starter_maintenance"]) {
    assert.doesNotMatch(html, new RegExp('value="' + code + '"'));
  }
  assert.match(html, /شعار \+ 5 تصاميم \+ إعداد رابط حجز/);
});

test("public service scope is stated without pilot or unsupported timing claims", async () => {
  const home = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const about = await readFile(new URL("../about.html", import.meta.url), "utf8");
  const how = await readFile(new URL("../how.html", import.meta.url), "utf8");
  assert.match(home, /Starter — خدمة إطلاق الأعمال/);
  assert.match(about, /5 تصاميم ثابتة/);
  assert.match(about, /رابط حجز/);
  assert.doesNotMatch(about, /Grok|Powered by Grok|piloting/i);
  assert.match(html, /تُحدد الأسعار والموعد النهائي في العرض المكتوب/);
  assert.doesNotMatch(home + about + how + html, /Pilot|pilot|الباقة التجريبية|72 ساعة|first 5 clients/i);
});

test("malformed Supabase key configuration fails closed without uncaught JSON parsing", async () => {
  const api = await readFile(new URL("../supabase/functions/zyntra-order-intake/index.ts", import.meta.url), "utf8");
  assert.match(api, /const configuredKey =/);
  assert.match(api, /catch \{\s*return "";/);
  assert.match(api, /if \(!expectedPublicKey\) return json\(\{ error: "الخدمة غير مهيأة بعد\." \}, 503/);
  assert.doesNotMatch(api, /JSON\.parse\(Deno\.env\.get\("SUPABASE_(?:PUBLISHABLE|SECRET)_KEYS"/);
});
