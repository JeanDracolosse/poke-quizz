// Import styles of packages that you've installed.
// All packages except `@mantine/hooks` require styles imports
import '@mantine/core/styles.css';
import "./globals.css";

import { MantineProvider, mantineHtmlProps } from '@mantine/core';

export const metadata = {
  title: 'Poké Quizz',
  description: 'Trouvez les Pokémon qui correspondent à vos critères',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" {...mantineHtmlProps} suppressHydrationWarning>
      <body>
        <MantineProvider>{children}</MantineProvider>
      </body>
    </html>
  );
}