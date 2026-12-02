<script lang="ts" module>
  export interface Book {
    id: string;
    href: string;
    title: string;
    sub: string;
    color: string;
    icon?: string;
    sealed?: boolean;
    /** Ya abriste alguna de sus fuentes: lleva cinta de marcapáginas. */
    marked?: boolean;
    /** Rama completa: sello en el lomo. */
    done?: boolean;
  }
</script>

<script lang="ts">
  // Un estante del Grimorio: cada obra es un libro con el color de su región.
  // Los libros son enlaces; la madera y el adorno del extremo son decorativos.
  import { ICONS, hasIcon } from './icons';
  import { hash } from './worldLayout';
  import { crystal, pine } from './scene/shapes';
  import { t } from '../i18n/i18n';

  type Deco = 'bosque' | 'lagos' | 'cristales' | 'senales' | 'flores' | 'globo' | 'escalera';
  let { books, deco, label }: { books: Book[]; deco?: Deco; label: string } = $props();

  // Medidas deterministas: el mismo estante en cada visita.
  const size = (b: Book) => {
    const n = b.title.length;
    const longest = Math.max(...b.title.split(/\s+/).map((w) => w.length));
    const two = n > 15 && longest < n; // títulos largos con espacios: dos columnas en el lomo
    const chars = two ? Math.max(longest, Math.ceil(n / 2) + 2) : n;
    const w = (two ? 54 : 42) + Math.round(hash(b.id + ':w') * 8);
    const h = Math.max(140, Math.round(80 + chars * 8.4 + hash(b.id + ':h') * 22));
    return { w, h };
  };
  // Cada estante mide lo que su libro más alto (más hueco para sacarlo).
  const row = $derived(Math.max(...books.map((b) => size(b).h)) + 44);
  const aria = (b: Book) =>
    [b.title, b.sub, b.sealed ? t('lens.sealed') : '', b.done ? t('status.complete') : '', b.marked ? t('grimoire.marked') : '']
      .filter(Boolean)
      .join(' · ');
  const tree = pine(24, 44, 34);
  const cr1 = crystal(20, 56, 34, 13, -12);
  const cr2 = crystal(31, 56, 24, 10, 16);
</script>

