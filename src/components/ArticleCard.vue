<template>
  <ion-card class="article-card">
    <component
      :is="to ? RouterLink : 'div'"
      v-bind="to ? { to } : {}"
      class="article-card__link"
    >
    <div class="article-card__media" :style="mediaStyle" @click="onMediaClick">
      <ion-icon v-if="saved" class="saved-heart" :icon="heart" aria-hidden="true" />
      <img
        v-if="article.imageUrl && !imageFailed"
        :src="(!previewFailed && article.thumbnailUrl) || article.imageUrl"
        :alt="article.title"
        @error="onImageError"
        @load="measureImage"
        decoding="async"
        loading="lazy"
      />
      <div v-else class="article-card__placeholder">
        <ion-icon :icon="imageOutline" aria-hidden="true" size="large" />
        <span>Image unavailable</span>
      </div>
    </div>
    <span v-if="compact && article.nsfw" class="compact-badge">NSFW</span>
    <ion-card-header v-if="!compact">
      <ion-card-title>{{ article.title }}</ion-card-title>
      <ion-card-subtitle v-if="showPrompt && promptSnippet">
        {{ promptSnippet }}
      </ion-card-subtitle>
    </ion-card-header>
    <ion-card-content v-if="!compact">
      <div class="article-card__tags">
        <ion-chip v-if="article.nsfw" color="danger">
          <ion-label>NSFW</ion-label>
        </ion-chip>
        <ion-chip v-for="tag in article.tags" :key="tag.id">
          <ion-label>{{ tag.name }}</ion-label>
        </ion-chip>
      </div>
    </ion-card-content>
    </component>
    <ion-button
      v-if="viewer && to"
      fill="clear"
      class="article-card__details"
      color="medium"
      :router-link="to"
      :aria-label="`Go to details of ${article.title}`"
      @click.stop
    >
      <ion-icon slot="icon-only" aria-hidden="true" :icon="informationCircleOutline" />
    </ion-button>
    <ion-button
      v-if="showFavorite"
      fill="clear"
      class="article-card__favorite"
      :color="article.isFavorite ? 'primary' : 'medium'"
      @click="toggleFavorite"
      :aria-label="article.isFavorite ? `Remove ${article.title} from favorites` : `Save ${article.title} to favorites`"
    >
      <ion-icon slot="icon-only" aria-hidden="true" :icon="article.isFavorite ? heart : heartOutline" />
    </ion-button>
  </ion-card>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import {
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonChip,
  IonLabel,
  IonIcon,
  IonButton
} from '@ionic/vue';
import { heart, heartOutline, imageOutline, informationCircleOutline } from 'ionicons/icons';
import { RouterLink, useRouter } from 'vue-router';
import type { Article } from '../types';

interface Props {
  article: Article;
  compact?: boolean;
  to?: string;
  showPrompt?: boolean;
  showFavorite?: boolean;
  /** Tapping the image opens the full-screen viewer instead of the details page. */
  viewer?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  showPrompt: false,
  showFavorite: true,
  viewer: false
});

const emit = defineEmits<{
  toggleFavorite: [articleId: string];
  view: [articleId: string];
}>();

const showPrompt = computed(() => props.showPrompt ?? false);
const previewFailed = ref(false);
const imageFailed = ref(false);

const promptSnippet = computed(() => {
  const prompt = String(props.article.prompt ?? '').trim();
  if (!prompt) {
    return '';
  }
  return prompt.length > 118 ? `${prompt.slice(0, 118).trim()}...` : prompt;
});

const naturalRatio = ref<string>();
function measureImage(event: Event) {
  const img = event.target as HTMLImageElement;
  if (img?.naturalWidth && img.naturalHeight) naturalRatio.value = `${img.naturalWidth} / ${img.naturalHeight}`;
}

const mediaStyle = computed(() => {
  const { imageWidth, imageHeight } = props.article;
  if (!imageWidth || !imageHeight) {
    return { aspectRatio: naturalRatio.value };
  }
  return { aspectRatio: `${imageWidth} / ${imageHeight}` };
});

watch([() => props.article.imageUrl, () => props.article.thumbnailUrl], () => {
  previewFailed.value = false;
  imageFailed.value = false;
  naturalRatio.value = undefined;
});

function onImageError() {
  if (props.article.thumbnailUrl && !previewFailed.value) previewFailed.value = true;
  else imageFailed.value = true;
}

const router = useRouter();
const saved = ref(false);
let pending: ReturnType<typeof setTimeout> | undefined;
let feedback: ReturnType<typeof setTimeout> | undefined;

onUnmounted(() => {
  clearTimeout(pending);
  clearTimeout(feedback);
});

