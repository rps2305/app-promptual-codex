import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { expect, it } from 'vitest';
import ArtworkActions from '@/components/ArtworkActions.vue';
import { normalizeArticle } from '@/api/normalizer';
import { useArticlesStore } from '@/stores/articles';
import { useAuthStore } from '@/stores/auth';

it('opens curator login and keeps favorites tied to the displayed artwork', async () => {
  localStorage.clear();
  const pinia = createPinia();
  const wrapper = mount(ArtworkActions, {
    props: { article: normalizeArticle({ id: 'one' }) },
    global: { plugins: [pinia] }
  });
  const favorite = () => wrapper.get('[aria-label="Favorite"]');
  await favorite().trigger('click');
  expect(favorite().attributes('aria-pressed')).toBe('true');
  await wrapper.setProps({ article: normalizeArticle({ id: 'two' }) });
  expect(favorite().attributes('aria-pressed')).toBe('false');
  expect(useArticlesStore(pinia).favoriteIds).toEqual(['one']);
  await wrapper.get('[aria-label="Curator login"]').trigger('click');
  expect(useAuthStore(pinia).loginOpen).toBe(true);
  wrapper.unmount();
});
