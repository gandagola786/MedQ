import App from "../app";
import { notFound } from "next/navigation";
const PRIVATE = ["account","password","subscription","notifications","refer","analytics","readiness","revision","bookmarks","chat","quiz","login","register","reset-password","verify-signup","manage","admin","search","demo"];
const DESC: Record<string, string> = {
  practice: "Subject and chapter-wise FCPS Part 1 MCQs with explanations and exam pearls.",
  mock: "Timed FCPS Part 1 mock exams that feel like the real day.",
  "past-papers": "Work through FCPS Part 1 past papers in order.",
  learn: "Concise subject-wise notes for FCPS Part 1 revision.",
  flashcards: "Active-recall flashcards for high-yield FCPS Part 1 facts.",
  pricing: "MedQ plans and pricing: free trial, then Rs 3,000 for 3 months.",
  contact: "Contact the MedQ team.",
  terms: "MedQ terms of use.",
  privacy: "MedQ privacy policy.",
};
export async function generateMetadata({ params }: any) {
  const { slug } = await params;
  return {
    alternates: { canonical: "https://medq.site/" + slug },
    description: DESC[slug],
    robots: PRIVATE.includes(slug) ? { index: false, follow: false } : { index: true, follow: true },
    title:
      slug
        .replaceAll("-", " ")
        .replace(/\b\w/g, (c: string) => c.toUpperCase()) + " | MedQ",
  };
}
export default async function Page({ params }: any) {
  const slug = (await params).slug;
  const alias: Record<string, string> = {
    index: "home",
    menu: "home",
    "account-edit": "account",
    "account-password": "password",
    "learn-content": "learn",
    "past-paper": "past-papers",
    "quiz-results": "analytics",
    "quiz-review": "analytics",
    "mock-review": "analytics",
    "subscription-redeem": "subscription",
  };
  const known = ["home","practice","mock","past-papers","learn","flashcards","pricing","contact","terms","privacy","login","register","forgot-password","reset-password","verify-signup","search","demo","quiz","leaderboard","bookmarks","revision","analytics","readiness","account","password","subscription","refer","notifications","chat","manage","admin"];
  const first = alias[slug] || slug;
  if (!known.includes(first)) notFound();
  return <App first={first === "admin" ? "manage" : first} />;
}