function onMediaClick(event: MouseEvent) {
  if (!props.article.imageUrl || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  event.stopPropagation();

  if (pending !== undefined) {
    clearTimeout(pending);
    pending = undefined;
    if (!props.article.isFavorite) emit('toggleFavorite', props.article.id);
    saved.value = true;
    clearTimeout(feedback);
    feedback = setTimeout(() => { saved.value = false; }, 700);
    return;
  }

  pending = setTimeout(() => {
    pending = undefined;
    if (props.viewer) emit('view', props.article.id);
    else if (props.to) router.push(props.to);
  }, 300);
}

function toggleFavorite(event: Event) {
  event.preventDefault();
  event.stopPropagation();
  emit('toggleFavorite', props.article.id);
}
</script>

<style scoped>
.saved-heart {
  position: absolute;
  inset: 0;
  margin: auto;
  z-index: 1;
  font-size: 64px;
  color: var(--color--gold);
  filter: drop-shadow(0 2px 6px #0008);
  pointer-events: none;
}

@media (prefers-reduced-motion: no-preference) {
  .saved-heart { animation: favorite 700ms ease-out both; }
  @keyframes favorite {
    from { transform: scale(0.5); }
    30% { transform: scale(1.15); }
    70% { opacity: 1; }
    to { opacity: 0; }
  }
}

.compact-badge {
  position: absolute;
  bottom: 8px;
  left: 8px;
  background: #8c241b;
  color: white;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.75rem;
}

@media (prefers-reduced-motion: no-preference) {
  .article-card__media img { animation: appear 220ms ease-out; }
  @keyframes appear { from { opacity: 0; } }
}

.article-card {
  border-radius: 10px;
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  height: auto;
  margin: 0;
  position: relative;

  border: 1px solid var(--border-subtle);
  transition: transform 180ms ease-out, box-shadow 180ms ease-out, border-color 180ms ease-out;
}

.article-card__link {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  color: inherit;
  text-decoration: none;
  cursor: pointer;
  touch-action: manipulation;
}

.article-card__link:focus-visible {
  outline: 3px solid var(--color--focus-ring);
  outline-offset: -3px;
}

.article-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: color-mix(in srgb, var(--ion-color-primary) 26%, var(--border-subtle));
}

.article-card :deep(ion-card-title) {
  color: var(--color--gray-5);
  font-family: Lora, georgia, serif;
  font-size: 1.02rem;
  font-weight: 700;
  line-height: 1.25;
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.article-card :deep(ion-card-subtitle) {
  margin-top: var(--space-xs);
  color: var(--text-muted);
  font-size: 0.9rem;
  line-height: 1.42;
  text-transform: none;
  letter-spacing: 0;
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.article-card :deep(ion-chip) {
  --background: var(--surface-muted);
  --color: var(--text-muted);
  min-height: 24px;
  margin: 0;
  border: 1px solid var(--border-subtle);
  font-weight: 600;
  font-size: 0.78rem;
  letter-spacing: 0;
  max-width: 100%;
}

.article-card :deep(ion-chip ion-label) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.article-card :deep(ion-chip[color='danger']) {
  --background: var(--color--red);
  --color: var(--color--on-accent);
}

.article-card__media {
  aspect-ratio: 4 / 5;
  overflow: hidden;
  position: relative;
  background: var(--surface-muted);
}

.article-card__media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.article-card :deep(ion-card-header) {
  padding: var(--space-md) var(--space-md) var(--space-xs);
}

.article-card :deep(ion-card-content) {
  margin-top: auto;
  padding: 0 var(--space-md) var(--space-md);
}

.article-card__placeholder {
  display: grid;
  gap: var(--space-xs);
  place-items: center;
  min-height: 180px;
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--surface-muted) 70%, var(--color--gold)),
    var(--surface-muted)
  );
  color: var(--text-muted);
  text-align: center;
  font-weight: 600;
}

.article-card__placeholder span {
  padding-inline: var(--space-md);
  overflow-wrap: anywhere;
}

.article-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

.article-card__details {
  position: absolute;
  top: var(--space-xs);
  left: var(--space-xs);
  width: 44px;
  height: 44px;
  --border-radius: 999px;
  --background: color-mix(in srgb, var(--surface) 88%, transparent);
  --background-hover: var(--surface);
  --padding-start: 8px;
  --padding-end: 8px;
  --padding-top: 8px;
  --padding-bottom: 8px;
  backdrop-filter: blur(8px);
}

.article-card__favorite {
  position: absolute;
  top: var(--space-xs);
  right: var(--space-xs);
  width: 44px;
  height: 44px;
  --border-radius: 999px;
  --background: color-mix(in srgb, var(--surface) 88%, transparent);
  --background-hover: var(--surface);
  --padding-start: 8px;
  --padding-end: 8px;
  --padding-top: 8px;
  --padding-bottom: 8px;
  backdrop-filter: blur(8px);
}

@media (prefers-reduced-motion: reduce) {
  .article-card {
    transition: none;
  }

  .article-card:hover {
    transform: none;
  }
}
</style>
