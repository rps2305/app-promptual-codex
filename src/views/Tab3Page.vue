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
            Random
          </span>
        </ion-title>
        <ion-buttons slot="end">
          <CompactButton />
          <ion-button aria-label="Search images and tags" @click="goToTags">
            <ion-icon slot="icon-only" aria-hidden="true" :icon="searchOutline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content ref="galleryContent" :fullscreen="true">
      <ion-refresher slot="fixed" @ionRefresh="onRefresh">
        <ion-refresher-content pulling-text="Pull to refresh" refreshing-spinner="crescent" />
      </ion-refresher>
      <ion-header collapse="condense">
        <ion-toolbar>
          <ion-title size="large">
            <span class="title-row">
              <img class="title-logo" src="/promptual-logo.png" alt="" aria-hidden="true" />
              Random
            </span>
          </ion-title>
        </ion-toolbar>
      </ion-header>

      <section class="page-intro random-intro">
        <div>
          <h1 class="page-heading">A fresh handful of images</h1>
          <p class="page-copy">For when browsing needs a little chance.</p>
        </div>
        <ion-button size="small" fill="outline" :disabled="store.isLoading || refreshing" @click="refreshRandom">
          <ion-icon slot="start" aria-hidden="true" :icon="refreshOutline" />
          Refresh
        </ion-button>
      </section>

      <section class="browse-filter section-pad">
        <NsfwFilter :model-value="uiStore.nsfwFilter" @update:model-value="uiStore.setNsfwFilter" />
      </section>

      <ErrorState
        v-if="store.error || randomError"
        :error="store.error || randomError"
        title="Random images did not load"
        message="Check your connection, then try another random set."
        retry-label="Try another set"
        :on-retry="retryRandom"
      />

      <section
        v-else-if="!refreshing && !store.isLoading && !randomArticles.length"
        class="random-empty section-pad"
      >
        <h2>No images in this set</h2>
        <p role="status">Try another random set or change the filter above.</p>
        <ion-button @click="refreshRandom">
          <ion-icon slot="start" aria-hidden="true" :icon="refreshOutline" />
          Try another set
        </ion-button>
      </section>

      <ArticleGrid
        v-else
        surprise
        :articles="randomArticles"
        :has-more="false"
        :is-loading="store.isLoading || refreshing"
        :load-more="() => {}"
        @toggle-favorite="onToggleFavorite"
      >
        <template #end-actions>
          <ion-button size="small" fill="outline" :disabled="store.isLoading || refreshing" @click="refreshRandom">
            <ion-icon slot="start" aria-hidden="true" :icon="refreshOutline" />
            Refresh
          </ion-button>
        </template>
      </ArticleGrid>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { useGalleryScroll } from '@/composables/useGalleryScroll';
import { freshPicks } from '@/composables/gallery';
import CompactButton from '@/components/CompactButton.vue';
import CuratorButton from '@/components/CuratorButton.vue';
import { computed, ref, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonContent,
  IonRefresher,
  IonRefresherContent,
} from '@ionic/vue';
import { searchOutline, refreshOutline } from 'ionicons/icons';
import ArticleGrid from '@/components/ArticleGrid.vue';
import ErrorState from '@/components/ErrorState.vue';
import NsfwFilter from '@/components/NsfwFilter.vue';
import { useArticlesStore } from '@/stores/articles';
import { useUiStore } from '@/stores/ui';
import type { Article } from '@/types';

const galleryContent = useGalleryScroll();
const router = useRouter();
const store = useArticlesStore();
const uiStore = useUiStore();
const randomPicks = ref<Article[]>([]);
// Always show the store's current copy so deleted images disappear and flag changes show up.
const randomArticles = computed(() => {
  const current = new Map(store.favoritedArticles.map(article => [article.id, article]));
  return filterByNsfw(randomPicks.value.flatMap(pick => {
    const live = current.get(pick.id);
    return live ? [live] : [];
  }));
});
const RANDOM_COUNT = 12;
const RANDOM_SAMPLE_COUNT = 32;

const refreshing = ref(true);
const randomError = ref('');
let requestId = 0;
async function refreshRandom() {
  const request = ++requestId;
  refreshing.value = true;
  randomError.value = '';
  try {
    const random = await store.loadRandom(RANDOM_SAMPLE_COUNT);
    if (request === requestId) {
      randomPicks.value = freshPicks(filterByNsfw(random), randomPicks.value, RANDOM_COUNT);
    }
  } catch {
    if (request === requestId) randomError.value = 'Could not refresh random images.';
  } finally {
    if (request === requestId) refreshing.value = false;
  }
}

function filterByNsfw(articles: Article[]) {
  if (uiStore.nsfwFilter === 'safe') {
    return articles.filter(article => !article.nsfw);
  }
  if (uiStore.nsfwFilter === 'nsfw') {
    return articles.filter(article => article.nsfw);
  }
  return articles;
}

function onToggleFavorite(articleId: string) {
  store.toggleFavorite(articleId);
}

async function onRefresh(event: CustomEvent) {
  await refreshRandom();
  const target = event.target as { complete?: () => void };
  target.complete?.();
}

function goToTags() {
  router.push({ path: '/tabs/tab2', query: { focus: 'search' } });
}

async function retryRandom() {
  store.resetPagination();
  await store.loadNextPage();
  await refreshRandom();
}

onMounted(async () => {
  uiStore.loadFromUrlParams();
  if (!store.articles.length) await store.loadNextPage();
  await refreshRandom();
});

watch(() => uiStore.nsfwFilter, () => {
  if (requestId > 0) refreshRandom();
});
</script>

<style scoped>
.random-empty {
  padding-block: var(--space-xl);
  text-align: center;
}

.random-empty h2 {
  font-family: Lora, Georgia, serif;
  color: var(--ion-color-primary);
}

.random-empty p {
  color: var(--text-muted);
}

.random-intro {
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: var(--space-md);
}

.random-intro ion-button {
  min-height: 44px;
  margin: 0;
}

.browse-filter {
  padding-top: 0;
  padding-bottom: var(--space-md);
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.title-logo {
  height: 32px;
  width: 32px;
}

@media (max-width: 480px) {
  .random-intro {
    grid-template-columns: 1fr;
  }

  .random-intro ion-button {
    justify-self: start;
  }
}
</style>
