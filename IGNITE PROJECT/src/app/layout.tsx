import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Inter, Newsreader } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ScholarIDE — Unified Research Workspace",
  description:
    "A grounded research workspace for student researchers: gap scoping, synthesis matrix, methodology guidance, and integrity-checked drafting.",
};

export const dynamic = "force-dynamic";

const hasClerkKeys = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.includes("replace_me")
);

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${newsreader.variable}`}>
      <body className="min-h-screen bg-[#FAF9F6] text-[#18181B] antialiased">
        {hasClerkKeys ? <ClerkProvider>{children}</ClerkProvider> : children}
      </body>
    </html>
  );
}
