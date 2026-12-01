<script lang="ts">
  import { game } from './state/game.svelte';
  import { router, href } from './lib/router.svelte';
  import { t, tx } from './i18n/i18n';
  import Welcome from './screens/Welcome.svelte';
  import Tree from './screens/Tree.svelte';
  import Play from './screens/Play.svelte';
  import LensView from './screens/LensView.svelte';
  import Grimoire from './screens/Grimoire.svelte';
  import Journal from './screens/Journal.svelte';
  import Settings from './screens/Settings.svelte';
  import Cenital from './screens/Cenital.svelte';
  import Evolution from './screens/Evolution.svelte';
  import Steps from './screens/Steps.svelte';

  game.load(`${import.meta.env.BASE_URL}content.json`);

  // Guardar en cada cambio del estado.
  $effect(() => {
    if (game.state) {
      JSON.stringify(game.state); // dependencia profunda
      game.persist();
    }
  });

  $effect(() => {
    document.documentElement.lang = game.lang;
    if (game.content) document.title = t('app.title');
  });

  // Logros conseguidos fuera de una partida (p. ej. abrir una fuente del Grimorio).
  let toast = $state<string | null>(null);
  const playing = $derived(['travel', 'climb', 'question'].includes(router.route.name));
  $effect(() => {
    const d = game.derived;
    if (!d || !game.state || playing) return;
    const fresh = d.progression.achievements.filter((a) => !game.state!.seenAchievements.includes(a));
    if (fresh.length) {
      const a = game.content!.progression.achievements.find((x) => x.id === fresh[0])!;
      toast = tx(a.name);
      game.markSeen(fresh);
      setTimeout(() => (toast = null), 3500);
    }
  });

  const level = $derived(
    game.derived && game.content
      ? game.content.progression.levels.find((l) => l.id === game.derived!.progression.level)
      : undefined,
  );
</script>

{#if game.error}
  <p class="panel" role="alert">No se pudo cargar el contenido / Content failed to load: {game.error}</p>
{:else if !game.content}
  <p class="muted loading" aria-busy="true">✦</p>
{:else if !game.state}
  <main><Welcome /></main>
{:else}
  <header class="topbar no-print">
    <a href={href({ name: 'tree' })} class="brand" aria-label={t('app.title')}>✦<span class="brand-name"> {t('app.title')}</span></a>
    <nav class="row small">
      <a href={href({ name: 'cenital' })}>{t('nav.cenital')}</a>
      <a href={href({ name: 'grimoire' })}>{t('nav.grimoire')}</a>
      <a href={href({ name: 'journal' })}>{t('nav.journal')}</a>
      <a href={href({ name: 'settings' })} aria-label={t('nav.settings')}>⚙</a>
    </nav>
    {#if level && game.derived}
      <p class="lvl small muted">{tx(level.name)} · {game.derived.progression.xp} XP</p>
    {/if}
  </header>

  <main>
    {#if router.route.name === 'travel'}
      {#key router.route}<Play mode={{ kind: 'travel' }} />{/key}
    {:else if router.route.name === 'climb'}
      {#key router.route}<Play mode={{ kind: 'lens', id: router.route.id }} />{/key}
    {:else if router.route.name === 'question'}
      {#key router.route}<Play mode={{ kind: 'single', qid: router.route.id }} />{/key}
    {:else if router.route.name === 'lens'}
      <LensView id={router.route.id} />
    {:else if router.route.name === 'grimoire'}
      <Grimoire id={router.route.id} />
    {:else if router.route.name === 'journal'}
      <Journal />
    {:else if router.route.name === 'cenital'}
      <Cenital />
    {:else if router.route.name === 'evolution'}
      <Evolution />
    {:else if router.route.name === 'steps'}
      <Steps />
    {:else if router.route.name === 'settings'}
      <Settings />
    {:else}
      <Tree />
    {/if}
  </main>

  <footer class="muted small no-print">
    <p>{t('intro.mirror')} · {t('intro.private')}</p>
    <p><a href="https://github.com/palaciomemoriacodigo/proyecto-estrella-polar" rel="noopener">{t('footer.source')}</a> · v{game.content.version}</p>
  </footer>

  {#if toast}
    <div class="toast panel rise no-print" role="status">✦ {t('reward.achievement')}: <strong>{toast}</strong></div>
  {/if}
{/if}

<style>
  .brand { font-family: var(--f-titulo); color: var(--estrella); font-weight: 700; letter-spacing: 0.06em; white-space: nowrap; font-size: 1.05rem; }
  nav { flex-wrap: nowrap; }
  @media (max-width: 460px) { .brand-name { display: none; } .brand { font-size: 1.4rem; } }
  nav a { color: var(--ceniza); text-decoration: none; padding: 10px 2px; }
  nav { gap: 8px; }
  nav a:hover { color: var(--pergamino); }
  .lvl { margin: 0; flex-basis: 100%; order: 3; }
  footer { margin-top: 48px; text-align: center; border-top: 1px solid var(--grieta); padding-top: 12px; }
  footer p { margin: 4px 0; }
  .toast { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); border-color: var(--estrella); box-shadow: var(--sombra-luz); z-index: 10; }
  .loading { text-align: center; font-size: 2rem; margin-top: 30vh; animation: pulse 1.5s infinite; }
</style>
