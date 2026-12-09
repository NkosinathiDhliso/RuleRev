import { ImageResponse } from 'next/og';
import { SITE } from '@/lib/site';

export const runtime = 'edge';

export function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const title = searchParams.get('title') ?? SITE.positioning;
  const logo = new URL('/brand/rulerev-logo.png', req.url).toString();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: '#ffffff',
          color: '#1f3d5c',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={88} height={88} alt="" />
          <div style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-0.01em' }}>{SITE.name}</div>
        </div>
        <div
          style={{
            fontSize: 64,
            fontWeight: 500,
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
            maxWidth: 1000,
            color: '#0a0a0a',
          }}
        >
          {title}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 22 }}>
          <div>rulerev.com</div>
          <div style={{ width: 160, height: 8, background: 'linear-gradient(90deg, #1f3d5c, #2bb3b1)' }} />
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
