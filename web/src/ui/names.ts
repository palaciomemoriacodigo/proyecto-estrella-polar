// Nombres legibles de dimensiones y elementos de catálogo, en el idioma actual.
import { game } from '../state/game.svelte';
import { t, tx } from '../i18n/i18n';

export function dimName(id: string): string {
  return tx(game.content?.dimensions.find((d) => d.id === id)?.name);
}

export function itemName(catalog: string, id: string, usePhrase = false): string {
  const item = game.content?.catalogs[catalog]?.items.find((i) => i.id === id);
  if (!item) return id;
  return usePhrase && item.phrase ? tx(item.phrase) : tx(item.name);
}

/** Nombre de una palabra para rotular dentro de un dibujo; si no lo hay, el nombre entero. */
export function itemShort(catalog: string, id: string): string {
  const item = game.content?.catalogs[catalog]?.items.find((i) => i.id === id);
  if (!item) return id;
  return tx(item.short ?? item.name);
}

/** «a», «a y b», «a, b y c» (o «and» en inglés). */
export function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')}${t('list.and')}${items[items.length - 1]}`;
}
