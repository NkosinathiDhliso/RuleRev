import { SITE } from './site';

export function organizationLD() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE.name,
    legalName: SITE.legalName,
    url: SITE.url,
    logo: `${SITE.url}/brand/rulerev-logo.png`,
    description: SITE.positioning,
    founder: personLD(),
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Midrand',
      addressRegion: 'Gauteng',
      addressCountry: 'ZA',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      email: SITE.founder.email,
      areaServed: 'ZA',
      availableLanguage: ['en'],
    },
  };
}

export function professionalServiceLD() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: SITE.name,
    url: SITE.url,
    description: SITE.positioning,
    areaServed: { '@type': 'Country', name: 'South Africa' },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Midrand',
      addressRegion: 'Gauteng',
      addressCountry: 'ZA',
    },
    email: SITE.founder.email,
    openingHours: 'Mo-Fr 09:00-17:00',
  };
}

export function personLD() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: SITE.founder.name,
    jobTitle: SITE.founder.title,
    url: `${SITE.url}/about`,
    sameAs: [SITE.founder.linkedin],
    worksFor: { '@type': 'Organization', name: SITE.name, url: SITE.url },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Midrand',
      addressRegion: 'Gauteng',
      addressCountry: 'ZA',
    },
  };
}

export function serviceLD(args: { name: string; url: string; description: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: args.name,
    description: args.description,
    url: args.url,
    provider: { '@type': 'Organization', name: SITE.name, url: SITE.url },
    areaServed: { '@type': 'Country', name: 'South Africa' },
  };
}

export function JsonLd({ data }: { data: object | object[] }) {
  const items = Array.isArray(data) ? data : [data];
  return (
    <>
      {items.map((d, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(d) }}
        />
      ))}
    </>
  );
}
