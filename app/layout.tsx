import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque } from 'next/font/google';
import { AuthProvider } from '@/lib/providers/auth-context';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { ThemeProvider } from '@/lib/providers/theme';
import './globals.css';
import './art-motion.css';
import './reading-experience.css';
import './notebook.css';
import './workspace.css';
import './writing.css';
import './conversation.css';
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], weight: 'variable', axes: ['opsz'], variable: '--font-bricolage', display: 'swap' });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
const SITE_NAME = 'Umbra';
const SITE_TAGLINE = 'Tu cabeza, en palabras.';
const SITE_DESCRIPTION =
  'Respondé preguntas sobre tus decisiones y hábitos. Recibí una lectura de tus respuestas y actividades para probar en tu día. Este prototipo académico usa IA y no es terapia.';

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
THESIS: Reading, writing and small activities at the reader's pace.
OWN-WORLD: Original upright monoline lettering, moon above an open book, ink engravings and Bricolage Grotesque.
STORY: Answer, check the source, read or reflect, try a step and keep a personal copy. Synthetic examples stay identified.
FIRST VIEWPORT: One task per screen with persistent controls, a facing illustration on wide screens and a compact header on phones.
FORM: Black, white and paper. Animated water and sky suspend offscreen or on request. The reader supports night mode, reduced motion and keyboard navigation.
FINISH: Check touch, keyboard, reduced motion, responsive layouts, full A4 content and provenance before release.
-->`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={bricolage.variable}>
      <body data-design-direction="29378ec1" className="font-body bg-umbra-void text-text-1 antialiased">
        <template dangerouslySetInnerHTML={{ __html: DESIGN_CONTRACT }} />
        <ThemeProvider>
          <AuthProvider>
            <MotionProvider>
              <div className="relative z-10 min-h-screen">{children}</div>
            </MotionProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
