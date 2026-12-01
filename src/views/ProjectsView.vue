<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowUpRight } from 'lucide-vue-next'
import ProjectCard from '../components/projects/ProjectCard.vue'
import githubRepos from '../data/github-repos.json'
import { STUDY_REPOS } from '../config/study-repos'
import { useReveal } from '../composables/useReveal'

const { tm, te } = useI18n()

useReveal()

// Études de cas et projets : contenu éditorial, piloté depuis l'i18n.
const cases = ['ministeres', 'sephora', 'sncf']
const studies = ['dsfr', 'memoire', 'startup']

// Les trois chiffres de la fiche Aidy. Chaque clé donne un couple
// <clé>_value / <clé>_label dans projects.aidy.figures : la valeur et son
// unité restent côte à côte dans les traductions, puisque « 2 500 » ne veut
// rien dire sans « agents ».
const aidyFigures = ['scope', 'trained', 'materials']

/**
 * Fiches qui ont une page à elles sur ce site.
 *
 * Distinct de STUDY_REPOS, qui pointe vers du code hébergé ailleurs : ici le
 * lien reste interne, donc c'est un <RouterLink> et non un <a target="_blank">.
 * Le mémoire est le premier cas — sa synthèse est une page, pas un dépôt.
 */
const studyPages = { memoire: '/memoire' }

/**
 * Captures d'écran d'une fiche, une par thème.
 *
 * Deux images et non une : la capture claire sur fond sombre — ou l'inverse —
 * est un rectangle qui éclaire la page. Le thème étant porté par une classe
 * sur <html> et non par `prefers-color-scheme`, `<picture media>` ne peut pas
 * les départager : ce sont donc deux <img>, montrés par la variante `dark:`.
 * Le coût redouté — télécharger les deux — ne se produit pas : mesuré dans le
 * navigateur, l'image masquée par `display:none` n'est jamais chargée, parce
 * qu'un élément sans boîte n'entre jamais dans le champ de vision que guette
 * `loading="lazy"`. Elle n'arrive qu'au passage au thème sombre. Même si ce
 * comportement changeait, 43 Ko différés resteraient moins chers qu'un état
 * de thème partagé à introduire dans toute l'application pour une image.
 *
 * Le bloc-marque de l'État (Marianne, nom du ministère) est recadré hors de
 * ces captures : ce site est commercial, et afficher la marque de l'État y
 * laisserait entendre une caution qu'il n'a pas. Ce qui reste montre ce qui
 * est à montrer — le rendu DSFR produit par l'extension.
 */
const studyShots = {
  dsfr: { light: '/dsfr-apercu-clair.webp', dark: '/dsfr-apercu-sombre.webp' },
}

/**
 * Témoignages, écrits « Citation — Prénom Nom, Fonction ».
 *
 * La liste est vide tant que personne n'a donné son accord écrit, et la
 * section entière disparaît dans ce cas : une page qui annonce « ce qu'ils en
 * disent » au-dessus d'un vide dit surtout que personne ne l'a dit. Ajouter
 * une entrée dans les deux fichiers de langue suffit à la faire apparaître —
 * les deux, parce que check-locales.js casse le build si une langue en déclare
 * une de plus que l'autre, ce qui est précisément le rappel qu'on veut ici.
 *
 * Une citation n'est publiée qu'avec le nom et la fonction de son auteur :
 * « un manager » ne vaut rien, et c'est invérifiable.
 */
const testimonials = computed(() => tm('projects.testimonials'))

/** Sépare la citation de son attribution, sur le tiret cadratin. */
const attribution = (entry) => {
  const at = entry.lastIndexOf(' — ')
  return at === -1
    ? { quote: entry, author: '' }
    : { quote: entry.slice(0, at), author: entry.slice(at + 3) }
}

/**
 * Dépôt public d'un projet, quand il en a un.
 *
 * La table vit dans src/config/study-repos.js : fetch-github-repos.js en a
 * besoin aussi, pour écarter de la liste synchronisée ci-dessous les dépôts
 * qui ont déjà leur fiche ici. Deux lectures, une seule déclaration.
 */
const studyRepos = STUDY_REPOS

// ── Dépôts GitHub ────────────────────────────────────────────
// La liste est figée au build par scripts/fetch-github-repos.js, qui porte
// aussi le filtrage (forks, dépôts sans description, README de profil). Plus
// aucun appel à api.github.com depuis le navigateur du visiteur : son adresse
// IP ne part plus chez un tiers pour afficher une liste qui bouge trois fois
// par an, et la section s'affiche avec le reste de la page au lieu d'attendre
// un aller-retour réseau.
const projects = ref(githubRepos)

