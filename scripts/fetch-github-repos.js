/**
 * Fige la liste des dépôts GitHub dans src/data/github-repos.json.
 *
 * Pourquoi au build plutôt qu'à l'affichage : la page interrogeait
 * api.github.com depuis le navigateur du visiteur, à chaque visite. Trois
 * problèmes, dans cet ordre.
 *
 * 1. Vie privée. L'adresse IP de chaque visiteur partait chez un sous-traitant
 *    hors UE pour afficher une liste qui change trois fois par an. C'est le
 *    raisonnement qui a déjà fait rapatrier les polices depuis leur CDN (voir
 *    l'en-tête de Main.css) ; il ne valait pas moins ici.
 * 2. Quota. L'API non authentifiée est plafonnée à 60 requêtes par heure et par
 *    IP. Derrière un NAT d'entreprise — précisément le public visé — la page
 *    pouvait arriver vide sans que rien ne soit cassé.
 * 3. Robustesse à l'indexation. Le site reste une application cliente — le
 *    prérendu de postbuild ne réécrit que les balises de tête, le corps est
 *    vide pour toutes les routes — donc les dépôts ne sont pas pour autant
 *    dans le HTML. Ce qui change : leur affichage ne dépend plus d'un appel
 *    réseau vers un tiers pendant le rendu du robot, qui peut le temporiser
 *    ou le plafonner comme n'importe quelle autre adresse.
 *
 * Le filtrage vit ici plutôt que dans la vue : ce qui peut être décidé une
 * fois au build n'a pas à être rejoué dans chaque navigateur.
 *
 * Lancé par `prebuild`, avant la construction du bundle.
 */
import { writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { STUDY_REPO_NAMES } from '../src/config/study-repos.js'
import { SITE_URL } from '../src/config/site.js'

const USER = 'Bastienr17'
const API = `https://api.github.com/users/${USER}/repos?sort=updated&per_page=100`

/**
 * Jeton d'API, facultatif.
 *
 * Sans jeton, GitHub plafonne à 60 requêtes par heure et par ADRESSE IP. Deux
 * conséquences : trois ou quatre builds d'affilée épuisent le quota depuis un
 * poste de travail, et en CI l'adresse est partagée, donc le quota peut être
 * déjà vide à cause de quelqu'un d'autre. Avec jeton : 5 000 par heure et par
 * jeton, compté sur le jeton et non sur l'adresse.
 *
 * Un jeton « fine-grained » en lecture seule suffit, sans aucune permission
 * supplémentaire : tout ce qui est lu ici est public, le jeton ne sert qu'à
 * identifier l'appelant. Son absence n'est pas une erreur — le script repasse
 * simplement sur le quota anonyme, qui suffit à un build isolé.
 *
 * Lu dans l'environnement (variable de build côté hébergeur) ou, en local,
 * dans un .env.local que .gitignore exclut déjà via `*.local`.
 */
const envFile = fileURLToPath(new URL('../.env.local', import.meta.url))
if (!process.env.GITHUB_TOKEN && existsSync(envFile)) {
  // Node 20.12+. Un .env.local illisible ne doit pas empêcher le build : le
  // jeton n'est qu'une optimisation de quota.
  try {
    process.loadEnvFile(envFile)
  } catch {
    console.warn('GitHub repos: .env.local illisible, appels anonymes')
  }
}

const headers = { Accept: 'application/vnd.github+json' }
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

/** Projets de groupe auxquels Bastien a réellement contribué : gardés bien que forkés. */
const FEATURED_FORKS = ['Tartiflette', 'Symfony_project_Ski_station']

/** Le dépôt éponyme porte le README de profil GitHub, ce n'est pas un projet. */
const PROFILE_REPO = 'bastienr17'

const outDir = fileURLToPath(new URL('../src/data', import.meta.url))
const outFile = `${outDir}/github-repos.json`

/**
 * Topic GitHub qui marque un dépôt à mettre en avant sur le site.
 *
 * Même raisonnement que partout ailleurs dans ce fichier : pas de liste de
 * noms à tenir, un critère que le dépôt porte lui-même. Le tri se fait depuis
 * GitHub — on coche le topic sur les projets qu'on assume — et le site suit au
 * build suivant, sans modification de code.
 *
 * Tant qu'aucun dépôt ne porte le topic, tous les dépôts affichables sont
 * gardés. C'est délibéré : un critère que personne n'a encore renseigné ne
 * doit pas vider une section du site. Le build le dit alors en clair, pour que
 * le réglage se découvre quand on le cherche et non six mois plus tard.
 */
const SHOWCASE_TOPIC = 'showcase'

/**
 * Adresse de démonstration en ligne, quand le dépôt en déclare une.
 *
 * C'est le champ « Website » de GitHub. Plus de la moitié des dépôts le
 * renseignent déjà, sans que le site n'en ait jamais rien fait : un visiteur
 * non technicien n'a aucun usage d'un lien vers du code, mais il clique sur
 * une démonstration.
 *
 * Trois exclusions. Une adresse qui pointe vers GitHub n'est pas une
 * démonstration — c'est le dépôt une seconde fois, que la carte propose déjà
 * par ailleurs. Une adresse qui pointe vers ce site non plus : le dépôt du
 * portfolio déclare le portfolio, et un bouton « Démo » qui ramène le visiteur
 * sur la page qu'il est en train de lire est au mieux une impasse. Et une
 * valeur qui n'est pas une adresse http(s) analysable est ignorée plutôt que
 * recopiée telle quelle dans un href.
 */
const SITE_HOST = new URL(SITE_URL).hostname

const demoUrl = (repo) => {
  const raw = repo.homepage?.trim()
  if (!raw) return null
  try {
    const { protocol, hostname } = new URL(raw)
    if (protocol !== 'https:' && protocol !== 'http:') return null
    if (hostname === 'github.com' || hostname.endsWith('.github.com')) return null
    if (hostname === SITE_HOST || hostname === `www.${SITE_HOST}`) return null
    return raw
  } catch {
    return null
  }
}

/**
 * Seuls les champs réellement affichés sont conservés : le reste de la réponse
 * (une centaine de clés par dépôt, dont plusieurs dizaines d'URL d'API) partirait
 * dans le bundle sans que personne ne le lise.
 */
const keep = (repo) => ({
  id: repo.id,
  name: repo.name,
  // Le site n'utilise que le trait d'union : les tirets cadratin et
  // demi-cadratin des descriptions GitHub sont normalisés au passage.
  description: repo.description?.replace(/\s*[—–]\s*/g, ' - ') ?? null,
  languages: repo.languages,
  updated_at: repo.updated_at,
  html_url: repo.html_url,
  stargazers_count: repo.stargazers_count ?? 0,
  homepage: demos.get(repo.name) ?? null,
  // Seul champ gardé sans être affiché : il sert de clé de fraîcheur au
  // prochain build (voir resolveLanguages). Une date ISO par dépôt, c'est le
  // prix d'une quinzaine de requêtes économisées.
  pushed_at: repo.pushed_at,
})

/** Part d'octets en dessous de laquelle un langage relève de l'accessoire. */
const SHARE_THRESHOLD = 0.2

/**
 * Balisage et feuilles de style : présents dans presque tous les dépôts web,
 * donc sans pouvoir distinguant. Les afficher reviendrait à étiqueter la
 * moitié du portfolio « JavaScript · HTML · CSS » — trois badges qui ne disent
 * rien de plus qu'un seul. Ils reviennent quand ils sont tout ce que le dépôt
 * contient : un projet uniquement HTML/CSS mérite d'être nommé pour ce qu'il est.
 */
const PRESENTATION = new Set(['HTML', 'CSS', 'SCSS', 'Sass', 'Less', 'Stylus'])

/**
 * Un dépôt sans description est un scaffold ou un essai : leurs auteurs ne les
 * décrivent jamais. Le critère évite d'entretenir une liste noire de noms qui
 * serait périmée au prochain projet.
 */
/**
 * Un dépôt qui a déjà sa fiche éditoriale dans « Études de cas » n'a rien à
 * faire en plus dans « Projets techniques » : la même page le présenterait
 * deux fois, une fois en détail et une fois en carte générique.
 *
 * Le critère est dérivé de src/config/study-repos.js, que la vue lit déjà
 * pour afficher le lien « voir le code ». Rien à tenir à jour ici : écrire
 * une fiche retire le dépôt de cette liste, la retirer l'y ramène.
 */
const hasEditorialCard = (repo) => STUDY_REPO_NAMES.has(repo.name.toLowerCase())

const isShowable = (repo) =>
  (!repo.fork || FEATURED_FORKS.includes(repo.name)) &&
  repo.description?.trim() &&
  repo.name.toLowerCase() !== PROFILE_REPO &&
  !hasEditorialCard(repo)

/**
 * Un incident chez GitHub ne doit pas empêcher de déployer une correction de
 * texte. On garde alors la dernière liste connue — vieille de quelques jours au
 * pire — et le build continue. Le fichier n'est versionné que pour ça : sans
 * lui, le premier build hors ligne produirait un site amputé d'une section.
 */
const previous = () => {
  if (!existsSync(outFile)) return null
  try {
    return JSON.parse(readFileSync(outFile, 'utf8'))
  } catch {
    return null
  }
}

/**
 * Lue une seule fois : elle sert deux fois, comme repli en cas d'incident et
 * comme cache des langages (voir resolveLanguages).
 */
const kept = previous()
const keptByName = new Map((kept ?? []).map((repo) => [repo.name, repo]))

/**
 * Un repli silencieux est un repli qu'on découvre des jours plus tard, en se
 * demandant pourquoi un dépôt n'apparaît pas. Le message est donc encadré :
 * la sortie d'un build défile, un `console.warn` d'une ligne s'y noie.
 */
const fallback = (reason) => {
  if (kept) {
    console.warn(
      [
        '',
        '  ┌─ GitHub repos ─────────────────────────────────────────',
        `  │ ${reason}`,
        `  │ LISTE PRÉCÉDENTE CONSERVÉE (${kept.length} dépôts) — un dépôt`,
        '  │ ajouté ou renommé depuis n\'apparaîtra pas sur le site.',
        '  └────────────────────────────────────────────────────────',
        '',
      ].join('\n'),
    )
    process.exit(0)
  }
  console.warn(`GitHub repos: ${reason} — aucune liste locale, la section sera vide`)
  mkdirSync(outDir, { recursive: true })
  writeFileSync(outFile, '[]\n', 'utf8')
  process.exit(0)
}

let response
try {
  response = await fetch(API, {
    headers,
    signal: AbortSignal.timeout(10_000),
  })
} catch (error) {
  fallback(`appel impossible (${error.message})`)
}

if (!response.ok) fallback(`réponse HTTP ${response.status}`)

const data = await response.json()
if (!Array.isArray(data)) fallback('réponse inattendue')

const showable = data.filter(isShowable)
if (!showable.length) fallback('aucun dépôt affichable dans la réponse')

// Le topic restreint la liste quand il est utilisé, et ne fait rien tant qu'il
// ne l'est pas (voir SHOWCASE_TOPIC).
const showcased = showable.filter((repo) => repo.topics?.includes(SHOWCASE_TOPIC))
const selected = showcased.length ? showcased : showable

/**
 * Adresses de démonstration retenues, par nom de dépôt.
 *
 * Vérifiées une fois au build : un lien « Démo » qui ouvre une page d'erreur
 * fait plus de mal que l'absence de lien, et le champ « Website » d'un dépôt
 * survit à l'hébergement qu'il désignait. C'est déjà le cas ici : une adresse
 * de préproduction Vercel abandonnée répond 404 depuis longtemps sur GitHub.
 *
 * Seule une réponse HTTP ≥ 400 écarte une adresse — le serveur a répondu, et
 * il a répondu qu'il n'y avait rien. Un délai dépassé ou une connexion
 * impossible ne décident de rien : les hébergements gratuits endorment leurs
 * instances, et un essai de ce script a justement vu une démonstration bien
 * vivante échouer une fois puis répondre en une seconde. Entre écarter à tort
 * un projet qui marche et garder un lien lent, le second se corrige au build
 * suivant.
 *
 * Et si aucune adresse ne répond, c'est le réseau du build qui manque, pas six
 * hébergeurs qui tombent ensemble : on ne touche à rien.
 */
const demos = new Map(
  selected.map((repo) => [repo.name, demoUrl(repo)]).filter(([, url]) => url),
)

if (demos.size) {
  const checked = await Promise.all(
    [...demos].map(async ([name, url]) => {
      try {
        const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20_000) })
        return { name, url, status: res.status }
      } catch {
        return { name, url, status: null }
      }
    }),
  )

  if (checked.every(({ status }) => status === null)) {
    console.warn(
      `GitHub repos: aucune des ${demos.size} démonstrations n'a répondu, elles sont toutes ` +
        'gardées — réseau du build probablement indisponible.',
    )
  } else {
    for (const { name, url, status } of checked) {
      if (status === null || status < 400) continue
      demos.delete(name)
      console.warn(`GitHub repos: démonstration écartée — ${url} répond ${status} (dépôt ${name})`)
    }
  }
}

