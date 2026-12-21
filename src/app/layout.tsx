import "@fontsource-variable/dm-sans";
import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://medq.site"),
  title: "MedQ — FCPS Part 1 MCQ Practice & Mock Exams",
  description:
    "Prepare for FCPS Part 1 with MedQ: clinical MCQ practice with explanations, timed mock exams, past papers, flashcards and structured revision for medical graduates in Pakistan.",
  keywords: [
    "MedQ",
    "FCPS Part 1",
    "FCPS MCQs",
    "medical MCQ practice",
    "mock exams",
    "past papers",
  ],
  alternates: { canonical: "https://medq.site/" },
  openGraph: {
    type: "website",
    siteName: "MedQ",
    locale: "en_PK",
    url: "https://medq.site/",
    title: "MedQ — FCPS Part 1 MCQ Practice & Mock Exams",
    description:
      "Clinical MCQ practice with explanations, timed mock exams, past papers and flashcards for FCPS Part 1.",
  },
  twitter: {
    card: "summary",
    title: "MedQ — FCPS Part 1 MCQ Practice & Mock Exams",
    description:
      "Clinical MCQ practice with explanations, timed mock exams, past papers and flashcards for FCPS Part 1.",
  },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#C5A46D",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
