import type { Metadata, Viewport } from 'next';
import { Public_Sans, Source_Serif_4 } from 'next/font/google';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ConsentBanner } from '@/components/ConsentBanner';
import { Animator } from '@/components/Animator';
import { ManoProvider, ManoSite } from '@/components/mano/ManoProvider';
import { Mano } from '@/components/mano/Mano';
import { JsonLd, organizationLD, professionalServiceLD, personLD } from '@/lib/jsonld';
import { SITE, HOME_TITLE, HOME_DESCRIPTION } from '@/lib/site';
import './globals.css';

// Public Sans for interface chrome, Source Serif 4 for headings and prose.
// Inter and Instrument Serif were removed deliberately: both are named AI
// defaults, and Instrument Serif is the current display reflex. A real weight
// range is loaded so the type scale has actual steps to work with.
const sans = Public_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans-loaded',
  weight: ['400', '500', '600', '700'],
});

const serif = Source_Serif_4({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-serif-loaded',
  weight: ['400', '600', '700'],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: HOME_TITLE,
    template: `%s - ${SITE.name}`,
  },
  description: HOME_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_ZA',
    url: SITE.url,
    siteName: SITE.name,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: ['/og'],
  },
  twitter: {
    card: 'summary_large_image',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: ['/og'],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <a
          href="#main"
          style={{
            position: 'absolute',
            left: '-9999px',
            top: 'auto',
            width: 1,
            height: 1,
            overflow: 'hidden',
          }}
        >
          Skip to content
        </a>
        <JsonLd data={[organizationLD(), professionalServiceLD(), personLD()]} />
        <ManoProvider>
          <Header />
          <ManoSite>
            <main id="main">{children}</main>
            <Footer />
          </ManoSite>
          <Mano />
        </ManoProvider>
        <ConsentBanner />
        <Animator />
      </body>
    </html>
  );
}
