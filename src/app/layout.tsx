import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import { withBasePath } from "@/lib/base-path";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "João Barbershop — Agendamento & Clube",
    template: "%s | João Barbershop",
  },
  description:
    "Agende seu corte, barba ou assinatura mensal em segundos na João Barbershop. PWA oficial para iPhone, Android e Desktop.",
  applicationName: "João Barbershop",
  manifest: withBasePath("/manifest.json"),
  appleWebApp: {
    capable: true,
    title: "João Barber",
    statusBarStyle: "default",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  icons: {
    icon: [
      { url: withBasePath("/icons/favicon-32x32.png"), sizes: "32x32", type: "image/png" },
      { url: withBasePath("/icons/icon-192x192.png"), sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: withBasePath("/icons/apple-touch-icon.png"), sizes: "180x180", type: "image/png" },
    ],
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#FFFFFF",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={plusJakarta.variable}>
      <body className="min-h-dvh bg-[#F7F7F8] font-sans text-[#111827] antialiased selection:bg-[#F5B800]/30 selection:text-[#111827]">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
