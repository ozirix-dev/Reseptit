import type { RecipeLocale } from "../../types/content";
import { privacyCopy, privacyEmail } from "./privacy-copy";
import { feedbackPrivacy } from "../feedback/feedback-copy";
import { useRecipeBookEnabled } from "../recipe-book/RecipeBookButton";
import { bookTrigger } from "../recipe-book/recipe-book-trigger";
import { recipeBookPrivacy } from "./recipe-book-privacy";

export function PrivacyPage({ locale }: { locale: RecipeLocale }) {
  const labels = privacyCopy[locale];
  const bookEnabled = useRecipeBookEnabled();
  return <article className="page-section" lang={locale}><div className="container container--narrow">
    <h1>{labels.title}</h1>
    <p>{labels.description}</p>
    <h2>{labels.owner}</h2>
    <p>Ossi Rikkola · <a href={`mailto:${privacyEmail}`}>{privacyEmail}</a></p>
    <h2>{labels.contact}</h2>
    <p>{labels.emails} {labels.mailProvider} <a href="https://proton.me/mail/privacy-policy">Proton Mail</a></p>
    <h2>{labels.hosting}</h2>
    <p>{labels.technical}</p>
    <p>{labels.statistics}</p>
    <p>{labels.retention}</p>
    <p>{labels.transfers}</p>
    <p>Cloudflare · <a href="https://www.cloudflare.com/privacypolicy/">{labels.policy}</a> · <a href="https://www.cloudflare.com/cloudflare-customer-dpa/">{labels.dpa}</a></p>
    <p>{labels.traffic}</p>
    <h2>{feedbackPrivacy[locale].heading}</h2>
    <p>{feedbackPrivacy[locale].body}</p>
    <h2 id="recipe-book">{bookEnabled ? bookTrigger[locale].title : recipeBookPrivacy[locale].heading}</h2>
    <p>{recipeBookPrivacy[locale].account} <a href="https://supabase.com/privacy">Supabase</a></p>
    <p>{recipeBookPrivacy[locale].recipes}</p>
    <p>{recipeBookPrivacy[locale].retention}</p>
    <h2>{labels.objectionTitle}</h2>
    <p>{labels.objection} <a href={`mailto:${privacyEmail}`}>{privacyEmail}</a>.</p>
    <h2>{labels.rights}</h2>
    <p>{labels.exercise} <a href="https://tietosuoja.fi/">{labels.regulator}</a></p>
  </div></article>;
}
