<script setup>
import CtaLink from '../components/common/CtaLink.vue'
import { ArrowUpRight } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { useReveal } from '../composables/useReveal'

const { tm } = useI18n()

useReveal()

/**
 * Découpe un message écrit « Titre — texte ».
 *
 * Les phases d'adoption, les dix préconisations et les quatre niveaux de
 * Kirkpatrick portent chacun un intitulé et son explication. Deux clés de
 * traduction par idée — un `_title` et un `_desc` — se seraient désalignées au
 * premier ajout, et une liste d'objets dans les locales ne passe pas le
 * contrôle de `check-locales.js` aussi lisiblement qu'une liste de chaînes.
 * Un seul message par idée, découpé ici sur le premier « - » (trait d'union
 * entouré d'espaces), absent des intitulés.
 *
 * Sans séparateur, tout le message est rendu comme corps de texte : une
 * préconisation sans intitulé reste affichée, elle n'est simplement pas mise
 * en exergue.
 */
const parts = (message) => {
  const at = message.indexOf(' - ')
  return at === -1
    ? { title: '', body: message }
    : { title: message.slice(0, at), body: message.slice(at + 3) }
}

// Les trois familles de leviers et les deux familles de freins : même gabarit,
// listes différentes. Les clés évitent de répéter le balisage cinq fois.
const leverGroups = ['strategic', 'pedago', 'human']
const brakeGroups = ['individual', 'org']
</script>

