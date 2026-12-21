import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PrivacyPage } from "../src/features/privacy/Privacy";
import { privacyCopy, privacyEmail, privacyPaths } from "../src/features/privacy/privacy-copy";

test("privacy pages explain aggregate traffic and retain contact and objection channels without analytics controls", () => {
  for (const locale of Object.keys(privacyPaths) as Array<keyof typeof privacyPaths>) {
    const labels = privacyCopy[locale];
    const html = renderToStaticMarkup(createElement(PrivacyPage, { locale }));
    assert.ok(html.includes(labels.traffic));
    assert.ok(html.includes(labels.rights));
    assert.ok(html.includes("mailto:" + privacyEmail));
    assert.match(html, /href="https:\/\/tietosuoja\.fi\//);
    assert.match(html, /href="https:\/\/www\.cloudflare\.com\/privacypolicy\//);
    assert.doesNotMatch(html, /<button|<script|analytics-prompt|privacy-choice|plausible\.io/);
  }
});
