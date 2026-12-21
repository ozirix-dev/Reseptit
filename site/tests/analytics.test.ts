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
    for (const paragraph of [labels.technical, labels.statistics, labels.retention, labels.transfers]) {
      assert.ok(html.includes("<p>" + paragraph + "</p>"));
    }
    assert.match(labels.retention, /31/);
    assert.ok(html.includes("<h2>" + labels.objectionTitle + "</h2><p>" + labels.objection + ' <a href="mailto:' + privacyEmail + '"'));
    assert.ok(html.includes('href="https://www.cloudflare.com/cloudflare-customer-dpa/"'));
    assert.ok(html.includes("mailto:" + privacyEmail));
    assert.match(html, /href="https:\/\/tietosuoja\.fi\//);
    assert.match(html, /href="https:\/\/www\.cloudflare\.com\/privacypolicy\//);
    assert.doesNotMatch(html, /<button|<script|analytics-prompt|privacy-choice|plausible\.io/);
  }
});
