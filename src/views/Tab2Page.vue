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
            Tags
          </span>
        </ion-title>
        <ion-buttons slot="end">
          <CompactButton />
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
              Tags
            </span>
          </ion-title>
        </ion-toolbar>
      </ion-header>

      <section class="page-intro">
        <h1 class="page-heading">Find a style, subject, or prompt</h1>
        <p class="page-copy">Search the words in titles and prompts, or narrow the gallery with tags.</p>
      </section>

      <div class="section-pad">
        <SearchBar
          :query="uiStore.query"
          :recent-searches="uiStore.recentSearches"
          @update:query="onSearch"
          @search="onSearchSubmit"
          @clear-history="uiStore.clearRecentSearches"
        />
      </div>

      <div class="section-pad">
        <TagFilter
          :tags="getAllTags()"
          :selected-tag-ids="uiStore.selectedTagIds"
          :nsfw-filter="uiStore.nsfwFilter"
          @toggle-tag="uiStore.toggleTag"
          @nsfw-filter-change="uiStore.setNsfwFilter"
          @clear-all="clearFilters"
        />
      </div>

      <details class="section-pad more-filters">
        <summary>Model, shape and date{{ extraFilters ? ' · Active' : '' }}</summary>
        <div>
          <label>AI model
            <select v-model="model">
              <option value="">All models</option>
              <option v-for="[id, name] in models" :key="id" :value="id">{{ name }}</option>
            </select>
          </label>
          <label>Image shape
            <select v-model="shape">
              <option value="">All shapes</option>
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
              <option value="square">Square</option>
            </select>
          </label>
          <label>Published since <input v-model="since" type="date" /></label>
        </div>
        <ion-button v-if="extraFilters" fill="clear" @click="clearFilters">Clear filters</ion-button>
      </details>

      <section class="search-meta section-pad">
        <ion-text v-if="showResultCount" class="result-count">{{ resultSummary }}</ion-text>
      </section>

      <ErrorState
        v-if="searchError"
        :error="searchError"
        title="Search is unavailable"
        message="Check your connection, then try searching the gallery again."
        :on-retry="performSearch"
      />

      <section v-else-if="showInitialState" class="empty-state section-pad">
        <h2>Start with any word</h2>
        <p>Try a subject, visual style, model name, or a tag from the gallery.</p>
        <div class="suggestion-list" aria-label="Search suggestions">
          <ion-button
            v-for="suggestion in starterSearches"
            :key="suggestion"
            size="small"
            fill="outline"
            @click="applyStarterSearch(suggestion)"
          >
            {{ suggestion }}
          </ion-button>
        </div>
      </section>

      <section v-else-if="showNoMatches" class="empty-state section-pad">
        <h2>No matches found</h2>
        <p>Try fewer words, remove a tag, or clear all filters.</p>
        <ion-button fill="outline" size="small" @click="clearFilters">
          Clear filters
        </ion-button>
      </section>

      <ArticleGrid
        v-else
        :articles="displayedArticles"
        :has-more="filteredArticles.length > limit"
        :is-loading="uiStore.isLoading && !filteredArticles.length"
        :load-more="() => limit += pageSize"
        :viewer="false"
        @toggle-favorite="onToggleFavorite"
      />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { useGalleryScroll } from '@/composables/useGalleryScroll';
import { matchesArtwork } from '@/composables/gallery';
import CompactButton from '@/components/CompactButton.vue';
import CuratorButton from '@/components/CuratorButton.vue';
import { computed, onMounted, ref, onUnmounted, watch } from 'vue';
import {
  IonButtons,
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonText,
  IonButton,
  IonRefresher,
  IonRefresherContent,
} from '@ionic/vue';
import SearchBar from '@/components/SearchBar.vue';
import TagFilter from '@/components/TagFilter.vue';
import ArticleGrid from '@/components/ArticleGrid.vue';
import ErrorState from '@/components/ErrorState.vue';
import { useArticlesStore } from '@/stores/articles';
import { useUiStore } from '@/stores/ui';
import { searchArticles } from '@/api/articles';
import type { Article, Tag } from '@/types';

const galleryContent = useGalleryScroll();
const articlesStore = useArticlesStore();
const uiStore = useUiStore();
const resultsPool = ref<Article[]>([]);
const model = ref('');
const shape = ref('');
const since = ref('');
const pageSize = 36;
const limit = ref(pageSize);
const extraFilters = computed(() => !!(model.value || shape.value || since.value));
const active = computed(() => uiStore.hasFilters || extraFilters.value);
const models = computed(() => {
  const options = new Map<string, string>();
  for (const item of [...articlesStore.articles, ...resultsPool.value]) {
    if (item.model) options.set(item.model.id, item.model.name);
  }
  return [...options].sort((a, b) => a[1].localeCompare(b[1]));
});
const filteredArticles = computed(() => resultsPool.value.filter(item =>
  matchesArtwork(item, model.value, shape.value, since.value)
));
watch(filteredArticles, items => {
  limit.value = pageSize;
  uiStore.setFilteredArticles(items);
});

