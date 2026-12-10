const formatTime = new Intl.DateTimeFormat('es-PE', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'UTC',
});

const hours = {
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  opens: '09:00',
  closes: '13:00',
} as const;

function displayTime(time: string) {
  return formatTime.format(new Date(`2000-01-01T${time}:00Z`)).replace(/\u00a0/g, ' ');
}

export const business = {
  name: 'El Roble',
  alternateName: 'Centro Geriátrico El Roble',
  legalName: 'Centro Geronto Geriátrico El Roble S.A.C.',
  serviceName: 'Centro de día para adultos mayores',
  serviceDescription: 'Acompañamiento durante la mañana con actividades de memoria, movimiento, talleres y convivencia. Al finalizar la jornada, cada persona vuelve a casa.',
  foundedYear: 2009,
  telephone: '+51960229170',
  email: 'info@elroblecentrogeriatrico.com',
  address: {
    street: 'Pasaje O’Higgins 218',
    neighborhood: 'Vallecito',
    city: 'Arequipa',
    region: 'Arequipa',
    country: 'PE',
  },
  hours,
  schedule: `De lunes a viernes, de ${displayTime(hours.opens)} a ${displayTime(hours.closes)}`,
  mapUrl: 'https://maps.app.goo.gl/32V5CJt1QathHEVv6',
  accreditationUrl: 'https://cdn.www.gob.pe/uploads/document/file/6156074/5433196-ceapam-acreditados-a-setiembre-de-2026.pdf#page=3',
  socialProfiles: {
    tiktok: 'https://www.tiktok.com/@elroble2026',
  },
} as const;

function whatsappLink(message: string) {
  const url = new URL(`https://wa.me/${business.telephone.slice(1)}`);
  url.searchParams.set('text', message);
  return url.href;
}

export const whatsappUrl = whatsappLink('Hola, me gustaría agendar una visita a El Roble.');
export const firstVisitUrl = whatsappLink('Hola, me gustaría agendar mi primera visita a El Roble.');
export const phoneUrl = `tel:${business.telephone}`;
export const phoneLabel = business.telephone.replace(/^(\+51)(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3 $4');
export const emailUrl = `mailto:${business.email}`;
