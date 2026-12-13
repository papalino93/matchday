import { SITE_URL } from "@/lib/site";
import type { Metadata, Viewport } from "next";
import { Montserrat, Open_Sans } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { HeaderInner, SiteHeader, TabBar, TabBarInner } from "@/components/nav";
import { AccountSync } from "@/components/account-sync";
import { Toaster } from "@/components/toast";
import { PeopleLoader } from "@/components/people-loader";
import { UpdateChecker } from "@/components/update-checker";
import { SiteFooter } from "@/components/footer";
import { THEME_SCRIPT } from "@/lib/theme";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
});

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});


export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "matchday · sport in TV oggi: orari e canali, giorno per giorno",
    template: "%s · matchday",
  },
  description:
    "Lo sport in TV oggi e nei prossimi giorni: partite e gare con orari in ora italiana e canali TV. Calcio, tennis, sci, Formula 1, MotoGP, ciclismo, volley e Olimpiadi: segui le tue squadre e i tuoi atleti. Gratis.",
  applicationName: "matchday",
  openGraph: {
    type: "website",
    locale: "it_IT",
    siteName: "matchday",
    title: "matchday · la tua agenda sportiva",
    description: "Squadre, atleti, grandi eventi e Olimpiadi: giorno per giorno, con orari, canali TV e promemoria.",
    url: "/",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "matchday", statusBarStyle: "black-translucent" },
  // Google Search Console (codice pubblico di verifica della proprietà, non è un segreto)
  verification: { google: "-GcJ-F5YyG13DA38Kb4TEMwSqp33f6xCVyYZkv104Lk" },
};

export const viewport: Viewport = {
  themeColor: "#070d18",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it" className={`${montserrat.variable} ${openSans.variable} h-full`} suppressHydrationWarning>
      <head>
        {/* tema chiaro/scuro deciso prima del primo disegno */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {/* per chi usa la tastiera: il primo Tab porta dritto al contenuto, saltando i menu */}
        <a href="#contenuto" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-[calc(0.75rem+env(safe-area-inset-top))] focus:z-50 focus:rounded-full focus:bg-gold focus:text-deep focus:px-4 focus:py-2 focus:font-bold">
          Salta al contenuto
        </a>
        <Suspense fallback={<HeaderInner path="" />}>
          <SiteHeader />
        </Suspense>
        <main id="contenuto" tabIndex={-1} className="flex-1 outline-none w-full max-w-[1200px] mx-auto px-4 sm:px-6 pb-28 lg:pb-12">{children}</main>
        <SiteFooter />
        <AccountSync />
        <Toaster />
        <PeopleLoader />
        <UpdateChecker />
        <Suspense fallback={<TabBarInner path="" />}>
          <TabBar />
        </Suspense>
      </body>
    </html>
  );
}
