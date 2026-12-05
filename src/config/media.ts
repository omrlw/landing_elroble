import { getEntry, type CollectionEntry, type CollectionKey } from 'astro:content';

export async function getMediaSection<C extends CollectionKey>(
  collection: C,
  id: string,
): Promise<CollectionEntry<C>['data']> {
  const entry = await getEntry(collection, id);
  if (!entry) {
    throw new Error(`No se encontró la configuración de imágenes "${collection}/${id}".`);
  }
  return entry.data;
}
