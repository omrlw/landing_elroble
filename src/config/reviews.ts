// 10 reseñas de familias seleccionadas y confirmadas por el centro el 24 de septiembre de 2026.
export type ReviewSurface = 'reading' | 'featured' | 'forest';
export type ReviewWidth = 'compact' | 'standard' | 'wide';
export interface Review {
  name: string;
  rating: 4 | 5;
  quote: string;
  /** Position in the five-column avatar sheet, counted from the top left. */
  avatar: number;
  surface: ReviewSurface;
  width: ReviewWidth;
  offset: number;
}

export const reviews: readonly Review[] = [
  {
    name: 'Carmen Rosa Quispe',
    rating: 5,
    avatar: 0,
    surface: 'reading',
    width: 'standard',
    offset: -10,
    quote: 'Ver el cariño con el que atienden a mi mamá me devolvió la paz. Siempre la encuentro limpia, peinadita y de buen ánimo.',
  },
  {
    name: 'Patricia Zúñiga Huanca',
    rating: 5,
    avatar: 1,
    surface: 'featured',
    width: 'standard',
    offset: 14,
    quote: 'Cuidan mucho la dignidad de los residentes: siempre los ves conversando o haciendo dinámicas. Nos dieron confianza desde la primera visita.',
  },
  {
    name: 'Jorge Luis Paredes',
    rating: 5,
    avatar: 2,
    surface: 'forest',
    width: 'standard',
    offset: -12,
    quote: 'El médico siempre nos mantiene informados de sus controles y medicinas. Da mucha tranquilidad saber a mi papá en buenas manos.',
  },
  {
    name: 'Víctor Raúl Guillén',
    rating: 5,
    avatar: 3,
    surface: 'reading',
    width: 'wide',
    offset: 10,
    quote: 'Mi papá tiene problemas de memoria y a veces se desorienta o se pone ansioso. En casa ya no sabíamos cómo manejarlo, pero las licenciadas de aquí tienen una paciencia de oro. Jamás le levantan la voz, le siguen la conversación con cariño y lo calman rápido. Saber que lo tratan con tanta ternura me da un respiro enorme.',
  },
  {
    name: 'Marco Antonio Flores',
    rating: 5,
    avatar: 4,
    surface: 'forest',
    width: 'compact',
    offset: -14,
    quote: 'Se nota la vocación y el respeto hacia el adulto mayor. Eso no se paga con nada.',
  },
  {
    name: 'Fiorella Vizcarra',
    rating: 5,
    avatar: 5,
    surface: 'featured',
    width: 'wide',
    offset: 12,
    quote: 'Por temas laborales paso casi todo el día fuera y me dolía dejar a mi mamá tantas horas sola. Lo que más valoro es que cuando estoy con la angustia en el trabajo, me mandan fotitos o mensajes avisándome que ya almorzó bien o que está sentadita tomando su sol de la mañana. Esos detalles no tienen precio.',
  },
  {
    name: 'Rosa María Valdivia',
    rating: 5,
    avatar: 6,
    surface: 'reading',
    width: 'standard',
    offset: -8,
    quote: 'El avance de mi papá fue muy notorio gracias a las terapias físicas. Las instalaciones siempre están limpias y se sienten acogedoras.',
  },
  {
    name: 'Gladys Bustamante',
    rating: 5,
    avatar: 7,
    surface: 'forest',
    width: 'wide',
    offset: 14,
    quote: 'El mes pasado le festejamos el cumpleaños a mi mami en el jardincito y nos dieron todas las facilidades para llevar una tortita y cantar con los demás residentes. Se nota que no es un lugar frío ni parece hospital; se siente como una casa grande. Mi mamá siempre me dice que la señorita del turno tarde la engríe bastante.',
  },
  {
    name: 'Hernán Huamán',
    rating: 5,
    avatar: 8,
    surface: 'reading',
    width: 'standard',
    offset: -10,
    quote: 'Desde que ingresó, mi mamita recuperó el ánimo. Tiene compañía y las técnicas de enfermería la tratan como a su propia abuelita.',
  },
  {
    name: 'Julio César Ticona',
    rating: 4,
    avatar: 9,
    surface: 'forest',
    width: 'wide',
    offset: 10,
    quote: 'Al comienzo mi abuelo no quería saber nada de quedarse, estaba renegón porque decía que él se bastaba solo. Pero los chicos del turno supieron ganárselo con calma, sentándose a charlar de sus tiempos. La comida es casera, suave y pensada en su digestión. Fue un cambio muy positivo para toda la familia.',
  },
];
