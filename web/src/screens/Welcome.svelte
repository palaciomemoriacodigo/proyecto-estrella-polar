<script lang="ts">
  import { game } from '../state/game.svelte';
  import { router } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import type { Lang, Style } from '../engine/types';
  import Guide from '../ui/Guide.svelte';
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
  <section class="intro rise">
    <div class="hero-wrap">
    <svg viewBox="0 0 320 190" class="hero" aria-hidden="true">
      <!-- Un camino que sube entre montañas hasta una bandera: el viaje del juego. -->
      <path class="m far" d="M0 150 L60 92 L104 128 L160 50 L214 120 L256 86 L320 140 V190 H0Z" />
      <path class="m near" d="M0 190 V164 Q60 132 120 158 T240 150 Q290 136 320 152 V190Z" />
      <path class="trail" d="M70 188 C 90 170, 150 176, 140 150 S 170 120, 160 96 S 158 66, 160 52" />
      <circle class="stop" cx="140" cy="150" r="7" />
      <circle class="stop lit" cx="160" cy="96" r="7" />
      <path class="flag-pole" d="M160 52 V18" />
      <path class="flag" d="M160 19 L186 27 L160 35 Z" />
    </svg>
      <div class="perch"><Guide size={66} /></div>
      <p class="hello" aria-hidden="true">{t('guide.hello')}</p>
    </div>
    <h1>{t('app.title')}</h1>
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
  .intro { text-align: center; padding-top: 6vh; }
  .setup-title { font-size: 1.6rem; }
  .hero-wrap { position: relative; width: min(320px, 90%); margin: 0 auto 4px; }
  .hero { width: 100%; height: auto; display: block; overflow: visible; }
  /* El búho espera al pie del sendero, con su saludo en un bocadillo pequeño. */
  .perch { position: absolute; left: 2%; bottom: 0; }
  .hello {
    position: absolute;
    left: 0;
    bottom: 80px;
    white-space: nowrap;
    margin: 0;
    padding: 6px 10px;
    font-family: var(--f-titulo);
    font-weight: 700;
    font-size: 1rem;
    line-height: 1.1;
    color: var(--tinta);
    background: var(--pergamino);
    border: 2.5px solid var(--tinta);
    border-radius: 12px 12px 12px 3px;
    box-shadow: 0 4px 0 var(--tinta);
    animation: rise 420ms ease 600ms both;
  }
  .m.far { fill: #241a30; stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .m.near { fill: #150f1e; }
  .trail { fill: none; stroke: var(--pergamino); stroke-width: 3; stroke-dasharray: 7 8; stroke-linecap: round; animation: march 1.2s linear infinite; }
  @keyframes march { to { stroke-dashoffset: -30; } }
  .stop { fill: var(--tinta); stroke: var(--pergamino); stroke-width: 3; }
  .stop.lit { fill: var(--estrella); stroke: var(--tinta); }
  .flag-pole { stroke: var(--pergamino); stroke-width: 3; stroke-linecap: round; }
  .flag { fill: var(--carmin); stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
  .intro h1 { font-size: clamp(2.6rem, 11vw, 3.6rem); }
  .promises { list-style: none; padding: 0; margin: 1.2em 0 1.6em; display: grid; gap: 4px; }
  .big { min-width: 200px; font-size: 1.05rem; }
  .langswitch { margin-top: 2.5em; }
  .link { background: none; border: none; min-height: 44px; color: var(--ceniza); text-decoration: underline; font-weight: 400; padding: 0 8px; }
  .styles { display: grid; gap: 10px; }
  .card { display: grid; gap: 4px; text-align: left; justify-content: stretch; font-weight: 400; }
  .card[aria-checked='true'] { border-color: var(--estrella); box-shadow: var(--sombra-luz); }
  .card strong { font-family: var(--f-titulo); color: var(--estrella-viva); }
</style>
