import { beforeEach, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { normalizeArticle } from '@/api/normalizer';
import { useRecentStore } from '@/stores/recent';
import { useUiStore } from '@/stores/ui';

function artwork(id: string, preview = '/small.jpg?itok=example') {
  return normalizeArticle({
    id, title: 'Image', field_image: [{ uri: { url: '/full.jpg' }, image_style_uri: { large: preview } }]
  });
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  setActivePinia(createPinia());
});

it('remembers explicit choices but does not persist overrides from links', () => {
  const ui = useUiStore();
  ui.setNsfwFilter('all');
  window.history.replaceState(null, '', '/?nsfw=safe');
  ui.loadFromUrlParams();
  expect(ui.nsfwFilter).toBe('safe');
  const next = useUiStore(createPinia());
  expect(next.nsfwFilter).toBe('all');
  next.clearAllFilters();
  expect(useUiStore(createPinia()).nsfwFilter).toBe('safe');
});

it('keeps the newest 20 previews without duplicates and clears local history', () => {
  const recent = useRecentStore();
  for (let i = 0; i <= 20; i++) recent.record(artwork(String(i)));
  recent.record(artwork('4'));
  const restored = useRecentStore(createPinia());
  expect(restored.items).toHaveLength(20);
  expect(restored.items[0].id).toBe('4');
  expect(new Set(restored.items.map(item => item.id)).size).toBe(20);
  restored.forget('4');
  expect(restored.items[0].id).toBe('20');
  restored.clear();
  expect(useRecentStore(createPinia()).items).toEqual([]);
});

it('retains signed thumbnail URLs separately from the original and rejects other hosts', () => {
  expect(artwork('1').thumbnailUrl).toContain('/small.jpg?itok=example');
  expect(artwork('1').imageUrl).toContain('/full.jpg');
  expect(artwork('2', 'https://other.invalid/img').thumbnailUrl).toBeUndefined();
});
