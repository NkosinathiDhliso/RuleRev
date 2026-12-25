'use client';

import { useRouter } from 'next/navigation';
import { ManoProvider } from '@rulerev/mano/react';

/** Connects the Mano library to this site's router and storage key. */
export function ManoRoot({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <ManoProvider endpoint="/api/mano" storageKey="rulerev:mano" navigate={(href) => router.push(href)}>
      {children}
    </ManoProvider>
  );
}
