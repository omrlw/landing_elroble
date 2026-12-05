import { defineCollection, type ImageFunction } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const focalPointValues = [
  'auto',
  'center',
  'top',
  'bottom',
  'left',
  'right',
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
] as const;

const focalPointSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? 'auto' : value ?? 'auto'),
  z.enum(focalPointValues),
);

const altSchema = z
  .string()
  .trim()
  .min(5, 'Escribe un texto alternativo descriptivo para SEO (mínimo 5 caracteres).')
  .max(180, 'El texto alternativo debe tener como máximo 180 caracteres.');

const normalizeAssetPath = (value: string) => {
  const trimmed = value.trim();
  if (trimmed.startsWith('/src/assets/')) {
    return `../../assets/${trimmed.slice('/src/assets/'.length)}`;
  }
  if (trimmed.startsWith('src/assets/')) {
    return `../../assets/${trimmed.slice('src/assets/'.length)}`;
  }
  return trimmed;
};

const cmsImage = (image: ImageFunction) =>
  z.preprocess(
    (value) => (typeof value === 'string' ? normalizeAssetPath(value) : value),
    image(),
  );

const optionalCmsImage = (image: ImageFunction) =>
  z.preprocess(
    (value) => {
      if (value == null) return undefined;
      if (typeof value === 'string') {
        const trimmed = value.trim();
        return trimmed === '' ? undefined : normalizeAssetPath(trimmed);
      }
      return value;
    },
    image().optional(),
  );

const photoSlot = (image: ImageFunction) =>
  z.object({
    image: cmsImage(image),
    alt: altSchema,
    focalPoint: focalPointSchema,
  });

const responsivePhotoSlot = (image: ImageFunction) =>
  z.object({
    image: cmsImage(image),
    mobileImage: optionalCmsImage(image),
    alt: altSchema,
    focalPoint: focalPointSchema,
  });

const decorativePhotoSlot = (image: ImageFunction) =>
  z.object({
    image: cmsImage(image),
    focalPoint: focalPointSchema,
  });

const socialImageSlot = (image: ImageFunction) =>
  z.object({
    image: cmsImage(image),
    alt: altSchema,
  });

const trustGroup = (image: ImageFunction) =>
  z.object({
    photo1: photoSlot(image),
    photo2: photoSlot(image),
    photo3: photoSlot(image),
    photo4: photoSlot(image),
  });

const dayActivity = (image: ImageFunction) =>
  z.object({
    photo: photoSlot(image),
    preview: decorativePhotoSlot(image),
  });

const mediaSeo = defineCollection({
  loader: glob({ pattern: 'seo.json', base: './src/content/media' }),
  schema: ({ image }) =>
    z.object({
      ogImage: socialImageSlot(image),
    }),
});

const mediaHero = defineCollection({
  loader: glob({ pattern: 'hero.json', base: './src/content/media' }),
  schema: ({ image }) =>
    z.object({
      opening: responsivePhotoSlot(image),
      sharedActivity: responsivePhotoSlot(image),
      room: responsivePhotoSlot(image),
      workshop: responsivePhotoSlot(image),
    }),
});

const mediaStory = defineCollection({
  loader: glob({ pattern: 'story.json', base: './src/content/media' }),
  schema: ({ image }) =>
    z.object({
      hands: photoSlot(image),
      handsDetail: decorativePhotoSlot(image),
      garden: photoSlot(image),
      bingo: photoSlot(image),
    }),
});

const mediaDay = defineCollection({
  loader: glob({ pattern: 'day.json', base: './src/content/media' }),
  schema: ({ image }) =>
    z.object({
      memory: dayActivity(image),
      movement: dayActivity(image),
      art: dayActivity(image),
      facilityTable: photoSlot(image),
      facilityGarden: photoSlot(image),
    }),
});

const mediaTrust = defineCollection({
  loader: glob({ pattern: 'trust.json', base: './src/content/media' }),
  schema: ({ image }) =>
    z.object({
      knowPerson: trustGroup(image),
      team: trustGroup(image),
      family: trustGroup(image),
    }),
});

const mediaApproach = defineCollection({
  loader: glob({ pattern: 'approach.json', base: './src/content/media' }),
  schema: ({ image }) =>
    z.object({
      portrait: responsivePhotoSlot(image),
      detail: photoSlot(image),
    }),
});

const mediaProgram = defineCollection({
  loader: glob({ pattern: 'program.json', base: './src/content/media' }),
  schema: ({ image }) =>
    z.object({
      cognitive: photoSlot(image),
      reminiscence: photoSlot(image),
      group: photoSlot(image),
      support: photoSlot(image),
      integral: photoSlot(image),
    }),
});

const mediaTour = defineCollection({
  loader: glob({ pattern: 'tour.json', base: './src/content/media' }),
  schema: ({ image }) =>
    z.object({
      entrance: responsivePhotoSlot(image),
      ramp: responsivePhotoSlot(image),
      activities: responsivePhotoSlot(image),
      details: responsivePhotoSlot(image),
    }),
});

const mediaCommunity = defineCollection({
  loader: glob({ pattern: 'community.json', base: './src/content/media' }),
  schema: ({ image }) =>
    z.object({
      poster1: photoSlot(image),
      poster2: photoSlot(image),
      poster3: photoSlot(image),
      poster4: photoSlot(image),
    }),
});

export const collections = {
  mediaSeo,
  mediaHero,
  mediaStory,
  mediaDay,
  mediaTrust,
  mediaApproach,
  mediaProgram,
  mediaTour,
  mediaCommunity,
};
