import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Arabic } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import { LOCALE_META } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { I18nProvider } from "@/lib/i18n/I18nProvider";
import { getRequestLocale } from "@/lib/i18n/server";
import { themeAttribute } from "@/lib/theme/config";
import { getRequestTheme } from "@/lib/theme/server";
import { ThemeProvider } from "@/lib/theme/ThemeProvider";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const notoArabic = Noto_Sans_Arabic({ variable: "--font-arabic", subsets: ["arabic"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "ArthaLoka", template: "%s · ArthaLoka" },
  description: "Adaptive Business Analytics & Sales Forecasting Platform",
};

// The root layout reads the language and theme cookies so <html lang dir
// data-theme> is correct on the first paint (no flash). This makes the layout per-request; every view fetches
// its data on the client anyway, so there is no useful static shell to lose.
export const instant = false;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [locale, theme] = await Promise.all([getRequestLocale(), getRequestTheme()]);
  const { dir } = LOCALE_META[locale];
  return (
    <html
      lang={locale}
      dir={dir}
      data-theme={themeAttribute(theme)}
      className={`${geistSans.variable} ${geistMono.variable} ${notoArabic.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ThemeProvider theme={theme}>
          <I18nProvider locale={locale} dictionary={getDictionary(locale)}>
            <AppShell>{children}</AppShell>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
