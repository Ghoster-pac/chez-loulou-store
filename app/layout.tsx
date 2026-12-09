import type { Metadata, Viewport } from "next";
import { Playfair_Display, Raleway, Source_Code_Pro } from "next/font/google";
import { StorefrontProvider } from "@/features/storefront/storefront-provider";
import { getPublicEnv } from "@/lib/config/env";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const raleway = Raleway({
  variable: "--font-raleway",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  variable: "--font-source-code-pro",
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
});

const { appName, appUrl } = getPublicEnv();

export const viewport: Viewport = {
  themeColor: "#254B43",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: `${appName} — Boutique e-commerce multi-catégories`,
    template: `%s | ${appName}`,
  },
  description:
    "Boutique e-commerce multi-catégories Chez LouLou à Abidjan et à l'international : sacs & maroquinerie, vêtements, beauté botanique, maison, enfance et accessoires.",
  openGraph: {
    type: "website",
    locale: "fr_CI",
    siteName: appName,
    title: `${appName} — L'élégance du quotidien, sélectionnée avec soin`,
    description:
      "Sacs de caractère, prêt-à-porter lumineux, soins botaniques et objets pour la maison livrés le jour même à Abidjan et à l'international.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${appName} — Boutique e-commerce multi-catégories`,
    description:
      "Mode, maroquinerie, beauté, maison et enfance — Abidjan & International.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${playfair.variable} ${raleway.variable} ${sourceCodePro.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-light-surface text-light-on-surface font-body">
        <StorefrontProvider>{children}</StorefrontProvider>
      </body>
    </html>
  );
}
