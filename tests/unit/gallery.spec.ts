import { beforeEach, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useUiStore } from '@/stores/ui';
import { freshPicks, matchesArtwork, relatedImages } from '@/composables/gallery';
import { normalizeArticle } from '@/api/normalizer';

const item = (id: string, tag: string, model: string) => normalizeArticle({
  id, field_image: [{ uri: { url: '/example' } }],
  field_tags: [{ id: tag, name: tag }], field_model: { id: model, name: model },
  field_width: 400, field_height: 600, created: '2025-03-10T12:00:00Z'
});

const a = item('1', 'forest', 'model-a');
const b = item('2', 'river', 'model-a');
const c = item('3', 'forest', 'model-b');
const d = item('4', 'sky', 'model-c');

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
});

it('ranks shared subjects above model-only matches and skips the current image', () => {
  expect(relatedImages(a, [a, b, d, c, { ...c, id: '5', imageUrl: null }])).toEqual([c, b]);
});

it('fills random sets with unseen images first', () => {
  expect(freshPicks([a, b, c, d], [a, b], 3)).toEqual([c, d, a]);
});

it('combines model, shape and publication filters', () => {
  expect(matchesArtwork(a, 'model-a', 'portrait', '2025-03-09')).toBe(true);
  expect(matchesArtwork(a, 'model-b', '', '')).toBe(false);
  expect(matchesArtwork(a, '', 'landscape', '')).toBe(false);
  expect(matchesArtwork(a, '', '', '2025-03-11')).toBe(false);
  expect(matchesArtwork({ ...a, imageWidth: null }, '', 'square', '')).toBe(false);
});

it('restores display preferences but starts with safe images', () => {
  const ui = useUiStore();
  ui.toggleCompact();
  ui.setTheme('dark');
  const restored = useUiStore(createPinia());
  expect(restored.compact).toBe(true);
  expect(restored.theme).toBe('dark');
  expect(restored.nsfwFilter).toBe('safe');
});
