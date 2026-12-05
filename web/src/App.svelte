<script lang="ts">
  import { calm } from './lib/motion';
  import { game } from './state/game.svelte';
  import { router, href } from './lib/router.svelte';
  import { startClock } from './lib/daytime.svelte';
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
  import Plan from './screens/Plan.svelte';
  import Exercise from './screens/Exercise.svelte';
  import Prologue from './screens/Prologue.svelte';
  import Guide from './ui/Guide.svelte';
  import Loading from './ui/Loading.svelte';
  import Backdrop from './ui/Backdrop.svelte';
  import Icon from './ui/Icon.svelte';
  import { cubicOut } from 'svelte/easing';

  game.load(`${import.meta.env.BASE_URL}content.json`);
  // La luz del juego sigue la hora del jugador (D50).
  $effect(() => startClock());
  // Movimiento elegido por el jugador (D55): <html data-motion="on|off">; sin elección, el sistema.
  $effect(() => {
    const m = game.state?.settings.motion;
    if (m) document.documentElement.dataset.motion = m;
    else delete document.documentElement.dataset.motion;
  });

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
  const levelNum = $derived(level && game.content ? game.content.progression.levels.findIndex((l) => l.id === level.id) + 1 : 1);
  // Avance dentro del nivel actual, para la barra del HUD.
  const levelPct = $derived.by(() => {
    const p = game.derived?.progression;
    if (!p || !level) return 0;
    return p.next_level_xp ? (p.xp - level.xp) / (p.next_level_xp - level.xp) : 1;
  });
  const screenKey = $derived(JSON.stringify(router.route));
  // El iris se mide en píxeles y se centra en lo que se ve, aunque la pantalla sea
  // muy alta (el mapa) o se desplace al montarse (el mapa se coloca en el búho).
  function iris(node: HTMLElement) {
    const still = calm();
    return {
      duration: still ? 0 : 520,
      easing: cubicOut,
      tick: (k: number) => {
        if (k >= 1) {
          node.style.clipPath = '';
          return;
        }
        const r = node.getBoundingClientRect();
        const cx = innerWidth / 2 - r.left;
        const cy = innerHeight * 0.42 - r.top;
        const R = Math.hypot(innerWidth, innerHeight) * 0.62;
        node.style.clipPath = `circle(${(k * R).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
      },
    };
  }

  const NAV = [
    { route: 'plan', icon: 'paso', key: 'nav.plan' },
    { route: 'cenital', icon: 'cenital', key: 'nav.cenital' },
    { route: 'grimoire', icon: 'grimorio', key: 'nav.grimoire' },
    { route: 'journal', icon: 'diario', key: 'nav.journal' },
  ] as const;
</script>

<Backdrop />

{#if game.error}
  <Loading failed><p class="panel" role="alert">No se pudo cargar el contenido / Content failed to load: {game.error}</p></Loading>
{:else if !game.content}
  <Loading />
{:else if !game.state}
  <main><Welcome /></main>
{:else}
  <header class="hud no-print">
    <a href={href({ name: 'tree' })} class="badge-lvl" aria-label="{t('hud.level', { n: levelNum })} · {t('nav.tree')}">
      <span class="portrait" aria-hidden="true"><Guide size={60} /></span>
      <span class="lvl-num" aria-hidden="true">{levelNum}</span>
    </a>
    {#if level && game.derived}
      <div class="lvl">
        <span class="lvl-name">{tx(level.name)}</span>
        <span class="xp-bar" aria-hidden="true"><span style:width="{Math.round(levelPct * 100)}%"></span></span>
        <span class="xp small">{game.derived.progression.xp}{#if game.derived.progression.next_level_xp}<span class="xp-next">{` / ${game.derived.progression.next_level_xp}`}</span>{/if} XP</span>
      </div>
    {/if}
    <nav>
      <!-- En el móvil, el mapa es la primera pestaña; en escritorio se llega por el retrato. -->
      <a href={href({ name: 'tree' })} class="tab-home" class:on={router.route.name === 'tree'}><Icon name="cumbre" size={20} /><span>{t('nav.tree')}</span></a>
      {#each NAV as n}
        <a href={href({ name: n.route })} class:on={router.route.name === n.route}>
          <Icon name={n.icon} size={20} /><span>{t(n.key)}</span>
        </a>
      {/each}
      <a href={href({ name: 'settings' })} class:on={router.route.name === 'settings'} aria-label={t('nav.settings')}><Icon name="ajustes" size={20} /><span class="tab-only" aria-hidden="true">{t('nav.settings')}</span></a>
    </nav>
  </header>

  <main class:wide={router.route.name === 'tree'}>
    <!-- Cada pantalla entra con un iris que se abre, como entre escenas de un juego. -->
    {#key screenKey}
    <div class="screen" in:iris>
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
    {:else if router.route.name === 'plan'}
      <Plan />
    {:else if router.route.name === 'exercise'}
      <Exercise id={router.route.id} />
    {:else if router.route.name === 'prologue'}
      <Prologue />
    {:else if router.route.name === 'settings'}
      <Settings />
    {:else}
      <Tree />
    {/if}
    </div>
    {/key}
  </main>

  <footer class="muted small no-print">
    <p>{t('intro.mirror')} · {t('intro.private')}</p>
    <p><a href="https://github.com/palaciomemoriacodigo/proyecto-estrella-polar" rel="noopener">{t('footer.source')}</a> · v{game.content.version}</p>
  </footer>

  {#if toast}
    <div class="toast panel rise no-print" role="status">{t('reward.achievement')}: <strong>{toast}</strong></div>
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
    border-bottom: 3px solid var(--tinta);
    background: rgba(18, 13, 24, 0.92);
    position: sticky;
    top: 0;
    z-index: 5;
    backdrop-filter: blur(6px);
  }
  /* Retrato del búho con sus accesorios y el número de nivel, como en un RPG. */
  .badge-lvl {
    position: relative;
    display: block;
    width: 50px;
    height: 50px;
    text-decoration: none;
  }
  .portrait {
    position: absolute;
    inset: 0;
    display: grid;
    justify-items: center;
    border-radius: 50%;
    overflow: hidden;
    border: 3px solid var(--tinta);
    background: radial-gradient(circle at 50% 38%, #3a2c48, #1d1526 72%);
    box-shadow: inset 0 0 0 2px var(--carmin), 0 4px 0 var(--tinta);
  }
  .portrait :global(svg) { position: absolute; left: 50%; top: 0; transform: translateX(-50%); }
  .portrait :global(.bob) { animation: none; }
  .lvl-num {
    position: absolute;
    right: -6px;
    bottom: -5px;
    min-width: 24px;
    height: 24px;
    padding: 0 5px;
    display: grid;
    place-items: center;
    border-radius: 99px;
    background: var(--carmin);
    border: 2.5px solid var(--tinta);
    box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.35);
    color: #1a060c;
    font-family: var(--f-titulo);
    font-weight: 800;
    font-size: 0.95rem;
    line-height: 1;
  }
  .badge-lvl:hover .portrait, .badge-lvl:focus-visible .portrait { box-shadow: inset 0 0 0 2px var(--estrella), 0 4px 0 var(--tinta); }
  .lvl { display: grid; gap: 3px; min-width: 0; }
  /* El nombre del nivel se ve entero: si no cabe, pasa a dos líneas. */
  .lvl-name { font-family: var(--f-titulo); font-weight: 700; color: var(--pergamino); font-size: 1.02rem; line-height: 1.02; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .xp-bar { display: block; height: 10px; max-width: 170px; background: var(--tinta); border: 2px solid var(--tinta); border-radius: 99px; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(239, 230, 216, 0.15); }
  .xp-bar { position: relative; }
  .xp-bar > span { display: block; height: 100%; border-radius: 99px; background: var(--ambar); box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.4); }
  /* Marcas cada cuarto: se ve cuánto falta de un vistazo. */
  .xp-bar::after { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 calc(25% - 2px), rgba(10, 7, 13, 0.55) calc(25% - 2px) 25%); }
  .xp { color: var(--ceniza); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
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
  nav a:hover, nav a.on { color: var(--estrella); }
  nav a.on { background: var(--piedra); box-shadow: inset 0 -3px 0 var(--estrella); }
  .tab-only, .tab-home { display: none; }
  /* En el móvil, la navegación es una barra de pestañas al pie, al alcance del pulgar
     (D79): arriba quedan el retrato, el nivel entero y la experiencia. */
  @media (max-width: 640px) {
    .hud { grid-template-columns: auto 1fr; backdrop-filter: none; background: rgba(18, 13, 24, 0.97); }
    nav {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 20;
      display: grid; grid-template-columns: repeat(6, 1fr); gap: 0;
      padding: 4px 4px env(safe-area-inset-bottom);
      background: rgba(18, 13, 24, 0.97); border-top: 3px solid var(--tinta);
      box-shadow: 0 -4px 0 rgba(10, 7, 13, 0.35);
    }
    nav a { min-width: 0; padding: 7px 2px 6px; font-size: 0.66rem; line-height: 1.1; text-align: center; border-radius: 8px; }
    nav a span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    nav a.on { box-shadow: inset 0 3px 0 var(--estrella); }
    .tab-only { display: block; }
    .tab-home { display: grid; }
    .toast { bottom: calc(var(--tabbar) + 14px); }
    /* Con una pregunta en pantalla, la barra de responder ocupa el sitio de las pestañas (D84). */
    :global(html[data-play]) nav { display: none; }
  }
  @media (max-width: 360px) {
    .xp-next { display: none; }
    nav a { font-size: 0.6rem; }
  }
  footer { margin-top: 48px; text-align: center; border-top: 2px dashed var(--grieta); padding-top: 12px; }
  footer p { margin: 4px 0; }
  .toast { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); background: var(--ambar); color: #241400; z-index: 10; }
</style>
