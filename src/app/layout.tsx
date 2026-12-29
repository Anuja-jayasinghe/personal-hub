import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { clerkAppearance } from "@/components/brand/clerk-appearance";
import { Providers } from "@/components/providers";
import { freshLoadScript } from "@/components/shell/fresh-load";
import { appConfig } from "@/config/app.config";
import { fontVariables } from "@/theme/fonts";
import { startupImages } from "@/theme/startup-images";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: appConfig.name,
    template: `%s · ${appConfig.name}`,
  },
  description: appConfig.description,
  // Installed on an iPhone: the opening picture is the loader's first frame, still (C352).
  appleWebApp: { capable: true, title: appConfig.shortName, statusBarStyle: "black", startupImage: startupImages },
  // Next writes only the newer name; iOS shows the opening picture for this one.
  other: { "apple-mobile-web-app-capable": "yes" },
};

/**
 * The app is dark only (C357). `viewportFit: "cover"` lets the page use the whole screen; the shell pads for the
 * notch and the home indicator with `env(safe-area-inset-*)` (issue #42).
 */
export const viewport: Viewport = {
  themeColor: appConfig.themeColor,
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below marks <html> before React sees it.
    <html lang="en" className={`dark ${fontVariables} h-full`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: freshLoadScript }} />
        {/* Keep the provider in the static root. Auth-dependent content has its own Suspense boundaries. */}
        <ClerkProvider appearance={clerkAppearance}>
          <Providers>{children}</Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