if (!showcased.length) {
  console.log(
    `GitHub repos: aucun dépôt ne porte le topic « ${SHOWCASE_TOPIC} », les ${showable.length} ` +
      'dépôts affichables sont gardés — cocher ce topic sur GitHub restreint la liste.',
  )
}

/**
 * Établit la pile de chaque dépôt à partir de la répartition en octets.
 *
 * Le champ `language` de la liste ne renvoie qu'un seul nom, et il ment deux
 * fois. Il est absent sur les forks — c'est ainsi que PHP, langage des deux
 * projets de groupe, ne figurait dans aucun filtre. Et il réduit à une
 * étiquette des dépôts qui n'en méritent pas qu'une : le projet Symfony est à
 * 52 % de PHP contre 44 % de Twig, il est presque autant l'un que l'autre.
 *
 * L'endpoint /languages donne la répartition complète. On retient ce qui pèse
 * au moins SHARE_THRESHOLD, ordonné par part décroissante — la première entrée
 * reste donc le langage principal, celui qu'affiche GitHub.
 *
 * Une requête par dépôt, payée une fois au build. C'est précisément ce que le
 * passage au build rend possible : côté navigateur, il aurait fallu les refaire
 * à chaque visite, pour des badges.
 *
 * Mais payée seulement quand le dépôt a bougé. La pile d'un dépôt ne change
 * que si du code y est poussé : `pushed_at` identique à celui du dernier build
 * veut dire pile identique, et la valeur est déjà dans le fichier. Sans ce
 * cache, chaque build coûtait une quinzaine de requêtes — soit le quota
 * anonyme de 60/heure épuisé en quatre builds, pour des données inchangées.
 * Avec, un build qui ne suit aucun `git push` n'en coûte qu'une, celle de la
 * liste.
 */
