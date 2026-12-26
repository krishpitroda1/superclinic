import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { GoogleTranslateScript } from "@/components/LanguageSwitcher";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "SuperClinic — Clinic HIS & Pharmacy Store | MediTrack Software Solutions LLP",
  description:
    "Unified multi-tenant Clinic HIS & Pharmacy Store POS platform by parent company MediTrack Software Solutions LLP.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <GoogleTranslateScript />
        {children}
      </body>
    </html>
  );
}
