/**
 * Precio real de un servicio cuando se agenda con un profesional que tiene un recargo
 * configurado (ej. un estilista senior cobra 20% más) — mismo cálculo que
 * PrecioServicioResolver::aplicarRecargo en professionalis/backend, así el precio mostrado
 * acá siempre coincide con el que se cobra y el que termina en la factura.
 */
export function precioConRecargoProfesional(base: number, recargoPorcentaje: number | null | undefined): number {
  if (!recargoPorcentaje) return base
  return base * (1 + recargoPorcentaje / 100)
}
