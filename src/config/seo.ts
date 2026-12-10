import { business } from './business';

export const language = 'es-PE';

export const pages = {
  home: {
    path: '/',
    title: `${business.alternateName} | Centro de día en ${business.address.city}`,
    description: 'Centro de día para adultos mayores en Vallecito, Arequipa. Talleres de memoria, movimiento y compañía por las mañanas. Agenda una visita a El Roble.',
  },
  program: {
    path: '/programa-de-actividades/',
    title: 'Actividades para adultos mayores en Arequipa | El Roble',
    heading: 'Actividades para adultos mayores en Arequipa',
    description: 'Conoce una mañana en El Roble, en Vallecito. Talleres de memoria, arte, movimiento suave y actividades en grupo en nuestro centro de día.',
  },
  guide: {
    path: '/guias/centro-de-dia-o-casa-de-reposo/',
    title: 'Centro de día o casa de reposo en Arequipa | El Roble',
    heading: '¿Centro de día o casa de reposo en Arequipa?',
    description: 'Compara un centro de día, una casa de reposo y el apoyo a domicilio. Revisa el horario, el tipo de acompañamiento y qué preguntar antes de decidir.',
  },
} as const;

export type PageKey = keyof typeof pages;

export function pageStructuredData(page: PageKey, canonical: URL, image: string) {
  const home = new URL(pages.home.path, canonical);
  const localBusiness = { '@id': new URL('#el-roble', home).href };
  const website = { '@id': new URL('#sitio-web', home).href };
  const service = { '@id': new URL('#centro-de-dia', home).href };
  const webPage = { '@id': new URL('#pagina', canonical).href };
  const article = { '@id': new URL('#articulo', canonical).href };
  const { title, description } = pages[page];
  const { address, hours } = business;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LocalBusiness',
        ...localBusiness,
        name: business.name,
        alternateName: business.alternateName,
        legalName: business.legalName,
        url: home.href,
        description: pages.home.description,
        ...(page === 'home' ? { image } : {}),
        telephone: business.telephone,
        email: business.email,
        address: {
          '@type': 'PostalAddress',
          streetAddress: `${address.street}, ${address.neighborhood}`,
          addressLocality: address.city,
          addressRegion: address.region,
          addressCountry: address.country,
        },
        openingHoursSpecification: {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: hours.days.map((day) => `https://schema.org/${day}`),
          opens: hours.opens,
          closes: hours.closes,
        },
        hasMap: business.mapUrl,
        sameAs: Object.values(business.socialProfiles),
      },
      {
        '@type': 'Service',
        ...service,
        name: business.serviceName,
        serviceType: 'Centro de Atención de Día',
        description: business.serviceDescription,
        provider: localBusiness,
      },
      {
        '@type': 'WebSite',
        ...website,
        name: business.name,
        url: home.href,
        publisher: localBusiness,
        inLanguage: language,
      },
      {
        '@type': 'WebPage',
        ...webPage,
        url: canonical.href,
        name: title,
        description,
        inLanguage: language,
        isPartOf: website,
        about: localBusiness,
        mainEntity: page === 'guide' ? article : service,
      },
      ...(page === 'guide' ? [{
        '@type': 'Article',
        ...article,
        headline: pages.guide.heading,
        description,
        image,
        inLanguage: language,
        author: localBusiness,
        publisher: localBusiness,
        mainEntityOfPage: webPage,
      }] : []),
    ],
  };
}
