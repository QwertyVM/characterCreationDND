import {
  CharacterSummary,
  CompendiumBootstrap,
  ComputedCharacterSheet,
  LevelUpClassOption,
  LevelUpPlan,
  SpellDto,
  StepErrorsMap,
} from '../types/api';

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      Array.isArray(data.details) && data.details.length > 0
        ? data.details.join(' · ')
        : data.error || `Error HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export const api = {
  getBootstrap: () => apiFetch<CompendiumBootstrap>('/api/compendium/bootstrap'),

  searchSpells: (params: { classId?: string; level?: number; maxLevel?: number; q?: string }) => {
    const qs = new URLSearchParams();
    if (params.classId) qs.set('class', params.classId);
    if (params.level !== undefined) qs.set('level', String(params.level));
    if (params.maxLevel !== undefined) qs.set('maxLevel', String(params.maxLevel));
    if (params.q) qs.set('q', params.q);
    return apiFetch<SpellDto[]>(`/api/compendium/spells?${qs.toString()}`);
  },

  getSpell: (id: string) => apiFetch<SpellDto>(`/api/compendium/spells/${id}`),

  listCharacters: () => apiFetch<CharacterSummary[]>('/api/characters'),

  getCharacter: (id: string) => apiFetch<ComputedCharacterSheet>(`/api/characters/${id}`),

  rollAbilities: () =>
    apiFetch<{ scores: number[]; details: { rolls: number[]; dropped: number; total: number }[] }>(
      '/api/characters/roll-abilities',
      { method: 'POST' }
    ),

  rollTrinket: () =>
    apiFetch<{ roll: number; text: string }>('/api/characters/roll-trinket', { method: 'POST' }),

  previewLevel1: (payload: unknown) =>
    apiFetch<{
      valid: boolean;
      errors: string[];
      stepErrors: StepErrorsMap;
      sheet: ComputedCharacterSheet | null;
    }>('/api/characters/preview-level1', { method: 'POST', body: JSON.stringify(payload) }),

  createCharacter: (payload: unknown) =>
    apiFetch<ComputedCharacterSheet>('/api/characters', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteCharacter: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/characters/${id}`, { method: 'DELETE' }),

  exportCharacter: (id: string) =>
    apiFetch<{ exportedAt: string; sheet: ComputedCharacterSheet }>(`/api/characters/${id}/export`),

  getLevelUpClasses: (id: string) =>
    apiFetch<{
      currentTotalLevel: number;
      nextTotalLevel: number;
      isEpicPost20: boolean;
      classes: LevelUpClassOption[];
    }>(`/api/characters/${id}/level-up/classes`),

  getLevelUpOptions: (id: string, classId: string, subclassId?: string) => {
    const qs = new URLSearchParams({ classId });
    if (subclassId) qs.set('subclassId', subclassId);
    return apiFetch<LevelUpPlan>(`/api/characters/${id}/level-up/options?${qs.toString()}`);
  },

  rollLevelUpHp: (id: string, classId: string) =>
    apiFetch<{ hitDie: number; roll: number; conMod: number; totalGain: number }>(
      `/api/characters/${id}/level-up/roll-hp`,
      { method: 'POST', body: JSON.stringify({ classId }) }
    ),

  applyLevelUp: (id: string, payload: unknown) =>
    apiFetch<ComputedCharacterSheet>(`/api/characters/${id}/level-up`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  undoLastLevel: (id: string) =>
    apiFetch<ComputedCharacterSheet>(`/api/characters/${id}/level-up/undo`, { method: 'POST' }),

  patchState: (id: string, patch: Record<string, unknown>) =>
    apiFetch<ComputedCharacterSheet>(`/api/characters/${id}/state`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
};
