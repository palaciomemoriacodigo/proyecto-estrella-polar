<script lang="ts">
  import { game } from '../state/game.svelte';
  import { router } from '../lib/router.svelte';
  import { t } from '../i18n/i18n';
  import Star from '../ui/Star.svelte';
  import type { Lang, Style } from '../engine/types';

  let step = $state<'intro' | 'setup'>('intro');
  let lang = $state<Lang>(game.lang);
  let style = $state<Style>('equilibrado');

  // Mientras se elige idioma, la portada ya habla en ese idioma.
  $effect(() => {
    game.uiLang = lang;
    document.documentElement.lang = lang;
  });

  function begin() {
    game.start(lang, style);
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
  </section>
{:else}
  <section class="stack rise">
    <h2>{t('setup.lang')}</h2>
    <div class="row" role="radiogroup" aria-label={t('setup.lang')}>
      <button class="chip" role="radio" aria-checked={lang === 'es'} onclick={() => (lang = 'es')}>Español</button>
      <button class="chip" role="radio" aria-checked={lang === 'en'} onclick={() => (lang = 'en')}>English</button>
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
  .hero { width: 200px; height: 160px; margin: 0 auto; display: block; }
  .promises { list-style: none; padding: 0; margin: 1.2em 0 1.6em; display: grid; gap: 4px; }
  .big { min-width: 200px; font-size: 1.05rem; }
  .styles { display: grid; gap: 10px; }
  .card { display: grid; gap: 4px; text-align: left; justify-content: stretch; font-weight: 400; }
  .card[aria-checked='true'] { border-color: var(--estrella); box-shadow: var(--sombra-luz); }
  .card strong { font-family: var(--f-titulo); color: var(--estrella-viva); }
</style>
