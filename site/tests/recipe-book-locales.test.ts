import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { bookCopy } from "../src/features/recipe-book/recipe-book-copy";
import { bookTrigger } from "../src/features/recipe-book/recipe-book-trigger";

const locales = ["fi", "en", "sv", "th"] as const;

test("each recipe book has complete localized controls, privacy and recovery messages", () => {
  for (const locale of locales) {
    const copy = bookCopy[locale];
    assert.deepEqual(Object.keys(copy).sort(), Object.keys(bookCopy.fi).sort());
    const { messages, ...controls } = copy;
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(bookCopy.fi.messages).sort());
    for (const [key, value] of Object.entries({ ...controls, ...messages, ...bookTrigger[locale] })) {
      assert.ok(value.trim(), `${locale}.${key} is empty`);
    }
  }
  for (const key of ["privacy", "rights", "confirmDelete", "unsaved", "lost", "stale", "retryHelp"] as const) {
    assert.equal(new Set(locales.map(locale => bookCopy[locale][key])).size, locales.length, key);
  }
});

test("both auth emails send one code with instructions in all four languages and no redirect", () => {
  const root = new URL("../../supabase/", import.meta.url);
  const config = JSON.parse(readFileSync(new URL("config.jsonc", root), "utf8"));
  for (const kind of ["confirmation", "magic_link"]) {
    const template = config.auth.email.template[kind];
    assert.equal(template.content_path, "./supabase/templates/recipe-book-otp.html");
    for (const term of ["Kertakoodi", "Sign-in code", "Engångskod", "รหัสเข้าสู่ระบบ"]) {
      assert.ok(template.subject.includes(term), kind);
    }
  }
  const html = readFileSync(new URL("templates/recipe-book-otp.html", root), "utf8");
  assert.deepEqual(html.match(/{{[^}]*}}/g), ["{{ .Token }}"]);
  assert.doesNotMatch(html, /<a\b|https?:/i);
  for (const locale of locales) {
    assert.match(html, new RegExp(`<p lang="${locale}">[^<]+</p>`));
  }
});
