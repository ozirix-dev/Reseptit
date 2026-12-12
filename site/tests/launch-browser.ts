import { chromium, firefox, webkit, type Browser, type BrowserType } from "playwright";

const engines: Readonly<Record<string, BrowserType>> = { chromium, firefox, webkit };

export function browserEngineName(value = process.env.PLAYWRIGHT_BROWSER_ENGINE): string {
  const name = value?.trim() || "chromium";
  if (!Object.hasOwn(engines, name)) throw new Error("Unknown PLAYWRIGHT_BROWSER_ENGINE: " + name);
  return name;
}

export function launchBrowser(): Promise<Browser> {
  const engine = browserEngineName();
  const channel = process.env.PLAYWRIGHT_BROWSER_CHANNEL;
  if (engine !== "chromium") {
    // Second-engine smoke uses Playwright's own pinned Firefox/WebKit builds.
    if (channel) throw new Error("PLAYWRIGHT_BROWSER_CHANNEL applies only to chromium");
    return engines[engine].launch({ headless: true });
  }
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

  return chromium.launch({
    headless: true,
    ...(channel === "chrome" ? { channel: "chrome" as const } : { executablePath }),
  });
}
