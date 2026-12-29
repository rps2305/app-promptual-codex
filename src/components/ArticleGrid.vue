<template>
  <div v-if="articles.length" class="view-options section-pad">
    <button v-if="surprise" type="button" @click="surpriseMe">Surprise me</button>
    <button type="button" :aria-pressed="ui.compact" @click="ui.toggleCompact">
      <ion-icon :icon="gridOutline" aria-hidden="true" /> Compact
    </button>
  </div>
  <div ref="grid" class="article-grid" :class="{ masonry: !!observer }">
    <button v-if="showTop" type="button" aria-label="Back to top" class="back-top" @click="scrollToTop">
      <ion-icon :icon="arrowUpOutline" aria-hidden="true" />
    </button>
    <ArticleCard
      v-for="article in articles"
      :key="article.id"
      :article="article"
      :to="`/tabs/tab1/${article.id}`"
      v-measure
      :compact="ui.compact"
      :viewer="viewer"
      @toggle-favorite="onToggleFavorite"
      @view="openViewer"
    />
    <template v-if="isLoading">
      <LoadingSkeleton v-measure v-for="index in 6" :key="`skeleton-${index}`" />
    </template>
  </div>

  <ImageViewer
    :is-open="viewerId !== null"
    :image-url="viewerArticle?.imageUrl || null"
    :title="viewerArticle?.title || ''"
    :article-id="viewerArticle?.id"
    :nsfw="viewerArticle?.nsfw"
    :has-prev="viewerIndex > 0"
    :has-next="viewerIndex >= 0 && (viewerIndex < articles.length - 1 || hasMore)"
    @close="viewerId = null"
    @prev="stepViewer(-1)"
    @next="stepViewer(1)"
    @flag-result="showFlagResult"
  />

  <ion-toast
    :is-open="flagToastOpen"
    :message="flagToastMessage"
    :duration="flagToastMessage.length > 40 ? 12000 : 2000"
    :buttons="[{ text: 'OK', role: 'cancel' }]"
    @didDismiss="flagToastOpen = false"
  />

  <ion-infinite-scroll
    v-if="hasMore && !isLoading"
    @ionInfinite="onLoadMore"
    threshold="80%"
  >
    <ion-infinite-scroll-content loading-text="Adding more images..." />
  </ion-infinite-scroll>

  <div v-if="!hasMore && articles.length > 0" class="end-message">
    <p>You are caught up.</p>
    <slot name="end-actions" />
    <ion-button fill="clear" @click="scrollToTop">Return to top</ion-button>
  </div>
</template>

<script setup lang="ts">
import { useUiStore } from '@/stores/ui';
import { arrowUpOutline, gridOutline } from 'ionicons/icons';
import { IonIcon, IonButton, IonInfiniteScroll, IonInfiniteScrollContent, IonToast } from '@ionic/vue';
import { computed, onMounted, onUnmounted, ref, watch, type ObjectDirective } from 'vue';
import ArticleCard from './ArticleCard.vue';
import ImageViewer from './ImageViewer.vue';
import LoadingSkeleton from './LoadingSkeleton.vue';
import type { Article } from '../types';

interface Props {
  articles: Article[];
  viewer?: boolean;
  surprise?: boolean;
  hasMore: boolean;
  isLoading: boolean;
  loadMore: () => void;
}

const props = withDefaults(defineProps<Props>(), { viewer: true });
const ui = useUiStore();
const grid = ref<HTMLElement>();
const showTop = ref(false);
let scroller: HTMLElement | undefined;

function updateTop() {
  showTop.value = !!scroller && scroller.scrollTop > scroller.clientHeight;
}

onMounted(async () => {
  scroller = await grid.value?.closest('ion-content')?.getScrollElement?.();
  if (grid.value) scroller?.addEventListener('scroll', updateTop, { passive: true });
});
onUnmounted(() => {
  scroller?.removeEventListener('scroll', updateTop);
  observer?.disconnect();
});

