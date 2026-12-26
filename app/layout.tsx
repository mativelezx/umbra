import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque } from 'next/font/google';
import { AuthProvider } from '@/lib/providers/auth-context';
import { PageSlot } from '@/components/layout/PageSlot';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { ThemeProvider } from '@/lib/providers/theme';
import { RECOVER } from '@/lib/recover';
import './globals.css';
import './art-motion.css';
import './reading-experience.css';
import './conversation.css';
import './system.css';
import './workspace.css';
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], weight: 'variable', axes: ['opsz'], variable: '--font-bricolage', display: 'swap' });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
const SITE_NAME = 'Umbra';
const SITE_TAGLINE = 'Tu cabeza, en palabras.';
const SITE_DESCRIPTION =
  'Hacele la misma pregunta a la IA con tu historia o sin ella y mirá de qué respuesta tuya salió cada cosa. Prototipo académico de autoconocimiento. No es terapia.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'autoconocimiento',
    'Jung',
    'Big Five',
    'Positive Computing',
    'funciones cognitivas',
    'arquetipos',
    'psicología',
    'TFG',
  ],
  authors: [{ name: 'Umbra — TFG Ingeniería en Software, Universidad Siglo 21' }],
  creator: 'Umbra',
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: '#f7f7f4',
  width: 'device-width',
  initialScale: 1,
};

const DESIGN_CONTRACT = `<!--
THESIS: The same question, with or without your history. No backing, no number.
OWN-WORLD: Original upright monoline lettering, moon above an open book, smooth 3D people with a hard shadow and Bricolage Grotesque.
STORY: Choose what the assistant knows, ask, check which answer it came from and try one step. Synthetic examples stay identified.
FIRST VIEWPORT: One task per screen with persistent controls, a facing illustration on wide screens and a compact header on phones.
FORM: Black where your history is, white where it is not. Sharp what you said, blurred what is supposed. One figure per idea, still images and short transitions. The reader supports night mode, reduced motion and keyboard navigation.
FINISH: Check touch, keyboard, reduced motion, responsive layouts, full A4 content and provenance before release.
-->`;

/** `/por-dentro` shows the app in a frame beside a panel that names who does
 * each job. The page reports that it is about to start. Opened on its own,
 * the app has no parent and this does nothing. */
const INSIDE_VIEW = 'try{self!==top&&parent.umbraInside&&parent.umbraInside(self)}catch(e){}';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={bricolage.variable}>
      <body data-design-direction="29378ec1" className="font-body bg-umbra-void text-text-1 antialiased">
        <script dangerouslySetInnerHTML={{ __html: INSIDE_VIEW }} />
        <script dangerouslySetInnerHTML={{ __html: RECOVER }} />
        <template dangerouslySetInnerHTML={{ __html: DESIGN_CONTRACT }} />
        <ThemeProvider>
          <AuthProvider>
            <MotionProvider>
              <div className="relative z-10 min-h-screen"><PageSlot>{children}</PageSlot></div>
            </MotionProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
