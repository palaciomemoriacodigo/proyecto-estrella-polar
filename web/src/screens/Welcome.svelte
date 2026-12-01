<script lang="ts">
  import { game } from '../state/game.svelte';
  import { router } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import Star from '../ui/Star.svelte';
  import type { Lang, Style } from '../engine/types';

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
    router.go({ name: 'travel' });
  }
</script>

{#if step === 'intro'}
  <section class="intro rise">
    <svg viewBox="0 0 200 160" class="hero" aria-hidden="true">
      <defs>
        <radialGradient id="halo">
          <stop offset="0%" stop-color="#f2c46d" stop-opacity="0.5" />
          <stop offset="100%" stop-color="#f2c46d" stop-opacity="0" />
        </radialGradient>
      </defs>
      <Star x={100} y={80} level={0.35} />
    </svg>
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
    <h1 class="setup-title">{t('setup.focus')}</h1>
    <p class="muted small">{t('setup.focus.help')}</p>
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
  .setup-title { font-size: 1.5rem; margin-bottom: 0; }
  .hero { width: 200px; height: 160px; margin: 0 auto; display: block; }
  .promises { list-style: none; padding: 0; margin: 1.2em 0 1.6em; display: grid; gap: 4px; }
  .big { min-width: 200px; font-size: 1.05rem; }
  .langswitch { margin-top: 2.5em; }
  .link { background: none; border: none; min-height: 44px; color: var(--ceniza); text-decoration: underline; font-weight: 400; padding: 0 8px; }
  .styles { display: grid; gap: 10px; }
  .card { display: grid; gap: 4px; text-align: left; justify-content: stretch; font-weight: 400; }
  .card[aria-checked='true'] { border-color: var(--estrella); box-shadow: var(--sombra-luz); }
  .card strong { font-family: var(--f-titulo); color: var(--estrella-viva); }
</style>
