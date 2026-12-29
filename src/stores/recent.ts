import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import type { Article } from '@/types';

const KEY = 'promptual:recent';
const LIMIT = 20;
type Preview = Pick<Article, 'id' | 'title' | 'nsfw' | 'thumbnailUrl'> & { src: string };

function readHistory(): Preview[] {
  try {
    const items = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(items)) return [];
    return items.filter(item => item && typeof item.id === 'string' && /^[\w-]+$/.test(item.id)
      && typeof item.title === 'string' && typeof item.nsfw === 'boolean'
      && (item.thumbnailUrl == null || (typeof item.thumbnailUrl === 'string' && item.thumbnailUrl.startsWith('https://')))
      && typeof item.src === 'string' && item.src.startsWith('https://')).slice(0, LIMIT);
  } catch {
    return [];
  }
}

export const useRecentStore = defineStore('recent', () => {
  const items = ref(readHistory());
  watch(items, value => {
    try {
      if (value.length) localStorage.setItem(KEY, JSON.stringify(value));
      else localStorage.removeItem(KEY);
    } catch { /* History still works in memory. */ }
  }, { flush: 'sync' });

  function record(article: Article) {
    if (!article.imageUrl) return;
    const { id, title, nsfw } = article;
    const preview = { id, title, nsfw, src: article.imageUrl, thumbnailUrl: article.thumbnailUrl };
    items.value = [preview, ...items.value.filter(item => item.id !== id)].slice(0, LIMIT);
  }

  function forget(id: string) {
    items.value = items.value.filter(item => item.id !== id);
  }

  function clear() {
    items.value = [];
  }

  return { items, record, forget, clear };
});
