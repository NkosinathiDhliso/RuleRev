import type { Metadata } from 'next';

// Retired page, kept reachable by direct link only. Hidden from search
// engines since the December 2026 repositioning; not in the nav or sitemap.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function RetiredLayout({ children }: { children: React.ReactNode }) {
  return children;
}
