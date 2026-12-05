// Estado reactivo del juego (Svelte 5 runes). Única fuente de verdad en la UI.

import { play, type Cue } from '../lib/sound';
import { derive, indexOf, nextNode } from '../engine/engine';
import type { Content, Derived, Lang, PlayerState, Style } from '../engine/types';
import { MAX_SNAPSHOTS, MAX_STEPS, clearState, loadState, newState, saveState } from './storage';

class Game {
  content = $state.raw<Content | null>(null);
  state = $state<PlayerState | null>(null);
  error = $state<string | null>(null);
  /** Idioma elegido en la portada antes de crear la partida. */
  uiLang = $state<Lang | null>(null);

  derived: Derived | null = $derived(
    this.content && this.state ? derive(this.content, $state.snapshot(this.state) as PlayerState) : null,
  );

  get lang(): Lang {
    // Español siempre por defecto (D16); el inglés solo si alguien lo elige.
    return this.state?.settings.lang ?? this.uiLang ?? 'es';
  }

  async load(url: string) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      this.content = (await res.json()) as Content;
      this.state = loadState();
    } catch (e) {
      this.error = String(e);
    }
  }

  start(lang: Lang, style: Style, focus?: string) {
    this.state = newState(lang, style, this.content!.version, undefined, focus);
  }

  setFocus(focus: string | null) {
    const s = this.state!.settings;
    if (focus) s.focus = focus;
    else delete s.focus;
  }

  /** La adaptación a tu forma de jugar (D88): encendida salvo que la apagues. */
  setAdapt(on: boolean) {
    const s = this.state!.settings;
    if (on) delete s.adapt;
    else s.adapt = false;
  }

  /** Las preguntas a tu medida (D91): durante el viaje o solo en la rama, cuando tú quieras. */
  setDeep(later: boolean) {
    const s = this.state!.settings;
    if (later) s.deep = 'later';
    else delete s.deep;
  }

  /** Una sugerencia del búho que no quieres: no vuelve a salir. */
  dismissHint(id: string) {
    const s = this.state!.settings;
    if (!(s.hints ?? []).includes(id)) s.hints = [...(s.hints ?? []), id];
  }

  setSound(on: boolean) {
    const s = this.state!.settings;
    if (on) s.sound = true;
    else delete s.sound;
  }

  /** Accesorios ganados (por nivel alcanzado), en orden. */
  get gearUnlocked(): string[] {
    const lv = this.content?.progression.levels ?? [];
    const now = this.derived?.progression.level;
    const upTo = lv.findIndex((l) => l.id === now);
    return lv.slice(0, upTo + 1).flatMap((l) => (l.gear ? [l.gear] : []));
  }

  /** Accesorios que lleva el búho: los elegidos en Ajustes o, si no hay elección, todos los ganados. */
  get gearWorn(): string[] {
    const got = this.gearUnlocked;
    const chosen = this.state?.settings.gear;
    return chosen ? got.filter((g) => chosen.includes(g)) : got;
  }

  toggleGear(id: string) {
    const s = this.state!.settings;
    const worn = this.gearWorn;
    s.gear = worn.includes(id) ? worn.filter((g) => g !== id) : [...worn, id];
  }

  /** Movimiento: 'on', 'off' o, sin argumento, seguir al sistema (D55). */
  setMotion(m?: 'on' | 'off') {
    const s = this.state!.settings;
    if (m) s.motion = m;
    else delete s.motion;
  }

  /** Efecto de sonido, si el jugador lo tiene encendido. */
  sfx(cue: Cue) {
    play(cue, this.state?.settings.sound);
  }

  persist() {
    if (this.state) {
      this.state.contentVersion = this.content?.version ?? this.state.contentVersion;
      saveState($state.snapshot(this.state) as PlayerState);
    }
  }

  answer(qid: string, payload: { value?: number; options?: string[] }) {
    const s = this.state!;
    s.answers[qid] = { ...payload, at: new Date().toISOString() };
    s.skipped = s.skipped.filter((q) => q !== qid);
  }

  skip(qid: string) {
    const s = this.state!;
    if (!s.skipped.includes(qid)) s.skipped.push(qid);
  }

  note(qid: string, text: string) {
    const s = this.state!;
    if (text.trim()) s.notes[qid] = text;
    else delete s.notes[qid];
  }

  openSource(key: string) {
    const s = this.state!;
    if (!s.sourcesOpened.includes(key)) s.sourcesOpened.push(key);
  }

  takeSnapshot(label: string) {
    const s = this.state!;
    const at = new Date().toISOString();
    s.snapshots.push({
      id: `${at}-${Math.random().toString(36).slice(2, 7)}`,
      at,
      ...(label.trim() ? { label: label.trim() } : {}),
      answers: $state.snapshot(s.answers) as PlayerState['answers'],
    });
    if (s.snapshots.length > MAX_SNAPSHOTS) s.snapshots.splice(0, s.snapshots.length - MAX_SNAPSHOTS);
  }

  deleteSnapshot(id: string) {
    const s = this.state!;
    s.snapshots = s.snapshots.filter((x) => x.id !== id);
  }

  /** Pasos en marcha (sin cumplir). */
  get activeSteps() {
    return (this.state?.steps ?? []).filter((x) => !x.done);
  }

  addStep(text: string, prompt?: string): boolean {
    const s = this.state!;
    const max = this.content?.steps.max_active ?? 3;
    if (!text.trim() || this.activeSteps.length >= max) return false;
    const created = new Date().toISOString();
    s.steps.push({
      id: `${created}-${Math.random().toString(36).slice(2, 7)}`,
      text: text.trim().slice(0, 280),
      created,
      ...(prompt ? { prompt } : {}),
    });
    if (s.steps.length > MAX_STEPS) s.steps.splice(0, s.steps.length - MAX_STEPS);
    return true;
  }

  completeStep(id: string) {
    const step = this.state!.steps.find((x) => x.id === id);
    if (step && !step.done) step.done = new Date().toISOString();
  }

  /** Dejar un paso no es fallar: se quita sin dejar rastro. */
  dropStep(id: string) {
    const s = this.state!;
    s.steps = s.steps.filter((x) => x.id !== id);
  }

  toggleModifier(id: string) {
    const s = this.state!.settings;
    const on = s.modifiers ?? [];
    s.modifiers = on.includes(id) ? on.filter((x) => x !== id) : [...on, id];
  }

  markSeen(ids: string[]) {
    const s = this.state!;
    for (const id of ids) if (!s.seenAchievements.includes(id)) s.seenAchievements.push(id);
  }

  nextFor(lensId?: string): string | null {
    if (!this.content || !this.state) return null;
    return nextNode(indexOf(this.content), $state.snapshot(this.state) as PlayerState, lensId);
  }

  reset() {
    clearState();
    this.state = null;
  }

  replace(s: PlayerState) {
    this.state = s;
  }
}

export const game = new Game();
