import type { PublicServicio } from '~/types'

/** Imágenes cargadas de un servicio, en orden, sin los slots vacíos (todas son opcionales). */
export function imagenesServicio(s: PublicServicio): string[] {
  return [s.image_principal, s.image_2, s.image_3, s.image_4].filter((url): url is string => !!url)
}