// Measure intrinsic heights, keeping DOM and keyboard order stable as pages append.
const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(entries => {
  for (const entry of entries) {
    const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height + 2;
    if (height > 0) {
      (entry.target as HTMLElement).style.gridRowEnd = `span ${Math.ceil((height + 10) / 8)}`;
    }
  }
});
const vMeasure: ObjectDirective<HTMLElement> = {
  mounted: el => observer?.observe(el),
  unmounted: el => observer?.unobserve(el)
};

function surpriseMe() {
  const choices = props.articles.filter(item => item.imageUrl);
  const pick = choices[Math.floor(Math.random() * choices.length)];
  if (pick) openViewer(pick.id);
}

const emit = defineEmits<{
  toggleFavorite: [articleId: string];
}>();

const viewerId = ref<string | null>(null);
const flagToastOpen = ref(false);
const flagToastMessage = ref('');

function showFlagResult(message: string) {
  flagToastMessage.value = message;
  flagToastOpen.value = true;
}
const viewerIndex = computed(() => props.articles.findIndex(item => item.id === viewerId.value));
const viewerArticle = computed(() => props.articles[viewerIndex.value] ?? null);

// When the current image drops out of the list (deleted, or flagged under a filter),
// move on to the image that took its place instead of showing a blank viewer.
let lastViewerIndex = -1;
watch(viewerIndex, (index) => {
  if (viewerId.value === null) {
    lastViewerIndex = -1;
    return;
  }
  if (index >= 0) {
    lastViewerIndex = index;
    return;
  }
  const next = props.articles[lastViewerIndex] ?? props.articles[lastViewerIndex - 1] ?? null;
  viewerId.value = next ? next.id : null;
});

function openViewer(articleId: string) {
  viewerId.value = articleId;
}

async function stepViewer(step: 1 | -1) {
  const index = viewerIndex.value;
  if (index < 0) {
    return;
  }
  if (step === 1 && index === props.articles.length - 1 && props.hasMore && !props.isLoading) {
    await props.loadMore();
  }
  const target = props.articles[index + step];
  if (target) {
    viewerId.value = target.id;
  }
}

async function onLoadMore(event: CustomEvent) {
  await props.loadMore();
  const target = event.target as { complete?: () => void };
  target.complete?.();
}

function onToggleFavorite(articleId: string) {
  emit('toggleFavorite', articleId);
}

function scrollToTop(event: MouseEvent) {
  const button = event.currentTarget as HTMLElement;
  button.closest('ion-content')?.scrollToTop(500);
}
</script>

<style scoped>
.article-grid {
  display: grid;
  grid-template-columns: repeat(var(--columns, 1), minmax(0, 1fr));
  column-gap: 10px;
  padding: 10px;
  align-items: start;
}

.article-grid.masonry {
  grid-auto-rows: 8px;
}

.masonry > :not(.back-top) {
  grid-row-end: span 60;
}

.article-grid > .loading-skeleton {
  height: auto;
}

.view-options {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.view-options button, .back-top {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 14px;
  border-radius: 12px;
  font: inherit;
  font-weight: 600;
  color: var(--ion-color-primary);
  background: var(--surface-muted);
}

.view-options [aria-pressed="true"], .back-top {
  color: var(--color--on-accent);
  background: var(--ion-color-primary);
}

.back-top {
  position: fixed;
  bottom: calc(82px + env(safe-area-inset-bottom));
  right: var(--space-md);
  z-index: 4;
  border-radius: 50%;
  font-size: 20px;
  width: 46px;
  height: 46px;
  box-shadow: var(--shadow-md);
}

@media (min-width: 768px) {
  .article-grid { --columns: 2; }
}

@media (min-width: 1024px) and (orientation: landscape) {
  .article-grid { --columns: 3; }
}

@media (min-width: 1280px) {
  .article-grid { --columns: 4; }
}

@media (min-width: 1800px) {
  .article-grid { --columns: 6; }
}

.end-message {
  text-align: center;
  padding: var(--space-xl) var(--page-gutter) calc(var(--space-2xl) + env(safe-area-inset-bottom));
  color: var(--text-muted);
}

.end-message p {
  margin: 0 0 var(--space-xs);
  font-size: 0.9rem;
}
</style>
