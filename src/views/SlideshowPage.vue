<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <CuratorButton />
        </ion-buttons>
        <ion-title>
          <span class="title-row">
            <img class="title-logo" src="/promptual-logo.png" alt="" aria-hidden="true" />
            Slide show
          </span>
        </ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content :fullscreen="true">
      <section class="page-intro">
        <div>
          <h1 class="page-heading">Swipe through random images</h1>
          <p class="page-copy">Open an image full screen, then swipe to keep going.</p>
        </div>
      </section>

      <section class="section-pad slideshow-guide" aria-labelledby="slideshow-how">
        <h2 id="slideshow-how" class="slideshow-guide__title">How it works</h2>
        <ol class="slideshow-guide__steps">
          <li>Tap the image below to open it full screen.</li>
          <li><strong>Swipe left</strong> for another safe image.</li>
          <li v-if="source === 'random'"><strong>Swipe right</strong> for a random NSFW image. Only swipe right if you want to see adult content.</li>
        </ol>
        <p class="slideshow-guide__note">
          Choose Play safe to advance automatically at your preferred interval. Tap an image in the slide show to view its details. On a computer, use the left and right arrow keys or the buttons. Escape closes the slide show.
        </p>
      </section>

      <section class="section-pad slideshow-preview">
        <label class="source">
          Slide source
          <select v-model="source" :disabled="isBusy" @change="changeSource">
            <option value="random">Random</option>
            <option value="favorites" :disabled="!store.favoritesList.some(item => item.imageUrl && !item.nsfw)">Favorites</option>
            <option value="search" :disabled="!ui.filteredArticles.some(item => item.imageUrl && !item.nsfw)">Tags &amp; search results</option>
          </select>
        </label>
        <p v-if="source !== 'random'">Playing safe images from this selection.</p>
        <button
          v-if="current"
          type="button"
          class="slideshow-preview__button"
          :aria-label="`Open ${current.title} full screen`"
          @click="openViewer"
        >
          <img :src="current.imageUrl ?? ''" :alt="current.title" />
        </button>
        <ErrorState
          v-else-if="loadFailed"
          title="No image loaded"
          message="Check your connection, then try again."
          retry-label="Try again"
          :on-retry="() => showNext('safe')"
        />
        <div v-else class="slideshow-preview__loading" role="status">Finding an image…</div>

        <ion-button v-if="current" expand="block" class="slideshow-preview__start" @click="openViewer">
          <ion-icon slot="start" aria-hidden="true" :icon="expandOutline" />
          Open full screen
        </ion-button>
      </section>

      <SlideshowViewer
        :is-open="isViewerOpen"
        :article="current"
        :is-busy="isBusy"
        :message="message"
        :upcoming="upcoming"
        :selection="source !== 'random'"
        @close="isViewerOpen = false"
        @details="openDetails"
        @next="showNext"
      />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import CuratorButton from '@/components/CuratorButton.vue';
import { onMounted, ref, watch } from 'vue';
import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons, IonIcon } from '@ionic/vue';
import { expandOutline } from 'ionicons/icons';
import ErrorState from '@/components/ErrorState.vue';
import SlideshowViewer from '@/components/SlideshowViewer.vue';
import { createSlideshowQueues, type SlideKind } from '@/composables/useSlideshow';
import { useUiStore } from '@/stores/ui';
import { useArticlesStore } from '@/stores/articles';
import type { Article } from '@/types';

const SAMPLE_SIZE = 40;

const router = useRouter();
const store = useArticlesStore();
const ui = useUiStore();
const source = ref('random');
const queues = createSlideshowQueues(() => store.loadRandom(SAMPLE_SIZE));

const current = ref<Article | null>(null);
const isViewerOpen = ref(false);
const isBusy = ref(false);
const loadFailed = ref(false);
const upcoming = ref<string>();
const message = ref('');

watch(() => [ui.filteredArticles, store.favoritesList], () => {
  if (source.value !== 'random' && !isViewerOpen.value) changeSource();
});

function changeSource() {
  current.value = null;
  loadFailed.value = false;
  showNext();
}

function nextSelected() {
  const pool = source.value === 'favorites' ? store.favoritesList : ui.filteredArticles;
  const safe = pool.filter(item => item.imageUrl && !item.nsfw);
  const index = safe.findIndex(item => item.id === current.value?.id);
  if (!safe.length || (index === 0 && safe.length === 1)) return null;
  upcoming.value = safe[(index + 2) % safe.length].imageUrl ?? undefined;
  return safe[(index + 1) % safe.length];
}

async function showNext(kind: SlideKind = 'safe') {
  if (isBusy.value) {
    return;
  }
  isBusy.value = true;
  message.value = '';
  try {
    const article = source.value === 'random' ? await queues.next(kind) : nextSelected();
    if (article) {
      current.value = article;
      if (source.value === 'random') upcoming.value = queues.peekSafe()?.imageUrl ?? undefined;
      loadFailed.value = false;
    } else if (current.value) {
      message.value = source.value !== 'random' ? 'No other safe images in this selection.' :
        kind === 'nsfw' ? 'No NSFW image found. Try again.' : 'No image found. Try again.';
    } else {
      loadFailed.value = true;
    }
  } catch {
    if (current.value) {
      message.value = 'Could not load an image. Try again.';
    } else {
      loadFailed.value = true;
    }
  } finally {
    isBusy.value = false;
  }
}

function openDetails(id: string) {
  isViewerOpen.value = false;
  router.push(`/tabs/tab1/${id}`);
}

function openViewer() {
  isViewerOpen.value = true;
}

onMounted(() => showNext('safe'));
</script>

<style scoped>
.source {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex-wrap: wrap;
  margin-bottom: var(--space-md);
  font-weight: 600;
}

.source select {
  color: var(--ion-color-primary);
  background: var(--surface-muted);
  border: 1px solid var(--border-subtle);
  padding: 8px;
  border-radius: 10px;
  min-height: 44px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.slideshow-guide {
  padding-top: 0;
  padding-bottom: var(--space-md);
}

.slideshow-guide__title {
  margin: 0 0 var(--space-xs);
  font-size: 1rem;
}

.slideshow-guide__steps {
  margin: 0;
  padding-left: 1.25rem;
  line-height: 1.5;
}

.slideshow-guide__note {
  margin: var(--space-sm) 0 0;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.slideshow-preview {
  padding-top: 0;
  padding-bottom: calc(var(--space-xl) + 64px);
}

.slideshow-preview__button {
  display: block;
  width: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.slideshow-preview__button img {
  display: block;
  width: 100%;
  max-height: 60vh;
  object-fit: contain;
  border-radius: 10px;
  background: var(--surface-muted);
}

.slideshow-preview__button:focus-visible {
  outline: 3px solid var(--color--focus-ring);
  outline-offset: 4px;
}

.slideshow-preview__loading {
  display: grid;
  place-items: center;
  min-height: 200px;
  color: var(--text-muted);
}

.slideshow-preview__start {
  margin: var(--space-md) 0 0;
}
</style>
