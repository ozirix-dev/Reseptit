import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useLocation } from "react-router-dom";
import type { RecipeLocale } from "../../types/content";
import { privacyCopy, privacyEmail, privacyLocaleFromPath, privacyPaths } from "./privacy-copy";
import { feedbackPrivacy } from "../feedback/feedback-copy";
import { recipeBookPrivacy } from "./recipe-book-privacy";
import { applyAnalyticsChoice, type AnalyticsChoiceFailure } from "./choice-feedback";
import { cloudflareBeaconConfigured } from "./cloudflare-beacon";
import { analyticsAvailable, getAnalyticsChoice, restoreAnalyticsChoice, setAnalyticsChoice, subscribeToAnalyticsChoice, trackPageview } from "./analytics";

const getServerChoice = () => null;
const subscribeToHydration = () => () => {};
const getServerAvailability = () => false;

function useAnalyticsChoice() {
  return useSyncExternalStore(subscribeToAnalyticsChoice, getAnalyticsChoice, getServerChoice);
}

function AnalyticsChoice({ locale, prompt = false }: { locale: RecipeLocale; prompt?: boolean }) {
  const available = useSyncExternalStore(subscribeToHydration, analyticsAvailable, getServerAvailability);
  const choice = useAnalyticsChoice();
  const [failure, setFailure] = useState<AnalyticsChoiceFailure>(null);
  const [pending, setPending] = useState(false);
  const attempt = useRef(0);
  useEffect(() => () => { attempt.current++; }, []);
  const labels = privacyCopy[locale];
  // Name Cloudflare only when this build can actually load its beacon.
  const rum = cloudflareBeaconConfigured();
  if (!available || (prompt && choice !== null && !failure && !pending)) return null;

  async function choose(next: "granted" | "denied") {
    // The prompt disappears after an explicit choice. Return focus to
    // the persistent main landmark.
    await applyAnalyticsChoice(attempt, next, setAnalyticsChoice, setFailure, () => {
      if (prompt) document.getElementById("main")?.focus({ preventScroll: true });
    }, setPending);
  }

  return <div className="privacy-choice" role="region" aria-label={labels.analytics}>
    <div>
      <p aria-live={prompt ? undefined : "polite"}>{choice === "granted" ? (rum ? labels.enabledRum : labels.enabled)
        : choice === "denied" ? (rum ? labels.disabledRum : labels.disabled) : rum ? labels.consentRum : labels.consent}
        {prompt && <> <Link to={privacyPaths[locale]}>{labels.title}</Link></>}</p>
      <p role="status">{failure === "grant" ? labels.grantFailed : failure === "denial" ? labels.saveFailed : ""}</p>
    </div>
    <div className="recipe-actions">
      <button type="button" aria-pressed={choice === "granted"} onClick={() => choose("granted")}>{labels.allow}</button>
      <button type="button" aria-pressed={choice === "denied"} onClick={() => choose("denied")}>{labels.deny}</button>
    </div>
  </div>;
}

export function AnalyticsPrompt({ locale }: { locale: RecipeLocale }) {
  const { pathname } = useLocation();
  const choice = useAnalyticsChoice();
  const previous = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const resume = () => {
      const restored = restoreAnalyticsChoice();
      if (restored) void restored.finally(() => setReady(true));
      else setReady(true);
    };
    const onShow = (event: PageTransitionEvent) => { if (event.persisted) resume(); };
    resume();
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
  const onPrivacyPage = privacyLocaleFromPath(pathname) !== undefined;

  useEffect(() => {
    previous.current = choice === "granted" && !onPrivacyPage ? trackPageview(previous.current) : null;
  }, [pathname, choice, onPrivacyPage]);

  if (onPrivacyPage || !ready) return null;
  return <div className="analytics-prompt">
    <div className="container"><AnalyticsChoice locale={locale} prompt /></div>
  </div>;
}

export function PrivacyPage({ locale }: { locale: RecipeLocale }) {
  const labels = privacyCopy[locale];
  return <article className="page-section" lang={locale}><div className="container container--narrow">
    <h1>{labels.title}</h1>
    <p>{labels.description}</p>
    <h2>{labels.owner}</h2>
    <p>Ossi Rikkola · <a href={`mailto:${privacyEmail}`}>{privacyEmail}</a></p>
    <h2>{labels.contact}</h2>
    <p>{labels.emails} {labels.mailProvider} <a href="https://proton.me/mail/privacy-policy">Proton Mail</a></p>
    <h2>{labels.hosting}</h2>
    <p>{labels.technical} <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a></p>
    <h2>{labels.analytics}</h2>
    <p>{labels.measurement} <a href="https://plausible.io/data-policy">Plausible</a></p>
    {cloudflareBeaconConfigured() && <p>{labels.rum} <a href="https://www.cloudflare.com/web-analytics/">Cloudflare Web Analytics</a></p>}
    <AnalyticsChoice locale={locale} />
    <h2>{feedbackPrivacy[locale].heading}</h2>
    <p>{feedbackPrivacy[locale].body}</p>
    <h2>{recipeBookPrivacy[locale].heading}</h2>
    <p>{recipeBookPrivacy[locale].account} <a href="https://supabase.com/privacy">Supabase</a></p>
    <p>{recipeBookPrivacy[locale].recipes}</p>
    <p>{recipeBookPrivacy[locale].retention}</p>
    <h2>{labels.rights}</h2>
    <p>{labels.exercise} <a href="https://tietosuoja.fi/">{labels.regulator}</a></p>
  </div></article>;
}