let reused = 0

const resolveLanguages = async (repo) => {
  // Repli sur le langage unique de la liste, qui vaut mieux que rien si
  // l'appel échoue ou si le dépôt est vide.
  repo.languages = repo.language ? [repo.language] : []

  const known = keptByName.get(repo.name)
  if (repo.pushed_at && known?.pushed_at === repo.pushed_at && known.languages?.length) {
    repo.languages = known.languages
    reused += 1
    return
  }

  if (!repo.languages_url) return
  try {
    const res = await fetch(repo.languages_url, {
      headers,
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) return

    const bytes = await res.json()
    const total = Object.values(bytes).reduce((sum, n) => sum + n, 0)
    if (!total) return

    const ranked = Object.entries(bytes)
      .sort(([, a], [, b]) => b - a)
      .filter(([, n]) => n / total >= SHARE_THRESHOLD)
      .map(([name]) => name)

    const substantial = ranked.filter((name) => !PRESENTATION.has(name))
    // Si le dépôt n'est fait que de balisage et de style, c'est ce qu'il est :
    // on garde le classement complet plutôt que de le laisser sans pile.
    repo.languages = substantial.length ? substantial : ranked
  } catch {
    // La pile n'est qu'un badge et une entrée de filtre : elle ne vaut pas
    // qu'on renonce à toute la liste.
  }
}

await Promise.all(selected.map(resolveLanguages))

const repos = selected.map(keep)

mkdirSync(outDir, { recursive: true })
writeFileSync(outFile, `${JSON.stringify(repos, null, 2)}\n`, 'utf8')

const fetched = repos.length - reused
console.log(
  `GitHub repos: ${repos.length} dépôts figés dans src/data/github-repos.json ` +
    `(${1 + fetched} requête${1 + fetched > 1 ? 's' : ''}, ${reused} pile${reused > 1 ? 's' : ''} réutilisée${reused > 1 ? 's' : ''})`,
)
