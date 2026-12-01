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
  import Sky from './ui/Sky.svelte';
  import Icon from './ui/Icon.svelte';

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
  // Avance dentro del nivel actual, para la barra del HUD.
  const levelPct = $derived.by(() => {
    const p = game.derived?.progression;
    if (!p || !level) return 0;
    return p.next_level_xp ? (p.xp - level.xp) / (p.next_level_xp - level.xp) : 1;
  });
  const NAV = [
    { route: 'cenital', icon: 'cenital', key: 'nav.cenital' },
    { route: 'grimoire', icon: 'grimorio', key: 'nav.grimoire' },
    { route: 'journal', icon: 'diario', key: 'nav.journal' },
  ] as const;
</script>

<Sky />

{#if game.error}
  <p class="panel" role="alert">No se pudo cargar el contenido / Content failed to load: {game.error}</p>
{:else if !game.content}
  <p class="muted loading" aria-busy="true">✦</p>
{:else if !game.state}
  <main><Welcome /></main>
{:else}
  <header class="hud no-print">
    <a href={href({ name: 'tree' })} class="sigil" aria-label="{t('app.title')} · {t('nav.tree')}">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="18" class="ring" />
        <circle cx="20" cy="20" r="14.5" class="ring inner" />
        <path d="M20 6l2.6 11.4L34 20l-11.4 2.6L20 34l-2.6-11.4L6 20l11.4-2.6z" class="star4" />
      </svg>
    </a>
    {#if level && game.derived}
      <div class="lvl">
        <span class="lvl-name">{tx(level.name)}</span>
        <span class="xp-bar" aria-hidden="true"><span style:width="{Math.round(levelPct * 100)}%"></span></span>
        <span class="xp small">{game.derived.progression.xp} XP</span>
      </div>
    {/if}
    <nav>
      {#each NAV as n}
        <a href={href({ name: n.route })} class:on={router.route.name === n.route}>
          <Icon name={n.icon} size={20} /><span>{t(n.key)}</span>
        </a>
      {/each}
      <a href={href({ name: 'settings' })} class:on={router.route.name === 'settings'} aria-label={t('nav.settings')}><Icon name="ajustes" size={20} /></a>
    </nav>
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
  .hud {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 10px;
    margin: 0 -16px 14px;
    padding: 8px 16px;
    border-bottom: 1px solid rgba(240, 192, 104, 0.18);
    background: linear-gradient(180deg, rgba(5, 7, 15, 0.92), rgba(5, 7, 15, 0.55));
    position: sticky;
    top: 0;
    z-index: 5;
    backdrop-filter: blur(6px);
  }
  .sigil { display: block; width: 42px; height: 42px; }
  .sigil svg { width: 100%; height: 100%; overflow: visible; }
  .ring { fill: rgba(10, 12, 24, 0.9); stroke: var(--estrella); stroke-opacity: 0.6; stroke-width: 1.2; }
  .ring.inner { fill: none; stroke-opacity: 0.25; stroke-dasharray: 2 3; }
  .star4 { fill: var(--estrella-viva); filter: drop-shadow(0 0 4px var(--estrella)); }
  .sigil:hover .star4 { fill: #fff; }
  .lvl { display: grid; gap: 3px; min-width: 0; }
  .lvl-name { font-family: var(--f-titulo); color: var(--estrella-viva); font-size: 0.92rem; letter-spacing: 0.05em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .xp-bar { display: block; height: 5px; max-width: 160px; background: #0b0d17; border: 1px solid rgba(240, 192, 104, 0.25); border-radius: 2px; overflow: hidden; }
  .xp-bar > span { display: block; height: 100%; background: linear-gradient(90deg, #b06e22, #ffd98f); box-shadow: 0 0 8px rgba(255, 190, 100, 0.8); }
  .xp { color: var(--ceniza); font-variant-numeric: tabular-nums; }
  nav { display: flex; gap: 2px; }
  nav a {
    display: grid;
    justify-items: center;
    gap: 2px;
    min-width: 44px;
    padding: 6px 6px;
    color: var(--ceniza);
    text-decoration: none;
    font-size: 0.7rem;
    border-radius: 3px;
  }
  nav a:hover, nav a.on { color: var(--estrella-viva); }
  nav a.on { background: rgba(240, 192, 104, 0.08); box-shadow: inset 0 -2px 0 var(--estrella); }
  /* En móviles estrechos el texto queda solo para lectores de pantalla. */
  @media (max-width: 400px) {
    nav a span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    nav a { padding: 10px 6px; }
  }
  footer { margin-top: 48px; text-align: center; border-top: 1px solid rgba(240, 192, 104, 0.15); padding-top: 12px; }
  footer p { margin: 4px 0; }
  .toast { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); border-color: var(--estrella); box-shadow: var(--sombra-luz); z-index: 10; }
  .loading { text-align: center; font-size: 2rem; margin-top: 30vh; animation: pulse 1.5s infinite; }
</style>
