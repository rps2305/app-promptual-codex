import type { Article } from '@/types';

export function relatedImages(current: Article, visible: Article[]) {
  // The normalizer also adds the model to tags. Count it only once.
  const tags = new Set(current.tags.map(tag => tag.id).filter(id => id !== current.model?.id));
  return visible
    .filter(item => item.id !== current.id && item.imageUrl)
    .map(item => ({
      item,
      score: item.tags.filter(tag => tags.has(tag.id)).length * 2
        + Number(!!current.model && current.model.id === item.model?.id)
    }))
    .filter(match => match.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(match => match.item);
}

export function freshPicks(pool: Article[], previous: Article[], count: number) {
  const seen = new Set(previous.map(item => item.id));
  return [...pool.filter(item => !seen.has(item.id)), ...pool.filter(item => seen.has(item.id))].slice(0, count);
}

export function matchesArtwork(item: Article, model: string, shape: string, since: string) {
  if (model && item.model?.id !== model) return false;
  if (since && !(Date.parse(item.created) >= Date.parse(since + 'T00:00:00'))) return false;
  if (!shape) return true;
  const { imageWidth: w, imageHeight: h } = item;
  if (!w || !h) return false;
  return shape === (w === h ? 'square' : w > h ? 'landscape' : 'portrait');
}