<template>
  <div class="relative z-10">
    <!-- En-tête -->
    <section class="max-w-3xl mx-auto px-6 pt-16 pb-14 md:pt-24">
      <p class="tag-stamp text-ink mb-8">{{ $t('memoire.eyebrow') }}</p>

      <h1 class="h-hero text-ink mb-5">
        {{ $t('memoire.title') }}
      </h1>
      <p class="text-lg text-ink-muted leading-relaxed mb-4">
        {{ $t('memoire.subtitle') }}
      </p>
      <p class="text-sm text-ink-muted">{{ $t('memoire.meta') }}</p>

      <!-- La problématique porte l'angle du travail mieux que n'importe quel
           résumé : elle est citée telle qu'elle a été soutenue. -->
      <blockquote class="mt-10 pl-5 border-l-2 border-accent">
        <p class="text-sm font-semibold text-accent mb-2">{{ $t('memoire.question_label') }}</p>
        <p class="text-ink italic leading-relaxed">{{ $t('memoire.question') }}</p>
      </blockquote>
    </section>

    <!-- Pourquoi ce sujet -->
    <section class="bg-surface-2 border-y border-line-soft">
      <div class="reveal max-w-3xl mx-auto px-6 py-16 md:py-20">
        <h2 class="h-doc text-ink mb-5">{{ $t('memoire.why_label') }}</h2>
        <div class="space-y-5">
          <p v-for="(para, i) in tm('memoire.why')" :key="i" class="text-ink-muted leading-relaxed">
            {{ para }}
          </p>
        </div>
      </div>
    </section>

    <!-- Méthode -->
    <section class="max-w-3xl mx-auto px-6 py-16 md:py-20">
      <div class="reveal">
        <h2 class="h-doc text-ink mb-5">{{ $t('memoire.method_label') }}</h2>
        <p class="text-ink-muted leading-relaxed mb-8">{{ $t('memoire.method') }}</p>

        <ul class="space-y-3 mb-8">
          <li
            v-for="(item, i) in tm('memoire.method_points')"
            :key="i"
            class="flex gap-3 text-ink-muted leading-relaxed"
          >
            <span class="text-accent shrink-0" aria-hidden="true">-</span>
            <span>{{ item }}</span>
          </li>
        </ul>

        <!-- Le terrain est documenté sur la page Réalisations : l'étude de cas
             dit ce qui a été construit, cette page dit ce qui a été appris. -->
        <RouterLink
          to="/projects#aidy"
          class="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline underline-offset-4"
        >
          {{ $t('memoire.aidy_link') }}
          <ArrowUpRight class="w-4 h-4" aria-hidden="true" />
        </RouterLink>
      </div>
    </section>

    <!-- Les trois phases observées -->
    <section class="bg-surface-2 border-y border-line-soft">
      <div class="max-w-5xl mx-auto px-6 py-16 md:py-20">
        <h2 class="reveal h-section text-ink mb-12 max-w-2xl">
          {{ $t('memoire.phases_label') }}
        </h2>

        <ol class="grid md:grid-cols-3 gap-6">
          <li
            v-for="(phase, i) in tm('memoire.phases')"
            :key="i"
            class="reveal card-punch bg-surface p-7"
          >
            <p class="index-num text-3xl mb-4" aria-hidden="true">0{{ i + 1 }}</p>
            <h3 class="text-lg text-ink mb-3 leading-snug">{{ parts(phase).title }}</h3>
            <p class="text-sm text-ink-muted leading-relaxed">{{ parts(phase).body }}</p>
          </li>
        </ol>

        <p
          class="reveal mt-10 max-w-3xl text-sm text-ink leading-relaxed border-l-2 border-accent pl-5"
        >
          {{ $t('memoire.phases_note') }}
        </p>
      </div>
    </section>

    <!-- Leviers -->
    <section class="max-w-6xl mx-auto px-6 py-16 md:py-20">
      <h2 class="reveal h-section text-ink mb-12 max-w-2xl">{{ $t('memoire.levers_label') }}</h2>

      <div class="grid md:grid-cols-3 gap-10">
        <div v-for="group in leverGroups" :key="group" class="reveal">
          <h3 class="text-sm font-semibold text-accent mb-4 pb-3 border-b border-line-soft">
            {{ $t(`memoire.levers_${group}_label`) }}
          </h3>
          <ul class="space-y-3">
            <li
              v-for="(item, i) in tm(`memoire.levers_${group}`)"
              :key="i"
              class="flex gap-3 text-sm text-ink-muted leading-relaxed"
            >
              <span class="text-accent shrink-0" aria-hidden="true">-</span>
              <span>{{ item }}</span>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- Freins -->
    <section class="bg-surface-2 border-y border-line-soft">
      <div class="max-w-6xl mx-auto px-6 py-16 md:py-20">
        <h2 class="reveal h-section text-ink mb-12 max-w-2xl">{{ $t('memoire.brakes_label') }}</h2>

        <div class="grid md:grid-cols-2 gap-10 mb-12">
          <div v-for="group in brakeGroups" :key="group" class="reveal">
            <h3 class="text-sm font-semibold text-accent mb-4 pb-3 border-b border-line-soft">
              {{ $t(`memoire.brakes_${group}_label`) }}
            </h3>
            <ul class="space-y-3">
              <li
                v-for="(item, i) in tm(`memoire.brakes_${group}`)"
                :key="i"
                class="flex gap-3 text-sm text-ink-muted leading-relaxed"
              >
                <span class="text-accent shrink-0" aria-hidden="true">-</span>
                <span>{{ item }}</span>
              </li>
            </ul>
          </div>
        </div>

        <!-- Le résultat de terrain, séparé des constats de la littérature :
             c'est celui qui n'était pas attendu. -->
        <p class="reveal max-w-3xl text-ink leading-relaxed border-l-2 border-accent pl-5">
          {{ $t('memoire.brakes_field') }}
        </p>
      </div>
    </section>

    <!-- Dix préconisations -->
    <section class="max-w-4xl mx-auto px-6 py-16 md:py-20">
      <div class="reveal mb-12 max-w-2xl">
        <h2 class="h-section text-ink mb-4">{{ $t('memoire.reco_label') }}</h2>
        <p class="text-ink-muted leading-relaxed">{{ $t('memoire.reco_intro') }}</p>
      </div>

      <ol class="space-y-6">
        <li
          v-for="(item, i) in tm('memoire.reco')"
          :key="i"
          class="reveal flex gap-5 pb-6 border-b border-line-soft last:border-0"
        >
          <span class="index-num text-2xl shrink-0 w-8 pt-0.5" aria-hidden="true">
            {{ String(i + 1).padStart(2, '0') }}
          </span>
          <div>
            <h3 class="text-ink font-medium mb-1 leading-snug">{{ parts(item).title }}</h3>
            <p class="text-sm text-ink-muted leading-relaxed">{{ parts(item).body }}</p>
          </div>
        </li>
      </ol>
    </section>

    <!-- Mesure -->
    <section class="bg-surface-2 border-y border-line-soft">
      <div class="max-w-5xl mx-auto px-6 py-16 md:py-20">
        <div class="reveal mb-12 max-w-2xl">
          <h2 class="h-section text-ink mb-4">{{ $t('memoire.measure_label') }}</h2>
          <p class="text-ink-muted leading-relaxed">{{ $t('memoire.measure_intro') }}</p>
        </div>

        <ol class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <li
            v-for="(level, i) in tm('memoire.measure')"
            :key="i"
            class="reveal bg-surface border border-line p-6"
          >
            <p class="index-num text-2xl mb-3" aria-hidden="true">0{{ i + 1 }}</p>
            <h3 class="text-ink font-medium mb-2">{{ parts(level).title }}</h3>
            <p class="text-sm text-ink-muted leading-relaxed">{{ parts(level).body }}</p>
          </li>
        </ol>
      </div>
    </section>

    <!-- Conclusion citée + appel -->
    <section class="max-w-4xl mx-auto px-6 py-20 md:py-24">
      <blockquote class="reveal mb-16">
        <p class="font-display text-2xl md:text-4xl text-ink leading-tight">
          « {{ $t('memoire.quote') }} »
        </p>
      </blockquote>

      <div
        class="reveal border-t border-line pt-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"
      >
        <div class="max-w-lg">
          <h2 class="h-doc text-ink mb-3">{{ $t('memoire.cta_title') }}</h2>
          <p class="text-ink-muted leading-relaxed">{{ $t('memoire.cta_desc') }}</p>
        </div>
        <CtaLink to="/contact">{{ $t('memoire.cta') }}</CtaLink>
      </div>
    </section>
  </div>
</template>
