import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CV Tracker",
  description: "Parse your CV and get structured data instantly",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className="h-full">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
