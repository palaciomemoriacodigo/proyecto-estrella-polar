<script lang="ts">
  import { game } from '../state/game.svelte';
  import { router } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import type { Lang, Style } from '../engine/types';
  import Guide from '../ui/Guide.svelte';
  import Piece from '../ui/scene/Piece.svelte';
  import { cloud } from '../ui/scene/shapes';
  import Sky from '../ui/Sky.svelte';
  import Say from '../ui/Say.svelte';

  let step = $state<'intro' | 'setup'>('intro');
  let lang = $state<Lang>('es');
  let style = $state<Style>('equilibrado');
  let focus = $state<string | null>(null);
  // Rumbos: constelaciones con invitación y alguna rama jugable.
  const rumbos = $derived(
    [...game.content!.groups]
      .sort((a, b) => a.order - b.order)
      .filter((g) => g.invite && game.content!.lenses.some((l) => l.group === g.id && l.status === 'active')),
  );

  // Mientras se elige idioma, la portada ya habla en ese idioma.
  $effect(() => {
    game.uiLang = lang;
    document.documentElement.lang = lang;
  });

  function begin() {
    game.start(lang, style, focus ?? undefined);
    router.go({ name: 'prologue' });
  }
</script>

{#if step === 'intro'}
  <section class="title-screen">
    <h1 class="wordmark"><span>{t('app.title')}</span></h1>
    <!-- Pantalla de título: el viaje entero en una escena. Del campamento, en primer
         plano, sale el camino que cruza las cinco regiones hasta la montaña. -->
    <div class="scene" aria-hidden="true">
      <svg viewBox="0 0 360 380" preserveAspectRatio="xMidYMax slice">
        <defs>
          <radialGradient id="ts-glow" cx="0.57" cy="0.22" r="0.55">
            <stop offset="0" stop-color="#3ee6cf" stop-opacity="0.26" />
            <stop offset="1" stop-color="#3ee6cf" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="ts-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#241a33" />
            <stop offset="1" stop-color="#0d0912" />
          </linearGradient>
        </defs>
        <rect width="360" height="380" fill="url(#ts-glow)" />
        <Sky cx={66} cy={66} r={14} low={118} />
        <path class="cloud drift" d={cloud(306, 86, 74)} />
        <path class="cloud drift slow" d={cloud(54, 130, 58)} />
        <!-- sierra lejana y la montaña de la cumbre -->
        <path class="range" d="M-10 226 L36 168 L80 196 L124 150 L166 186 L250 152 L296 182 L336 140 L370 172 V260 H-10 Z" />
        <path class="peak" d="M100 242 L190 92 Q 205 66 220 92 L320 242 Z" />
        <path class="peak-light" d="M205 74 Q 214 80 220 92 L320 242 L246 242 Z" />
        <path class="snow" d="M176 116 L190 92 Q 205 66 220 92 L234 114 L222 108 L212 122 L204 108 L192 124 L184 110 Z" />
        <path class="pole" d="M205 74 V 32" />
        <path class="flag wave" d="M205 32 L 236 42 L 205 53 Z" />
        <!-- tierra y el camino, que se estrecha hacia la montaña -->
        <path d="M-10 238 Q 90 222 180 238 T 370 234 V 380 H -10 Z" fill="url(#ts-ground)" />
        <path class="road" d="M120 380 C 98 344, 236 322, 214 294 S 176 262, 203 240 L 211 240 C 188 262, 252 290, 238 298 S 150 344, 250 380 Z" />
        <path class="road-dash" d="M185 380 C 168 346, 248 320, 226 296 S 182 262, 207 240" />
        <!-- las cinco regiones, de lejos a cerca, junto al camino -->
        <Piece biome="flores" kind="blossom" x={276} y={252} scale={0.34} />
        <Piece biome="senales" kind="crossroads" x={150} y={262} scale={0.34} flip />
        <Piece biome="cristales" kind="geode" x={300} y={304} scale={0.44} />
        <Piece biome="lagos" kind="lake" x={84} y={308} scale={0.5} />
        <Piece biome="bosque" kind="grove" x={34} y={378} scale={0.8} />
        <Piece biome="bosque" kind="pine" x={344} y={378} scale={1.7} />
        <!-- campamento en primer plano y el búho al pie del camino -->
        <g transform="translate(300 370) scale(0.85)">
          <path class="tent" d="M -34 0 L 0 -50 L 34 0 Z" /><path class="tent-door" d="M -8 0 L 0 -21 L 8 0 Z" />
        </g>
        <circle class="fire-glow" cx="250" cy="362" r="22" />
        <path class="log" d="M 238 368 l 24 -7 M 240 361 l 22 7" />
        <path class="flame" d="M 250 364 C 240 357, 246 346, 250 336 C 254 346, 260 355, 250 364 Z" />
        <circle class="ff" cx="140" cy="210" r="2.2" /><circle class="ff" cx="262" cy="196" r="2" style="animation-delay: -1.3s" /><circle class="ff" cx="58" cy="252" r="1.8" style="animation-delay: -2.2s" />
        <g transform="translate(160 318)"><Guide size={54} /></g>
      </svg>
      <p class="hello">{t('guide.hello')}</p>
    </div>
    <div class="start panel">
      <p class="lore">{t('intro.premise')}</p>
      <ul class="promises muted small">
        <li>{t('intro.mirror')}</li>
        <li>{t('intro.private')}</li>
        <li>{t('intro.free')}</li>
      </ul>
    <button class="primary big" onclick={() => (step = 'setup')}>{t('intro.start')}</button>
    <p class="langswitch small">
      {#if lang === 'es'}
        <button class="link" lang="en" onclick={() => (lang = 'en')}>Read in English</button>
      {:else}
        <button class="link" lang="es" onclick={() => (lang = 'es')}>Leer en español</button>
      {/if}
    </p>
    </div>
  </section>
{:else}
  <section class="stack rise">
    <Say>
      <h1 class="setup-title">{t('setup.focus')}</h1>
      <p class="muted small">{t('setup.focus.help')}</p>
    </Say>
    <div class="styles" role="radiogroup" aria-label={t('setup.focus')}>
      {#each rumbos as g (g.id)}
        <button class="panel card" role="radio" aria-checked={focus === g.id} onclick={() => (focus = g.id)}>
          <strong>{tx(g.invite!)}</strong><span class="muted small">{tx(g.name)} · {tx(g.description!)}</span>
        </button>
      {/each}
      <button class="panel card" role="radio" aria-checked={focus === null} onclick={() => (focus = null)}>
        <strong>{t('setup.focus.none')}</strong><span class="muted small">{t('setup.focus.none.help')}</span>
      </button>
    </div>

    <h2>{t('setup.style')}</h2>
    <p class="muted small">{t('setup.style.help')}</p>
    <div class="styles" role="radiogroup" aria-label={t('setup.style')}>
      <button class="panel card" role="radio" aria-checked={style === 'explorador'} onclick={() => (style = 'explorador')}>
        <strong>{t('style.explorador')}</strong><span class="muted small">{t('style.explorador.help')}</span>
      </button>
      <button class="panel card" role="radio" aria-checked={style === 'equilibrado'} onclick={() => (style = 'equilibrado')}>
        <strong>{t('style.equilibrado')}</strong><span class="muted small">{t('style.equilibrado.help')}</span>
      </button>
      <button class="panel card" role="radio" aria-checked={style === 'cronista'} onclick={() => (style = 'cronista')}>
        <strong>{t('style.cronista')}</strong><span class="muted small">{t('style.cronista.help')}</span>
      </button>
    </div>
    <p class="muted small">{t('setup.changeable')}</p>
    <button class="primary big" onclick={begin}>{t('setup.go')}</button>
  </section>
{/if}

<style>
  /* Pantalla de título: rótulo arriba, la escena en medio y el arranque abajo. */
  .title-screen { display: flex; flex-direction: column; min-height: calc(100svh - 60px); text-align: center; }
  .wordmark { margin: 18px 0 0; font-size: clamp(3rem, 15vw, 4.4rem); line-height: 0.95; animation: slam 700ms cubic-bezier(0.2, 1.4, 0.4, 1) both; }
  .wordmark span { display: inline-block; text-shadow: 3px 3px 0 var(--carmin), 6px 6px 0 var(--tinta); -webkit-text-stroke: 1px var(--tinta); }
  @keyframes slam { from { transform: scale(1.6); opacity: 0; } to { transform: none; opacity: 1; } }
  .scene { position: relative; flex: 1; min-height: max(290px, 42vh); width: calc(100% + 32px); max-width: 480px; margin: -6px auto 0; align-self: center; }
  .scene svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  /* En pantallas anchas la escena se funde con el fondo por los lados en vez de cortarse. */
  @media (min-width: 560px) {
    .scene {
      -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
      mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
    }
  }
  .cloud { fill: #2f2442; stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
  .drift { animation: drift 14s ease-in-out infinite alternate; }
  .drift.slow { animation-duration: 20s; }
  @keyframes drift { from { transform: translateX(-10px); } to { transform: translateX(12px); } }
  .range { fill: #1f172b; stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .peak { fill: #34284a; stroke: var(--tinta); stroke-width: 3.5; stroke-linejoin: round; }
  .peak-light { fill: #463862; }
  .snow { fill: var(--pergamino); stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .pole { stroke: var(--pergamino); stroke-width: 3.5; stroke-linecap: round; }
  .flag { fill: var(--carmin); stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
  .wave { transform-box: fill-box; transform-origin: left; animation: wave 1.8s ease-in-out infinite; }
  @keyframes wave { 0%, 100% { transform: scaleX(1); } 50% { transform: scaleX(0.84) skewY(-5deg); } }
  .road { fill: #4a3b4c; stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .road-dash { fill: none; stroke: rgba(239, 230, 216, 0.4); stroke-width: 2; stroke-dasharray: 5 9; stroke-linecap: round; }
  .tent { fill: #c45a4a; stroke: var(--tinta); stroke-width: 3.5; stroke-linejoin: round; }
  .tent-door { fill: var(--tinta); }
  .log { stroke: #6b4a35; stroke-width: 6; stroke-linecap: round; }
  .flame { fill: var(--ambar); stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; transform-box: fill-box; transform-origin: bottom; animation: flicker 0.9s ease-in-out infinite alternate; }
  @keyframes flicker { from { transform: scale(1, 1); } to { transform: scale(0.9, 1.12) skewX(-4deg); } }
  .fire-glow { fill: var(--ambar); opacity: 0.22; animation: glow 2.4s ease-in-out infinite; }
  @keyframes glow { 0%, 100% { opacity: 0.16; } 50% { opacity: 0.32; } }
  .ff { fill: #3ee6cf; animation: ff 3.4s ease-in-out infinite; }
  @keyframes ff { 0%, 100% { transform: translate(0, 0); opacity: 0.2; } 50% { transform: translate(4px, -7px); opacity: 1; } }
  /* Saludo del búho: bocadillo pequeño sobre él. */
  .hello {
    position: absolute; right: 52%; bottom: 76px;
    margin: 0; padding: 6px 10px;
    font-family: var(--f-titulo); font-weight: 700; font-size: 1rem; line-height: 1.1; white-space: nowrap;
    color: var(--tinta); background: var(--pergamino);
    border: 2.5px solid var(--tinta); border-radius: 12px 12px 3px 12px;
    box-shadow: 0 4px 0 var(--tinta);
    animation: rise 420ms ease 900ms both;
  }
  .start { display: grid; justify-items: center; gap: 4px; margin-top: -8px; }
  .start .lore { margin: 0; }
  .promises { list-style: none; padding: 0; margin: 0.6em 0 1em; display: grid; gap: 4px; }
  .big { min-width: 200px; font-size: 1.05rem; }
  .langswitch { margin: 0.4em 0 0; }
  .link { background: none; border: none; min-height: 44px; color: var(--ceniza); text-decoration: underline; font-weight: 400; padding: 0 8px; }
  .styles { display: grid; gap: 10px; }
  .card { display: grid; gap: 4px; text-align: left; justify-content: stretch; font-weight: 400; }
  .card[aria-checked='true'] { border-color: var(--estrella); box-shadow: var(--sombra-luz); }
  .card strong { font-family: var(--f-titulo); color: var(--estrella-viva); }
</style>
