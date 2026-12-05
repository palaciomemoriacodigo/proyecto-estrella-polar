<script lang="ts">
  // Red de cuidado (D90): cuando varias respuestas vienen bajas a la vez, el juego no
  // diagnostica ni insiste; recuerda una vez, con calma, que hablarlo con alguien ayuda más.
  import { game } from '../state/game.svelte';
  import { t } from '../i18n/i18n';
  import Say from './Say.svelte';
</script>

{#if game.derived?.care}
  <aside class="panel care" aria-label={t('care.title')}>
    <Say mood="idle" size={44}>
      <p class="care-title">{t('care.title')}</p>
      <p>{t('care.text')}</p>
    </Say>
  </aside>
{/if}

<style>
  .care { box-shadow: inset 4px 0 0 var(--escarcha), 0 6px 0 var(--tinta); }
  .care-title { font-weight: 700; margin: 0 0 4px; }
  .care :global(p) { margin: 0; }
</style>