<ul class="shelf" aria-label={label} style:--row="{row}px">
  {#each books as b (b.id)}
    {@const s = size(b)}
    <li>
      <a
        class="book"
        class:sealed={b.sealed}
        href={b.href}
        aria-label={aria(b)}
        title={`${b.title} · ${b.sub}`}
        style:--c={b.color}
        style:--w="{s.w}px"
        style:--h="{s.h}px"
      >
        {#if b.marked}<span class="ribbon" aria-hidden="true"></span>{/if}
        <span class="band top" aria-hidden="true"></span>
        {#if hasIcon(b.icon)}
          <svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={ICONS[b.icon]} /></svg>
        {/if}
        <span class="title" aria-hidden="true">{b.title}</span>
        {#if b.done}
          <svg class="seal" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="8.5" /><path d="M6 10.4 L 8.8 13 L 14 7.4" /></svg>
        {/if}
        <span class="band bottom" aria-hidden="true"></span>
      </a>
    </li>
  {/each}
  {#if deco}
    <li class="deco" aria-hidden="true">
      <svg viewBox="0 0 50 60" width="50" height="60">
        {#if deco === 'bosque'}
          <path class="ink leaf" d={tree.body} /><path class="lit" d={tree.light} />
          <path class="pot ink" d="M12 44 H 36 L 33 58 H 15 Z" />
        {:else if deco === 'lagos'}
          <path class="glass ink" d="M14 18 H 36 V 22 C 44 28, 44 52, 36 58 H 14 C 6 52, 6 28, 14 22 Z" />
          <path class="water" d="M9.5 34 C 18 31, 32 37, 40.5 34 C 41 44, 39 52, 35 56 H 15 C 11 52, 9 44, 9.5 34 Z" />
          <path class="fish" d="M20 45 C 24 41, 29 41, 31 45 C 29 49, 24 49, 20 45 Z M 31 45 L 35 42 V 48 Z" />
        {:else if deco === 'cristales'}
          <path class="cr-a ink" d={cr1.left} /><path class="cr-b ink" d={cr1.right} />
          <path class="cr-a ink" d={cr2.left} /><path class="cr-b ink" d={cr2.right} />
        {:else if deco === 'senales'}
          <path class="glow" d="M25 4 C 34 10, 34 24, 25 26 C 16 24, 16 10, 25 4 Z" />
          <path class="flame" d="M25 10 C 29 15, 29 21, 25 22 C 21 21, 21 15, 25 10 Z" />
          <path class="wick" d="M25 22 V 26" />
          <rect class="candle ink" x="19" y="26" width="12" height="24" rx="2" />
          <path class="plate ink" d="M10 52 H 40 L 37 58 H 13 Z" />
        {:else if deco === 'flores'}
          <path class="stem" d="M25 40 C 24 30, 18 24, 16 16 M 25 40 C 26 28, 32 22, 34 14 M 25 40 V 18" />
          <circle class="petal a" cx="16" cy="15" r="5" /><circle class="petal b" cx="34" cy="13" r="5" /><circle class="petal c" cx="25" cy="16" r="5.5" />
          <circle class="heart" cx="16" cy="15" r="1.8" /><circle class="heart" cx="34" cy="13" r="1.8" /><circle class="heart" cx="25" cy="16" r="2" />
          <path class="vase ink" d="M17 38 H 33 C 36 46, 36 52, 31 58 H 19 C 14 52, 14 46, 17 38 Z" />
        {:else if deco === 'globo'}
          <circle class="sea ink" cx="25" cy="26" r="17" />
          <path class="land" d="M14 20 C 18 14, 24 16, 24 22 C 24 28, 18 28, 16 32 C 12 30, 11 24, 14 20 Z M 30 30 C 34 26, 40 28, 39 34 C 36 38, 31 38, 30 30 Z M 28 12 C 32 11, 36 14, 34 17 C 31 18, 28 16, 28 12 Z" />
          <path class="arc" d="M8 26 C 8 38, 18 45, 27 45" />
          <path class="foot ink" d="M25 45 V 52 M 15 58 H 35 L 32 52 H 18 Z" />
        {:else if deco === 'escalera'}
          <path class="lad" d="M14 58 L 20 6 M 36 58 L 32 6 M 15.5 46 H 34.5 M 17 34 H 33.5 M 18.4 22 H 32.5 M 19.6 12 H 31.8" />
        {/if}
      </svg>
    </li>
    <li class="deco stack-books" aria-hidden="true">
      <span style:--c="#6b4a35"></span><span style:--c="#3f3150"></span>
    </li>
  {/if}
</ul>

<style>
  .shelf {
    --plank: 14px;
    list-style: none;
    margin: 0;
    padding: 0 12px;
    display: flex;
    flex-wrap: wrap;
    gap: 0 4px;
    border-radius: 6px;
    border: 3px solid var(--tinta);
    /* Fondo del mueble y una tabla por cada fila de libros. */
    background:
      repeating-linear-gradient(
        to bottom,
        transparent 0 calc(var(--row) - var(--plank)),
        #6b4a35 calc(var(--row) - var(--plank)) calc(var(--row) - var(--plank) + 3px),
        #57392a calc(var(--row) - var(--plank) + 3px) calc(var(--row) - 4px),
        var(--tinta) calc(var(--row) - 4px) var(--row)
      ),
      radial-gradient(120% 80% at 50% 0%, #33263a, #1d1622 70%);
    box-shadow: var(--sombra-dura);
  }
  li { height: var(--row); padding-bottom: var(--plank); display: flex; align-items: flex-end; }

  .book {
    position: relative;
    width: var(--w);
    height: var(--h);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 10px 0 0;
    border: 2.5px solid var(--tinta);
    border-bottom: none;
    border-radius: 4px 4px 0 0;
    color: var(--pergamino);
    text-decoration: none;
    background:
      linear-gradient(90deg, rgb(0 0 0 / 0.42), transparent 22%, rgb(255 255 255 / 0.13) 42%, transparent 62%, rgb(0 0 0 / 0.38)),
      color-mix(in oklab, var(--c) 40%, #1a1220);
    transition: transform 0.18s ease;
  }
  .book:hover, .book:focus-visible { transform: translateY(-10px); }
  .book:focus-visible { outline: 3px solid var(--estrella-viva); outline-offset: 3px; }
  .band { position: absolute; left: 0; right: 0; height: 5px; background: color-mix(in oklab, var(--c) 78%, #fff 8%); border-block: 1.5px solid var(--tinta); }
  .band.top { top: 0; border-top: none; height: 4px; }
  .band.bottom { bottom: 6px; }
  .ico { width: 22px; height: 22px; flex: none; margin-top: 2px; }
  .ico path { fill: none; stroke: var(--pergamino); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .title {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    font-family: var(--f-titulo);
    font-weight: 700;
    font-size: 15px;
    line-height: 1.08;
    text-align: center;
    text-shadow: 0 1px 0 var(--tinta);
    max-height: calc(var(--h) - 76px);
    overflow: hidden;
  }
  .seal { position: absolute; bottom: 16px; width: 20px; height: 20px; }
  .seal circle { fill: var(--pergamino); stroke: var(--tinta); stroke-width: 1.6; }
  .seal path { fill: none; stroke: var(--tinta); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .ribbon {
    position: absolute;
    top: -15px;
    right: 9px;
    width: 8px;
    height: 17px;
    background: var(--carmin);
    border: 1.5px solid var(--tinta);
    border-bottom: none;
    clip-path: polygon(0 0, 50% 30%, 100% 0, 100% 100%, 0 100%);
  }
  .sealed { filter: grayscale(0.85) brightness(0.8); border-style: dashed; }

  .deco { margin-left: auto; }
  .deco + .deco { margin-left: 2px; }
  .deco svg { display: block; overflow: visible; }
  .stack-books { flex-direction: column; justify-content: flex-end; gap: 0; }
  .stack-books span { display: block; width: 46px; height: 11px; background: var(--c); border: 2px solid var(--tinta); border-radius: 2px; }
  .stack-books span + span { width: 40px; margin-left: 3px; }

  .ink { stroke: var(--tinta); stroke-width: 2; stroke-linejoin: round; }
  .leaf { fill: #2f6b4a; }
  .lit { fill: #8ee05a; opacity: 0.35; }
  .pot { fill: #a8573a; }
  .glass { fill: rgb(143 184 255 / 0.16); }
  .water { fill: rgb(62 230 207 / 0.35); }
  .fish { fill: #ff8a3d; animation: swim 3.4s ease-in-out infinite; transform-origin: 27px 45px; }
  .cr-a { fill: #a98bff; }
  .cr-b { fill: #d9ccff; }
  .glow { fill: rgb(255 178 63 / 0.25); }
  .flame { fill: #ffb23f; transform-origin: 25px 22px; animation: flick 1.6s ease-in-out infinite; }
  .wick { stroke: var(--tinta); stroke-width: 1.5; }
  .candle { fill: var(--pergamino); }
  .plate { fill: #6b4a35; }
  .stem { fill: none; stroke: #2f6b4a; stroke-width: 2.2; stroke-linecap: round; }
  .petal { stroke: var(--tinta); stroke-width: 1.6; }
  .petal.a { fill: #ff4d8d; }
  .petal.b { fill: #ffb23f; }
  .petal.c { fill: #ff8ab3; }
  .heart { fill: var(--pergamino); }
  .vase { fill: #8fb8ff; }
  .sea { fill: #2c5d8a; }
  .land { fill: #8ee05a; stroke: var(--tinta); stroke-width: 1.2; }
  .arc { fill: none; stroke: #6b4a35; stroke-width: 3; stroke-linecap: round; }
  .foot { fill: #6b4a35; stroke-width: 2; }
  .lad { fill: none; stroke: #b98a5c; stroke-width: 3.2; stroke-linecap: round; }

  @keyframes swim { 50% { transform: translateX(-4px); } }
  @keyframes flick { 50% { transform: scale(0.88, 1.1); } }
</style>
