'use client';

import { ThemeProvider as NextThemes } from 'next-themes';
import { usePathname } from 'next/navigation';

/** Pages designed for light only: sign-in and the external founder portal. */
const LIGHT_ONLY = [/^\/login/, /^\/founder/];

/**
 * App-wide light/dark theme (class strategy: `.dark` on <html>, see globals.css).
 * Defaults to light; users switch from the account menu. Light-only pages are forced light.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const forced = LIGHT_ONLY.some((re) => re.test(pathname)) ? 'light' : undefined;
  return (
    <NextThemes attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange forcedTheme={forced}>
      {children}
    </NextThemes>
  );
}
