<script setup lang="ts">
import type { PublicServicio } from '~/types'

const route = useRoute()
const config = useRuntimeConfig()
const slug = route.params.slug as string
const servicioId = route.params.id as string
const booking = usePublicBooking()

const { data: profileRes } = await useAsyncData(`servicio-profile-${slug}`, () =>
  booking.getProfile(slug).catch(() => null)
)
const profile = computed(() => profileRes.value?.data ?? null)

if (!profile.value) {
  throw createError({ statusCode: 404, statusMessage: 'No encontramos este negocio' })
}

useProfileTheme(profile.value)

const { data: detalleRes } = await useAsyncData(`servicio-detalle-${profile.value.id}-${servicioId}`, async () => {
  const [servs, profs, profesionalesDelServicio] = await Promise.all([
    booking.getServicios(profile.value!.id),
    booking.getProfesionales(profile.value!.id),
    booking.getProfesionalesDelServicio(profile.value!.id, servicioId),
  ])
  return {
    servicio: (servs.data ?? []).find(s => s.id === servicioId) ?? null,
    profesionalesCompletos: profs.data ?? [],
    recargosPorProfesional: Object.fromEntries((profesionalesDelServicio.data ?? []).map(p => [p.profesional_id, p.recargo_porcentaje])),
    profesionalIds: (profesionalesDelServicio.data ?? []).map(p => p.profesional_id),
  }
}).catch(() => null)

const servicio = computed(() => detalleRes.value?.servicio ?? null)

if (!servicio.value) {
  throw createError({ statusCode: 404, statusMessage: 'No encontramos este servicio' })
}

const profesionalesDelServicio = computed(() => {
  const ids = detalleRes.value?.profesionalIds ?? []
  return (detalleRes.value?.profesionalesCompletos ?? []).filter(p => ids.includes(p.id))
})

function precioConProfesional(profesionalId: string): number {
  return precioConRecargoProfesional(servicio.value!.sale_price, detalleRes.value?.recargosPorProfesional?.[profesionalId])
}

const galeria = computed(() => imagenesServicio(servicio.value!))
const fotoActiva = ref(0)
watch(galeria, () => { fotoActiva.value = 0 })

const canonicalUrl = `${config.public.siteUrl}/${slug}/servicio/${servicioId}`

useSeoMeta({
  title: `${servicio.value.name} — ${profile.value.name}`,
  description: servicio.value.description || `Agenda ${servicio.value.name} en ${profile.value.name}.`,
  ogTitle: `${servicio.value.name} — ${profile.value.name}`,
  ogDescription: servicio.value.description || undefined,
  ogImage: galeria.value[0] || profile.value.logo_url || undefined,
  twitterCard: 'summary_large_image',
})
useHead({ link: [{ rel: 'canonical', href: canonicalUrl }] })

function iniciales(nombre: string) {
  return nombre.trim().slice(0, 2).toUpperCase()
}

const modalAbierto = ref(false)
const profesionalIdInicial = ref<string | undefined>(undefined)

function agendar(profesionalId?: string) {
  profesionalIdInicial.value = profesionalId
  modalAbierto.value = true
}

const volviendoDePayphone = route.query.pago === 'ok'
</script>

<template>
  <div class="navbar">
    <div class="container">
      <span class="brand">Clichín</span>
    </div>
  </div>
  <main class="container">
    <NuxtLink :to="`/${slug}`" class="btn btn-back">← {{ profile.name }}</NuxtLink>

    <div v-if="volviendoDePayphone" class="card" style="background: var(--green-50); color: var(--green-600); margin-top: 12px;">
      Tu pago fue procesado. {{ profile.name }} confirmará tu cita en breve.
    </div>

    <template v-if="galeria.length">
      <div class="gallery-main">
        <video v-if="fotoActiva === galeria.length && servicio.video_url" :src="servicio.video_url" controls class="gallery-media" />
        <img v-else :src="galeria[fotoActiva]" :alt="servicio.name" class="gallery-media">
      </div>
      <div v-if="galeria.length > 1 || servicio.video_url" class="gallery-thumbs">
        <button
          v-for="(img, i) in galeria" :key="img" type="button" class="gallery-thumb-btn"
          :class="{ selected: fotoActiva === i }" @click="fotoActiva = i"
        >
          <img :src="img" :alt="`${servicio.name} ${i + 1}`">
        </button>
        <button
          v-if="servicio.video_url" type="button" class="gallery-thumb-btn gallery-thumb-video"
          :class="{ selected: fotoActiva === galeria.length }" @click="fotoActiva = galeria.length"
        >
          ▶
        </button>
      </div>
    </template>

    <h1 style="margin-top: 20px;">{{ servicio.name }}</h1>
    <p class="service-sub" style="margin-top: 4px;">
      ${{ servicio.sale_price.toFixed(2) }}<template v-if="servicio.duracion_minutos"> · {{ servicio.duracion_minutos }} min</template>
    </p>
    <p v-if="servicio.description" class="card" style="margin-top: 16px;">{{ servicio.description }}</p>

    <button type="button" class="btn btn-primary" style="margin-top: 20px; width: 100%;" @click="agendar()">
      Agendar
    </button>

    <template v-if="profesionalesDelServicio.length">
      <h2 style="margin-top: 32px;">¿Con quién quieres agendar?</h2>
      <div class="pro-list">
        <div v-for="p in profesionalesDelServicio" :key="p.id" class="pro-row">
          <NuxtLink :to="`/${slug}/profesional/${p.id}`" class="pro-row-link">
            <img v-if="p.foto_url" :src="p.foto_url" :alt="p.nombre" class="pro-row-photo">
            <div v-else class="pro-row-photo staff-photo-placeholder">{{ iniciales(p.nombre) }}</div>
            <div class="service-info">
              <p class="service-name">{{ p.nombre }}</p>
              <p v-if="precioConProfesional(p.id) !== servicio.sale_price" class="service-sub">
                ${{ precioConProfesional(p.id).toFixed(2) }}
              </p>
            </div>
          </NuxtLink>
          <button type="button" class="btn btn-outline service-btn" @click="agendar(p.id)">
            Agendar
          </button>
        </div>
      </div>
    </template>
  </main>

  <BookingModal
    v-if="modalAbierto" :profile="profile" :servicio="servicio"
    :profesional-id-inicial="profesionalIdInicial" @close="modalAbierto = false"
  />
</template>
