import { business } from './business';

export const homeSeo = {
  title: `${business.name} | ${business.serviceName} en ${business.address.city}`,
  description: 'Centro de día en Vallecito, Arequipa, con talleres de memoria, movimiento y compañía para personas mayores. Agenda una visita a El Roble.',
  language: 'es-PE',
  imageAlt: 'Entrada de El Roble con un sendero entre jardines',
};

export function homeStructuredData(canonical: URL, image: string) {
  const localBusiness = { '@id': new URL('#el-roble', canonical).href };
  const website = { '@id': new URL('#sitio-web', canonical).href };
  const service = { '@id': new URL('#centro-de-dia', canonical).href };
  const { address, hours } = business;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LocalBusiness',
        ...localBusiness,
        name: business.name,
        legalName: business.legalName,
        url: canonical.href,
        description: homeSeo.description,
        image,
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
        url: canonical.href,
        publisher: localBusiness,
        inLanguage: homeSeo.language,
      },
      {
        '@type': 'WebPage',
        '@id': new URL('#pagina', canonical).href,
        url: canonical.href,
        name: homeSeo.title,
        description: homeSeo.description,
        inLanguage: homeSeo.language,
        isPartOf: website,
        about: localBusiness,
        mainEntity: service,
      },
    ],
  };
}
