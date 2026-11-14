import type { PublicProfile } from '~/types'

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/

/**
 * Inyecta un <style> con los colores del perfil (texto/botones/fondo), si eligió alguno,
 * sobreescribiendo las variables --brand-* de main.css. Corre en SSR, así que el HTML ya
 * sale coloreado — sin flash del color por defecto. Se revalida aquí el formato hex aunque
 * el backend ya lo valida al guardar, porque este valor se inyecta directo en un bloque CSS.
 */
export function useProfileTheme(profile: PublicProfile) {
  const vars: string[] = []

  if (profile.color_texto && HEX_COLOR.test(profile.color_texto)) {
    vars.push(`--brand-text: ${profile.color_texto};`)
  }
  if (profile.color_fondo && HEX_COLOR.test(profile.color_fondo)) {
    vars.push(`--brand-bg: ${profile.color_fondo};`)
  }
  if (profile.color_boton && HEX_COLOR.test(profile.color_boton)) {
    const c = profile.color_boton
    vars.push(`--brand-button: ${c};`)
    vars.push(`--brand-accent: ${c};`)
    vars.push(`--brand-accent-deep: color-mix(in srgb, ${c} 80%, black);`)
    vars.push(`--brand-accent-soft: color-mix(in srgb, ${c} 12%, white);`)
  }

  if (!vars.length) return

  useHead({
    style: [{ innerHTML: `:root { ${vars.join(' ')} }` }],
  })
}
