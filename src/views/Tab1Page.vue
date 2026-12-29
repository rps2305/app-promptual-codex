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
            <span>Promptual<span class="title-suffix"> Gallery</span></span>
          </span>
        </ion-title>
        <ion-buttons slot="end">
          <CompactButton />
          <ion-select
            class="theme-switch"
            :toggle-icon="contrastOutline"
            :aria-label="`Theme: ${uiStore.theme}`"
            interface="popover"
            :value="uiStore.theme"
            @ionChange="uiStore.setTheme($event.detail.value)"
          >
            <ion-select-option value="system">System</ion-select-option>
            <ion-select-option value="light">Light</ion-select-option>
            <ion-select-option value="dark">Dark</ion-select-option>
          </ion-select>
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
              Promptual Gallery
            </span>
          </ion-title>
        </ion-toolbar>
      </ion-header>

      <section class="page-intro gallery-intro">
        <h1 class="page-heading">Browse recent AI images</h1>
        <p class="page-copy">A calm place to look around, open an image, and save what catches your eye.</p>
      </section>

      <section class="browse-filter section-pad">
        <NsfwFilter :model-value="uiStore.nsfwFilter" @update:model-value="uiStore.setNsfwFilter" />
      </section>

      <RecentImages />

      <OnboardingTips v-if="!store.error" @search="goToTags" />

      <ErrorState
        v-if="store.error"
        :error="store.error"
        title="The gallery did not load"
        message="Check your connection, then try loading the newest images again."
        :on-retry="retryGallery"
      />

      <ArticleGrid
        v-else
        :articles="visibleArticles"
        :has-more="store.hasMore"
        :is-loading="store.isLoading"
        :load-more="onLoadMore"
        @toggle-favorite="onToggleFavorite"
      />

    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { useGalleryScroll } from '@/composables/useGalleryScroll';
import CompactButton from '@/components/CompactButton.vue';
import CuratorButton from '@/components/CuratorButton.vue';
import { computed, onMounted } from 'vue';
import {
  IonSelect,
  IonSelectOption,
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
import { useRouter } from 'vue-router';
import { contrastOutline, searchOutline } from 'ionicons/icons';
import ArticleGrid from '@/components/ArticleGrid.vue';
import ErrorState from '@/components/ErrorState.vue';
import NsfwFilter from '@/components/NsfwFilter.vue';
import RecentImages from '@/components/RecentImages.vue';
import OnboardingTips from '@/components/OnboardingTips.vue';
import { useArticlesStore } from '@/stores/articles';
import { useUiStore } from '@/stores/ui';
import type { Article } from '@/types';

const galleryContent = useGalleryScroll();
const router = useRouter();
const store = useArticlesStore();
const uiStore = useUiStore();

const visibleArticles = computed(() => filterByNsfw(store.favoritedArticles));

function filterByNsfw(articles: Article[]) {
  if (uiStore.nsfwFilter === 'safe') {
    return articles.filter(article => !article.nsfw);
  }
  if (uiStore.nsfwFilter === 'nsfw') {
    return articles.filter(article => article.nsfw);
  }
  return articles;
}

async function onLoadMore() {
  await store.loadNextPage();
}

async function onRefresh(event: CustomEvent) {
  store.resetPagination();
  await store.loadNextPage();
  const target = event.target as { complete?: () => void };
  target.complete?.();
}

function onToggleFavorite(articleId: string) {
  store.toggleFavorite(articleId);
}

function goToTags() {
  router.push({ path: '/tabs/tab2', query: { focus: 'search' } });
}

async function retryGallery() {
  store.resetPagination();
  await store.loadNextPage();
}

onMounted(async () => {
  uiStore.loadFromUrlParams();
  if (store.articles.length === 0) {
    await store.loadNextPage();
  }
});
</script>

<style scoped>
@media (max-width: 350px) {
  ion-header:not([collapse]) .title-logo { display: none; }
}

@media (max-width: 470px) {
  .title-suffix { display: none; }
  ion-title { padding-inline: 4px; }
}

.theme-switch {
  width: 44px;
  min-height: 44px;
  justify-content: center;
}

.theme-switch::part(text) { display: none; }
.theme-switch::part(icon) {
  font-size: 22px;
  opacity: 1;
  color: var(--brand-cream);
}

.gallery-intro {
  padding-bottom: var(--space-md);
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
</style>
