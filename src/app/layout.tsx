import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CV Tracker",
  description: "Parse your CV and get structured data instantly",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className="h-full">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body className="min-h-full antialiased bg-background text-on-surface">{children}</body>
    </html>
  );
}