/**
 * Nombre de cartes affichées avant le bouton « voir plus ».
 *
 * Trois, pas six : cette section vient après deux blocs de fond — l'étude de
 * cas Aidy et les fiches de mission — et n'a pas à peser autant qu'eux. Celui
 * qui veut la suite la demande.
 */
const INITIAL_LIMIT = 3
const limit = ref(INITIAL_LIMIT)
/**
 * Tri par défaut : les dépôts dont la démonstration est en ligne d'abord.
 *
 * La section ne montre que trois cartes avant le bouton « voir plus », et
 * l'ordre par date mettait en tête les trois seuls dépôts sans démonstration.
 * Un visiteur non technicien n'ouvre pas un dépôt : il clique sur quelque
 * chose qui marche. L'ordre par date reste disponible dans le sélecteur, sous
 * son vrai nom — il n'aurait pas été honnête de le garder comme étiquette d'un
 * tri qui ne suit plus la date.
 */
const sortBy = ref('demo')
const selectedStack = ref('All')

// Un dépôt compte désormais dans chacune de ses piles : le projet Symfony
// apparaît sous PHP comme sous Twig, ce qu'un langage unique par dépôt ne
// permettait pas d'exprimer.
const availableStacks = computed(() => {
  const stacks = (projects.value || []).flatMap((p) => p.languages ?? [])
  return ['All', ...new Set(stacks)]
})

const matchingProjects = computed(() =>
  selectedStack.value === 'All'
    ? projects.value
    : projects.value.filter((p) => p.languages?.includes(selectedStack.value)),
)