function clearFilters() {
  model.value = shape.value = since.value = '';
  uiStore.clearAllFilters();
}
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let searchRequestId = 0;
const starterSearches = ['portrait', 'forest', 'abstract'];

const displayedArticles = computed(() => {
  const favoriteIds = new Set(articlesStore.favoriteIds);
  return filteredArticles.value.slice(0, limit.value).map(article => ({
    ...article,
    isFavorite: favoriteIds.has(article.id)
  }));
});

const showResultCount = computed(() => {
  return active.value || filteredArticles.value.length > 0;
});

const resultSummary = computed(() => {
  const count = filteredArticles.value.length;
  return `${count} ${count === 1 ? 'result' : 'results'}`;
});

const showInitialState = computed(() => {
  return !uiStore.isLoading && !active.value && filteredArticles.value.length === 0;
});

const showNoMatches = computed(() => {
  return !uiStore.isLoading && active.value && filteredArticles.value.length === 0;
});

const searchError = computed(() => {
  return uiStore.error || articlesStore.error;
});

function getAllTags() {
  const allTags = articlesStore.articles.reduce((acc: Tag[], article) => {
    article.tags.forEach(tag => {
      if (!acc.find(t => t.id === tag.id)) {
        acc.push(tag);
      }
    });
    return acc;
  }, []);

  return allTags.sort((a, b) => a.name.localeCompare(b.name));
}

async function performSearch() {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  const requestId = ++searchRequestId;
  uiStore.setLoading(true);
  uiStore.setError(null);

  try {
    if (articlesStore.articles.length === 0) {
      await articlesStore.loadNextPage();
    }

    const results = await searchArticles({
      query: uiStore.query || undefined,
      tagIds: uiStore.selectedTagIds.length > 0 ? uiStore.selectedTagIds : undefined,
      fullCatalog: extraFilters.value,
      nsfwFilter: uiStore.nsfwFilter
    });

    if (requestId === searchRequestId) {
      resultsPool.value = results;
    }
  } catch (err) {
    if (requestId === searchRequestId) {
      uiStore.setError(err instanceof Error ? err.message : 'Search failed');
      resultsPool.value = [];
    }
  } finally {
    if (requestId === searchRequestId) {
      uiStore.setLoading(false);
    }
  }
}

function onToggleFavorite(articleId: string) {
  const article = filteredArticles.value.find(item => item.id === articleId);
  articlesStore.toggleFavorite(articleId, article);
}

function onSearch(value: string) {
  uiStore.setQuery(value);
}

function onSearchSubmit(value: string) {
  uiStore.addRecentSearch(value);
  performSearch();
}

function applyStarterSearch(value: string) {
  uiStore.setQuery(value);
  uiStore.addRecentSearch(value);
  performSearch();
}

async function onRefresh(event: CustomEvent) {
  await performSearch();
  const target = event.target as { complete?: () => void };
  target.complete?.();
}

function debouncedSearch() {
  searchRequestId++;
  uiStore.setLoading(false);
  uiStore.setError(null);
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => {
    if (active.value) {
      performSearch();
    } else {
      resultsPool.value = [];
    }
  }, 300);
}

watch(
  () => [uiStore.query, uiStore.selectedTagIds.join(','), uiStore.nsfwFilter, extraFilters.value],
  debouncedSearch
);

onUnmounted(() => {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
});

onMounted(async () => {
  await articlesStore.loadNextPage();
  uiStore.loadFromUrlParams();

  if (active.value) {
    await performSearch();
  }
});
</script>

<style scoped>
.more-filters summary {
  cursor: pointer;
  font-weight: 600;
  color: var(--ion-color-primary);
  padding-block: 10px;
}

.more-filters div {
  display: grid;
  gap: var(--space-sm);
  grid-template-columns: repeat(auto-fit, minmax(min(215px, 100%), 1fr));
}

.more-filters label {
  display: grid;
  gap: 4px;
  min-width: 0;
  font-size: 0.9rem;
}

.more-filters select, .more-filters input {
  background: var(--surface-muted);
  color: inherit;
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 8px;
  min-height: 44px;
  min-width: 0;
}

.search-meta {
  padding-top: var(--space-md);
}

.result-count {
  display: block;
  font-size: 0.875rem;
  color: var(--text-muted);
  margin-bottom: var(--space-md);
}

.empty-state {
  display: grid;
  gap: var(--space-xs);
  max-width: 520px;
  padding-top: var(--space-lg);
  color: var(--text-muted);
}

.empty-state h2 {
  margin: 0;
  color: var(--color--gray-5);
  font-family: Lora, georgia, serif;
  font-size: 1.25rem;
  overflow-wrap: anywhere;
}

.empty-state p {
  margin: 0;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.empty-state ion-button {
  justify-self: start;
  margin-top: var(--space-xs);
  min-height: 44px;
}

.suggestion-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  margin-top: var(--space-xs);
}

.suggestion-list ion-button {
  margin: 0;
  min-height: 44px;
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