const filteredAndSortedProjects = computed(() => {
  const byDate = (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
  const result = [...matchingProjects.value].sort((a, b) => {
    if (sortBy.value === 'stars') return (b.stargazers_count || 0) - (a.stargazers_count || 0)
    if (sortBy.value === 'name') return (a.name || '').localeCompare(b.name || '')
    // À démonstration égale — présente des deux côtés ou absente des deux —
    // la date départage, sinon l'ordre des cartes dépendrait de celui du JSON.
    if (sortBy.value === 'demo')
      return (b.homepage ? 1 : 0) - (a.homepage ? 1 : 0) || byDate(a, b)
    return byDate(a, b)
  })
  return result.slice(0, limit.value)
})
</script>

<template>
  <div class="relative z-10">

    <!-- En-tête -->
    <section class="max-w-6xl mx-auto px-6 pt-16 pb-14 md:pt-24">
      <h1 class="h-mega text-ink mb-6">
        {{ $t('projects.title') }}
      </h1>
      <p class="max-w-2xl text-lg text-ink-muted leading-relaxed">
        {{ $t('projects.intro') }}
      </p>
    </section>

    <!-- ─── Étude de cas approfondie : Aidy ─────────────────── -->
    <!-- Mise avant les trois fiches de mission : c'est le seul projet qui
         montre à la fois l'AMOA, la technique et l'adoption, c'est-à-dire ce
         que vend la page Prestations. Les fiches qui suivent donnent le
         parcours ; celle-ci donne la preuve.
         L'ancre sert au lien que la page du mémoire renvoie ici. -->
    <section id="aidy" class="bg-page scroll-mt-24">
      <div class="max-w-6xl mx-auto px-6 pb-16 md:pb-20">
        <article class="reveal card-punch is-static bg-surface p-8 md:p-12">

          <header class="mb-10">
            <p class="tag-stamp text-ink mb-6">{{ $t('projects.aidy.eyebrow') }}</p>
            <h2 class="h-section text-ink mb-4 max-w-3xl">
              {{ $t('projects.aidy.title') }}
            </h2>
            <p class="text-sm text-ink-muted">
              {{ $t('projects.aidy.org') }}
              <span class="text-accent"> · </span>
              {{ $t('projects.aidy.role') }}
              <span class="text-accent"> · </span>
              {{ $t('projects.aidy.period') }}
            </p>
          </header>

          <!-- Les trois chiffres du pilote. flex-col-reverse parce que le
               nombre se lit avant son unité, alors qu'une <dl> impose le
               <dt> avant le <dd> dans le balisage. -->
          <dl class="grid grid-cols-1 sm:grid-cols-3 gap-8 border-y border-line-soft py-8 mb-12">
            <div v-for="key in aidyFigures" :key="key" class="flex flex-col-reverse gap-1">
              <dt class="text-sm text-ink-muted leading-snug">
                {{ $t(`projects.aidy.figures.${key}_label`) }}
              </dt>
              <dd class="font-display text-4xl md:text-5xl text-accent leading-none">
                {{ $t(`projects.aidy.figures.${key}_value`) }}
              </dd>
            </div>
          </dl>

          <div class="mb-12 max-w-3xl">
            <h3 class="text-sm font-semibold text-accent mb-3">{{ $t('projects.aidy.problem_label') }}</h3>
            <p class="text-ink-muted leading-relaxed">{{ $t('projects.aidy.problem') }}</p>
          </div>

          <div class="mb-12">
            <h3 class="text-sm font-semibold text-accent mb-3">{{ $t('projects.aidy.archi_label') }}</h3>
            <p class="text-ink-muted leading-relaxed mb-8 max-w-3xl">{{ $t('projects.aidy.archi_intro') }}</p>

            <!-- Le pipeline en HTML plutôt qu'en SVG : cinq étages lisibles en
                 ligne sur grand écran, empilés sur téléphone, sans gabarit à
                 recalculer ni texte qui rétrécit sous la limite de lisibilité.
                 La flèche change de sens avec la direction du flux. -->
            <ol class="flex flex-col sm:flex-row sm:items-stretch gap-2 mb-10">
              <li
                v-for="(node, i) in tm('projects.aidy.archi_nodes')"
                :key="i"
                class="flex flex-col gap-2 sm:flex-1 sm:flex-row sm:items-center"
              >
                <span
                  class="flex-1 grid place-items-center text-center bg-surface-2 border border-line px-3 py-3 text-sm text-ink"
                >
                  {{ node }}
                </span>
                <span v-if="i < 4" class="shrink-0 text-center text-accent" aria-hidden="true">
                  <span class="sm:hidden">↓</span>
                  <span class="hidden sm:inline">→</span>
                </span>
              </li>
            </ol>

            <ol class="space-y-5 max-w-3xl">
              <li v-for="(step, i) in tm('projects.aidy.archi_steps')" :key="i" class="flex gap-4">
                <span class="index-num text-xl shrink-0 pt-0.5" aria-hidden="true">0{{ i + 1 }}</span>
                <p class="text-ink-muted leading-relaxed">{{ step }}</p>
              </li>
            </ol>
          </div>

          <div class="grid md:grid-cols-2 gap-x-12 gap-y-10 pt-10 border-t border-line-soft">
            <div>
              <h3 class="text-sm font-semibold text-accent mb-4">{{ $t('projects.aidy.adoption_label') }}</h3>
              <ul class="space-y-3">
                <li
                  v-for="(item, i) in tm('projects.aidy.adoption')"
                  :key="i"
                  class="flex gap-3 text-sm text-ink-muted leading-relaxed"
                >
                  <span class="text-accent shrink-0" aria-hidden="true">-</span>
                  <span>{{ item }}</span>
                </li>
              </ul>
            </div>

            <div>
              <h3 class="text-sm font-semibold text-accent mb-4">{{ $t('projects.aidy.lessons_label') }}</h3>
              <ul class="space-y-3">
                <li
                  v-for="(item, i) in tm('projects.aidy.lessons')"
                  :key="i"
                  class="flex gap-3 text-sm text-ink leading-relaxed"
                >
                  <span class="text-accent shrink-0" aria-hidden="true">→</span>
                  <span>{{ item }}</span>
                </li>
              </ul>
            </div>
          </div>

          <footer
            class="mt-10 pt-8 border-t border-line-soft flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <!-- Les chiffres viennent du mémoire, et le mémoire dit qu'ils
                 décrivent un pilote. Le dire ici évite que la page promette
                 plus que la page suivante. -->
            <p class="text-xs text-ink-muted max-w-xl leading-relaxed">
              {{ $t('projects.aidy.figures_note') }}
            </p>
            <RouterLink
              to="/memoire"
              class="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline underline-offset-4 shrink-0"
            >
              {{ $t('projects.aidy.memoire_link') }}
              <ArrowUpRight class="w-4 h-4" aria-hidden="true" />
            </RouterLink>
          </footer>

        </article>
      </div>
    </section>

    <!-- ─── Études de cas ───────────────────────────────────── -->
    <section class="bg-surface-2 border-y border-line-soft">
      <div class="max-w-6xl mx-auto px-6 py-20 md:py-24">
        <div class="reveal mb-14 max-w-2xl">
          <h2 class="h-section text-ink mb-4">{{ $t('projects.cases_title') }}</h2>
          <!-- Cadre honnête : ces missions ne sont pas des prestations clients. -->
          <p class="text-sm text-ink-muted leading-relaxed border-l-2 border-line pl-4">
            {{ $t('projects.cases_disclaimer') }}
          </p>
        </div>

        <div class="space-y-6">
          <article
            v-for="key in cases"
            :key="key"
            class="reveal card-punch bg-surface p-8 md:p-10"
          >
            <header class="pb-6 mb-6 border-b border-line-soft">
              <h3 class="text-xl md:text-2xl text-ink mb-2 tracking-tight">
                {{ $t(`projects.cases.${key}.org`) }}
              </h3>
              <p class="text-sm text-ink-muted">
                {{ $t(`projects.cases.${key}.role`) }}
                <span class="text-accent"> · </span>
                {{ $t(`projects.cases.${key}.period`) }}
              </p>
            </header>

            <div class="grid md:grid-cols-2 gap-x-12 gap-y-8">
              <div>
                <h4 class="text-sm font-semibold text-accent mb-2">{{ $t('projects.label_context') }}</h4>
                <p class="text-ink-muted leading-relaxed">{{ $t(`projects.cases.${key}.context`) }}</p>
              </div>

              <div>
                <h4 class="text-sm font-semibold text-accent mb-2">{{ $t('projects.label_mission') }}</h4>
                <p class="text-ink-muted leading-relaxed">{{ $t(`projects.cases.${key}.mission`) }}</p>
              </div>

              <div>
                <h4 class="text-sm font-semibold text-accent mb-3">{{ $t('projects.label_actions') }}</h4>
                <ul class="space-y-2">
                  <li
                    v-for="(item, i) in tm(`projects.cases.${key}.actions`)"
                    :key="i"
                    class="flex gap-3 text-sm text-ink-muted"
                  >
                    <span class="text-accent shrink-0" aria-hidden="true">-</span>
                    <span>{{ item }}</span>
                  </li>
                </ul>
              </div>

              <div>
                <h4 class="text-sm font-semibold text-accent mb-3">{{ $t('projects.label_results') }}</h4>
                <ul class="space-y-2">
                  <li
                    v-for="(item, i) in tm(`projects.cases.${key}.results`)"
                    :key="i"
                    class="flex gap-3 text-sm text-ink font-medium"
                  >
                    <span class="text-accent shrink-0" aria-hidden="true">→</span>
                    <span>{{ item }}</span>
                  </li>
                </ul>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- ─── Témoignages ─────────────────────────────────────── -->
    <!-- Placés après les études de cas : une parole extérieure vaut au moment
         où l'on vient de lire des résultats que je suis seul à affirmer. -->
    <section v-if="testimonials.length" class="bg-page">
      <div class="max-w-5xl mx-auto px-6 py-20 md:py-24">
        <h2 class="reveal h-section text-ink mb-12 max-w-2xl">
          {{ $t('projects.testimonials_title') }}
        </h2>

        <div class="grid md:grid-cols-2 gap-10">
          <figure v-for="(entry, i) in testimonials" :key="i" class="reveal">
            <blockquote class="font-display text-xl md:text-2xl text-ink leading-tight">
              « {{ attribution(entry).quote }} »
            </blockquote>
            <figcaption class="mt-4 text-sm text-ink-muted border-l-2 border-accent pl-4">
              {{ attribution(entry).author }}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>

    <!-- ─── Projets ─────────────────────────────────────────── -->
    <section class="bg-page">
      <div class="max-w-6xl mx-auto px-6 py-20 md:py-24">
        <h2 class="reveal h-section text-ink mb-14 max-w-2xl">
          {{ $t('projects.studies_title') }}
        </h2>

        <div class="grid md:grid-cols-2 gap-6">
          <article
            v-for="key in studies"
            :key="key"
            class="reveal card-punch bg-surface p-8 md:odd:rotate-[0.4deg] md:even:-rotate-[0.4deg]"
          >
            <h3 class="text-lg text-ink mb-2 leading-snug">
              {{ $t(`projects.studies.${key}.title`) }}
            </h3>
            <p class="text-sm text-ink-muted mb-5">
              {{ $t(`projects.studies.${key}.org`) }}
              <span class="text-accent"> · </span>
              {{ $t(`projects.studies.${key}.period`) }}
            </p>
            <p class="text-ink-muted leading-relaxed">
              {{ $t(`projects.studies.${key}.desc`) }}
            </p>

            <!-- La problématique de recherche, mise en exergue : c'est elle qui
                 montre l'angle du travail, pas le résumé. -->
            <blockquote
              v-if="te(`projects.studies.${key}.question`)"
              class="mt-5 pl-4 border-l-2 border-accent text-sm text-ink italic leading-relaxed"
            >
              {{ $t(`projects.studies.${key}.question`) }}
            </blockquote>

            <figure v-if="studyShots[key]" class="mt-6">
              <img
                :src="studyShots[key].light"
                :alt="$t(`projects.studies.${key}.shot_alt`)"
                width="1100"
                height="878"
                loading="lazy"
                decoding="async"
                class="w-full border border-line dark:hidden"
              />
              <img
                :src="studyShots[key].dark"
                :alt="$t(`projects.studies.${key}.shot_alt`)"
                width="1100"
                height="878"
                loading="lazy"
                decoding="async"
                class="w-full border border-line hidden dark:block"
              />
              <figcaption class="mt-2 text-xs text-ink-muted leading-relaxed">
                {{ $t(`projects.studies.${key}.shot_caption`) }}
              </figcaption>
            </figure>

            <!-- Une fiche dont la synthèse est publiée ici renvoie vers sa
                 page ; celles dont le code est public renvoient vers le dépôt.
                 Les autres n'ont rien à montrer de plus que la fiche. -->
            <p v-if="studyPages[key]" class="mt-6">
              <RouterLink
                :to="studyPages[key]"
                class="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline underline-offset-4"
              >
                {{ $t('projects.studies_read') }}
                <span class="sr-only"> - {{ $t(`projects.studies.${key}.title`) }}</span>
                <ArrowUpRight class="w-4 h-4" aria-hidden="true" />
              </RouterLink>
            </p>

            <p v-if="studyRepos[key]" class="mt-6">
              <a
                :href="studyRepos[key]"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline underline-offset-4"
              >
                {{ $t('projects.repo_link') }}
                <span class="sr-only">
                  - {{ $t(`projects.studies.${key}.title`) }} ({{ $t('accessibility.new_window') }})
                </span>
                <ArrowUpRight class="w-4 h-4" aria-hidden="true" />
              </a>
            </p>
          </article>
        </div>
      </div>
    </section>

    <!-- ─── Dépôts GitHub ───────────────────────────────────── -->
    <section class="bg-surface-2 border-y border-line-soft">
      <div class="max-w-6xl mx-auto px-6 py-20 md:py-24">
        <div class="reveal mb-12 max-w-2xl">
          <h2 class="h-section text-ink mb-4">{{ $t('projects.repos_title') }}</h2>
          <p class="text-lg text-ink-muted leading-relaxed">{{ $t('projects.repos_intro') }}</p>
        </div>

        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-6 border-b border-line">
          <div class="flex flex-wrap gap-2">
            <button
              v-for="stack in availableStacks"
              :key="stack"
              @click="selectedStack = stack; limit = INITIAL_LIMIT"
              :aria-pressed="selectedStack === stack"
              class="px-3 py-1.5 border text-sm transition-colors"
              :class="selectedStack === stack
                ? 'bg-accent text-accent-ink border-accent'
                : 'border-line text-ink-muted hover:text-accent hover:border-accent'"
            >
              {{ stack === 'All' ? $t('projects.all') : stack }}
            </button>
          </div>

          <div class="flex items-center gap-3 shrink-0">
            <label for="sort" class="text-sm text-ink-muted">{{ $t('projects.sortBy') }}</label>
            <select
              id="sort"
              v-model="sortBy"
              class="bg-surface border border-line text-ink text-sm py-2 px-3 cursor-pointer"
            >
              <option value="demo">{{ $t('projects.sortOptions.demo') }}</option>
              <option value="updated">{{ $t('projects.sortOptions.recent') }}</option>
              <option value="stars">{{ $t('projects.sortOptions.stars') }}</option>
              <option value="name">{{ $t('projects.sortOptions.name') }}</option>
            </select>
          </div>
        </div>

        <template v-if="filteredAndSortedProjects.length">
          <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <ProjectCard
              v-for="repo in filteredAndSortedProjects"
              :key="repo.id"
              :project="repo"
            />
          </div>

          <p v-if="limit < matchingProjects.length" class="mt-12 text-center">
            <button
              @click="limit += 6"
              class="px-6 py-3 border border-line text-ink font-medium hover:border-accent hover:text-accent transition-colors"
            >
              {{ $t('projects.loadMore') }}
            </button>
          </p>
        </template>

        <!-- Plus de distinction entre « rien à afficher » et « le chargement a
             échoué » : la liste est présente au build ou elle ne l'est pas, et
             le visiteur n'a rien à faire de la différence. -->
        <p v-else class="py-20 text-center text-ink-muted border border-line-soft bg-surface">
          {{ $t('projects.noProject') }}
        </p>
      </div>
    </section>

  </div>
</template>
