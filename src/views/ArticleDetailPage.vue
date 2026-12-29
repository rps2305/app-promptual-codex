<template>
  <ion-page>
    <ion-header translucent>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/tab1" />
        </ion-buttons>
        <ion-title>
          <span class="title-row">
            <img class="title-logo" src="/promptual-logo.png" alt="" aria-hidden="true" />
            <span class="artwork-title">{{ article?.title ?? 'Artwork' }}</span>
          </span>
        </ion-title>
        <ion-buttons slot="end">
          <ArtworkActions :article="article" />
          <ion-button aria-label="Search images and tags" @click="goToTags">
            <ion-icon slot="icon-only" aria-hidden="true" :icon="searchOutline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content :fullscreen="true" @touchstart.passive="pageSwipe.onTouchStart" @touchend="pageSwipe.onTouchEnd" @touchcancel="pageSwipe.cancel">
      <ion-refresher slot="fixed" @ionRefresh="onRefresh">
        <ion-refresher-content pulling-text="Pull to refresh" refreshing-spinner="crescent" />
      </ion-refresher>
      <section class="detail-hero" v-if="article">
        <div
          class="detail-hero__media"
          :style="heroStyle"
          role="button"
          tabindex="0"
          aria-label="Open image viewer"
          @click="openImageViewer"
          @keyup.enter="openImageViewer"
          @keyup.space.prevent="openImageViewer"
        >
          <ion-img v-if="article.imageUrl" :src="article.imageUrl" :alt="article.title" @ionImgDidLoad="recent.record(article)" />
          <div v-else class="detail-hero__placeholder">No image</div>
        </div>
        <div class="detail-hero__meta">
          <p class="detail-kicker">{{ formattedDate }}</p>
          <div class="detail-tags">
            <ion-chip v-if="article.nsfw" color="danger">
              <ion-label class="detail-tag-label">NSFW</ion-label>
            </ion-chip>
            <ion-chip v-for="tag in article.tags" :key="tag.id">
              <ion-label class="detail-tag-label">{{ tag.name }}</ion-label>
            </ion-chip>
          </div>
          <div class="detail-actions">
            <ion-button size="small" fill="outline" @click="toggleFavorite">
              <ion-icon slot="start" aria-hidden="true" :icon="article.isFavorite ? heart : heartOutline" />
              {{ article.isFavorite ? 'Favorited' : 'Add to favorites' }}
            </ion-button>
            <ion-button size="small" fill="outline" @click="shareImage">
              <ion-icon slot="start" aria-hidden="true" :icon="shareSocialOutline" />
              Share link
            </ion-button>
            <ion-button v-if="Capacitor.isNativePlatform()" size="small" fill="outline" @click="shareFile">
              Share image
            </ion-button>
            <NsfwFlagButton :article-id="article.id" :nsfw="article.nsfw" @done="showToast" />
            <DeleteArticleButton
              :article-id="article.id"
              :title="article.title"
              :fallback-id="pageNext?.id ?? pagePrev?.id ?? null"
              @done="showToast"
              @deleted="onDeleted"
            />
            <ion-button v-if="!isIos" size="small" fill="solid" @click="saveToPhotos">
              <ion-icon slot="start" aria-hidden="true" :icon="downloadOutline" />
              Save image
            </ion-button>
          </div>
        </div>
      </section>

      <section v-else-if="loading" class="detail-loading">
        <ion-skeleton-text animated style="height: 240px" />
        <ion-skeleton-text animated style="width: 60%" />
        <ion-skeleton-text animated style="width: 90%" />
      </section>

      <section v-if="article" class="detail-section">
        <ion-card>
          <ion-card-header>
            <ion-card-title>Prompt</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <CopyPromptButton v-if="article.prompt" :text="article.prompt" />
            <p class="detail-prompt">{{ article.prompt || 'No prompt provided.' }}</p>
            <p v-if="article.negativePrompt" class="detail-negative">
              <strong>Negative prompt:</strong> {{ article.negativePrompt }}
            </p>
          </ion-card-content>
        </ion-card>
      </section>

      <section v-if="article" class="detail-section">
        <ion-card>
          <ion-card-header>
            <ion-card-title>Generation details</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <dl class="detail-metadata">
              <div>
                <dt>Model</dt>
                <dd>{{ article.model?.name ?? 'Unknown' }}</dd>
              </div>
              <div>
                <dt>Resolution</dt>
                <dd>
                  {{ article.imageWidth && article.imageHeight ? `${article.imageWidth} × ${article.imageHeight}` : 'Unknown' }}
                </dd>
              </div>
              <div>
                <dt>Steps</dt>
                <dd>{{ article.steps ?? 'Unknown' }}</dd>
              </div>
              <div>
                <dt>Guidance</dt>
                <dd>{{ article.guidanceScale ?? 'Unknown' }}</dd>
              </div>
              <div>
                <dt>Seed</dt>
                <dd>{{ article.seed ?? 'Unknown' }}</dd>
              </div>
            </dl>
            <ion-button v-if="article.path" size="small" fill="outline" :href="article.path" target="_blank" rel="noopener">
              View on Promptual
            </ion-button>
          </ion-card-content>
        </ion-card>
      </section>

      <section v-if="related.length" class="detail-section">
        <h2>Similar images</h2>
        <div class="related">
          <router-link v-for="item in related" :key="item.id" :to="`/tabs/tab1/${item.id}`">
            <img :src="item.imageUrl ?? ''" :alt="item.title" loading="lazy" />
            <span>{{ item.title }}</span>
          </router-link>
        </div>
      </section>

      <ErrorState
        v-if="error && !loading"
        :error="error"
        title="Artwork did not load"
        message="This image may be unavailable, or the connection may have dropped."
        :on-retry="fetchArticle"
        :on-back="goToGallery"
      />

      <ion-toast
        :is-open="toastOpen"
        :message="toastMessage"
        :duration="toastMessage.length > 40 ? 12000 : 2000"
        :buttons="[{ text: 'OK', role: 'cancel' }]"
        @didDismiss="toastOpen = false"
      />
    </ion-content>

    <ImageViewer
      :is-open="imageViewerOpen"
      :image-url="viewerArticle?.imageUrl || null"
      :title="viewerArticle?.title || ''"
      :article="viewerArticle"
      :nsfw="viewerArticle?.nsfw"
      :fallback-id="viewerNext?.id ?? viewerPrev?.id ?? null"
      @flag-result="showToast"
      @deleted="onDeleted"
      :has-prev="!!viewerPrev"
      :has-next="!!viewerNext || articlesStore.hasMore"
      @close="closeImageViewer"
      @prev="stepViewer(viewerPrev)"
      @next="stepViewerNext"
    />
  </ion-page>
</template>

<script setup lang="ts">
import { useRecentStore } from '@/stores/recent';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonImg,
  IonButtons,
  IonBackButton,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonChip,
  IonLabel,
  IonSkeletonText,
  IonButton,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonToast,
} from '@ionic/vue';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { copyText } from '@/utils/clipboard';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Media } from '@capacitor-community/media';
import { downloadOutline, searchOutline, shareSocialOutline, heart, heartOutline } from 'ionicons/icons';
import CopyPromptButton from '@/components/CopyPromptButton.vue';
import ArtworkActions from '@/components/ArtworkActions.vue';
import ImageViewer from '@/components/ImageViewer.vue';
import ErrorState from '@/components/ErrorState.vue';
import NsfwFlagButton from '@/components/NsfwFlagButton.vue';
import DeleteArticleButton from '@/components/DeleteArticleButton.vue';
import { useArticlesStore } from '@/stores/articles';
import { relatedImages } from '@/composables/gallery';
import { useUiStore } from '@/stores/ui';
import { createSwipeTracker } from '@/utils/swipe';

const recent = useRecentStore();
const route = useRoute();
const router = useRouter();
const articlesStore = useArticlesStore();
const uiStore = useUiStore();

const articleId = computed(() => route.params.id as string);
const article = computed(() => articlesStore.favoritedArticles.find((item) => item.id === articleId.value));
const galleryArticles = computed(() => {
  const all = articlesStore.favoritedArticles;
  if (uiStore.nsfwFilter === 'safe') return all.filter((item) => !item.nsfw);
  if (uiStore.nsfwFilter === 'nsfw') return all.filter((item) => item.nsfw);
  return all;
});
const related = computed(() => article.value ? relatedImages(article.value, galleryArticles.value) : []);
const viewerId = ref<string | null>(null);
function neighborOf(id: string, step: 1 | -1) {
  const index = galleryArticles.value.findIndex((item) => item.id === id);
  return index >= 0 ? galleryArticles.value[index + step] ?? null : null;
}
const pageNext = computed(() => neighborOf(articleId.value, 1));
const pagePrev = computed(() => neighborOf(articleId.value, -1));
const viewerKey = computed(() => viewerId.value ?? articleId.value);
const viewerArticle = computed(
  () => galleryArticles.value.find((item) => item.id === viewerKey.value) ?? article.value ?? null
);
const viewerNext = computed(() => neighborOf(viewerKey.value, 1));
const viewerPrev = computed(() => neighborOf(viewerKey.value, -1));
const loading = ref(false);
const error = ref<string | null>(null);
const actionMessage = ref('');
const toastMessage = computed(() => actionMessage.value);
const toastOpen = ref(false);
const imageViewerOpen = ref(false);
const isIos = computed(() => Capacitor.getPlatform() === 'ios');
const isAndroid = computed(() => Capacitor.getPlatform() === 'android');

const formattedDate = computed(() => {
  if (!article.value?.created) {
    return '';
  }
  return new Date(article.value.created).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
});

const heroStyle = computed(() => {
  if (!article.value?.imageWidth || !article.value?.imageHeight) {
    return undefined;
  }
  return { aspectRatio: `${article.value.imageWidth} / ${article.value.imageHeight}` };
});

function showToast(message: string) {
  actionMessage.value = message;
  toastOpen.value = true;
}

async function fetchArticle() {
  loading.value = true;
  error.value = null;

  try {
    await articlesStore.loadArticle(articleId.value);
    if (!article.value) {
      error.value = 'Artwork not found';
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Artwork did not load';
  } finally {
    loading.value = false;
  }
}

function openImageViewer() {
  if (article.value?.imageUrl) {
    imageViewerOpen.value = true;
  }
}

const pageSwipe = createSwipeTracker((direction) => {
  if (imageViewerOpen.value) return;
  void goToNeighbor(direction === 'left' ? pageNext.value : pagePrev.value);
});

async function goToNeighbor(target: { id: string } | null) {
  if (target) {
    await router.replace(`/tabs/tab1/${target.id}`);
  }
}

function stepViewer(target: { id: string } | null) {
  if (target) {
    viewerId.value = target.id;
  }
}

async function stepViewerNext() {
  if (!viewerNext.value && articlesStore.hasMore && !articlesStore.isLoading) {
    await articlesStore.loadNextPage();
  }
  stepViewer(viewerNext.value);
}

async function onDeleted() {
  imageViewerOpen.value = false;
  viewerId.value = null;
  // Step back to the list the image was opened from (gallery, random, favorites).
  if (window.history.state?.back) {
    router.back();
  } else {
    await router.replace('/tabs/tab1');
  }
}

async function closeImageViewer() {
  const target = viewerId.value;
  imageViewerOpen.value = false;
  viewerId.value = null;
  if (target && target !== articleId.value) {
    await router.replace(`/tabs/tab1/${target}`);
  }
}

function toggleFavorite() {
  if (article.value) {
    articlesStore.toggleFavorite(article.value.id);
    showToast(article.value.isFavorite ? 'Added to favorites' : 'Removed from favorites');
  }
}

async function fetchImageData() {
  if (!article.value?.imageUrl) {
    throw new Error('No image available.');
  }
  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.request({
      url: article.value.imageUrl,
      method: 'GET',
      responseType: 'blob',
    });
    if (response.status < 200 || response.status >= 300) {
      throw new Error('Failed to download image.');
    }
    const contentTypeHeader = Object.entries(response.headers ?? {}).find(
      ([key]) => key.toLowerCase() === 'content-type'
    );
    const mimeType = contentTypeHeader ? String(contentTypeHeader[1]) : 'image/jpeg';
    const dataUrl = `data:${mimeType};base64,${String(response.data ?? '')}`;
    return { dataUrl };
  }
  const response = await fetch(article.value.imageUrl);
  if (!response.ok) {
    throw new Error('Failed to download image.');
  }
  const blob = await response.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image.'));
    reader.readAsDataURL(blob);
  });
  return { dataUrl };
}

async function shareFile() {
  if (!article.value) return;
  try {
    const { dataUrl } = await fetchImageData();
    const { uri } = await Filesystem.writeFile({
      path: `promptual-${article.value.id}.jpg`,
      data: dataUrl.split(',')[1] ?? '',
      directory: Directory.Cache,
    });
    await Share.share({ title: article.value.title, files: [uri] });
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Share failed.');
  }
}

async function shareImage() {
  if (!article.value) {
    return;
  }

  const link = new URL('https://promptual-app.puntuale.nl/');
  link.searchParams.set('artwork', article.value.id);
  const data = { title: article.value.title, url: link.href };
  try {
    if (Capacitor.isNativePlatform()) {
      await Share.share(data);
    } else if (navigator.share) {
      await navigator.share(data);
    } else {
      await copyText(link.href);
      showToast('Link copied.');
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return;
    showToast(err instanceof Error ? err.message : 'Share failed.');
  }
}

async function saveToPhotos() {
  if (!article.value?.imageUrl) {
    showToast('No image available.');
    return;
  }
  try {
    if (Capacitor.isNativePlatform()) {
      let albumIdentifier: string | undefined;
      if (isAndroid.value) {
        const albumName = 'Promptual';
        const { albums } = await Media.getAlbums();
        const existing = albums.find((album) => album.name === albumName);
        if (!existing) {
          await Media.createAlbum({ name: albumName });
          const refreshed = await Media.getAlbums();
          albumIdentifier = refreshed.albums.find((album) => album.name === albumName)?.identifier;
        } else {
          albumIdentifier = existing.identifier;
        }
      }
      await Media.savePhoto({
        path: article.value.imageUrl,
        albumIdentifier,
        fileName: `promptual-${article.value.id}`,
      });
      showToast('Saved to Photos.');
      return;
    }
    const link = document.createElement('a');
    link.href = article.value.imageUrl;
    link.download = `${article.value.title}.png`;
    link.click();
    showToast('Download started.');
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Save failed.');
  }
}

function goToTags() {
  router.push({ path: '/tabs/tab2', query: { focus: 'search' } });
}

function goToGallery() {
  router.push('/tabs/tab1');
}

async function onRefresh(event: CustomEvent) {
  await fetchArticle();
  const target = event.target as { complete?: () => void };
  target.complete?.();
}

onMounted(() => {
  fetchArticle();
});
</script>

<style scoped>
.related {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(135px, 100%), 1fr));
  gap: var(--space-sm);
}

.related a {
  color: var(--ion-color-primary);
  font-weight: 600;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.related img {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 10px;
  margin-bottom: var(--space-xs);
}

.detail-hero {
  width: 100%;
  max-width: 900px;
  margin-inline: auto;
  padding: var(--space-md) var(--page-gutter) 0;
  box-sizing: border-box;
}

.detail-hero__media {
  border-radius: 12px;
  overflow: hidden;
  background: var(--surface-muted);
  aspect-ratio: 4 / 5;
  cursor: zoom-in;
  border: 1px solid var(--border-subtle);
  outline: none;
}

.detail-hero__media:focus-visible {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ion-color-primary) 30%, transparent);
}

.detail-hero__placeholder {
  display: grid;
  place-items: center;
  min-height: 240px;
  color: var(--text-muted);
  font-weight: 600;
}

.detail-hero__meta {
  margin-top: var(--space-md);
}

.detail-kicker {
  margin: 0 0 var(--space-xs);
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0;
  color: var(--text-soft);
}

.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  margin-bottom: var(--space-sm);
}

.detail-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  margin-top: var(--space-sm);
}

.detail-actions ion-button {
  min-height: 44px;
  margin: 0;
}

.detail-tag-label {
  font-weight: 700;
  font-size: 0.85rem;
}

.detail-tags :deep(ion-chip) {
  --background: var(--surface-muted);
  --color: var(--text-muted);
  min-height: 28px;
  margin: 0;
  border: 1px solid var(--border-subtle);
}

.detail-tags :deep(ion-chip[color='danger']) {
  --background: var(--color--red);
  --color: var(--color--on-accent);
}

.detail-section {
  width: 100%;
  max-width: 900px;
  margin-inline: auto;
  padding: var(--space-sm) var(--page-gutter) 0;
  box-sizing: border-box;
}

.detail-section ion-card {
  margin: 0;
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  box-shadow: var(--shadow-sm);
}

.detail-section :deep(ion-card-title) {
  font-family: Lora, georgia, serif;
  font-size: 1.12rem;
  line-height: 1.25;
}

.detail-prompt, .detail-negative {
  -webkit-user-select: text;
  user-select: text;
}

.detail-prompt {
  white-space: pre-wrap;
  line-height: 1.55;
  color: var(--color--gray-5);
}

.detail-negative {
  margin-top: var(--space-sm);
  color: color-mix(in srgb, var(--color--red) 72%, var(--color--gray-5));
}

.detail-metadata {
  display: grid;
  gap: var(--space-sm);
  margin: 0 0 var(--space-md);
}

.detail-metadata div {
  display: grid;
  grid-template-columns: minmax(7rem, auto) minmax(0, 1fr);
  align-items: start;
  gap: 12px;
}

.detail-metadata dt {
  font-weight: 600;
  color: var(--text-muted);
}

.detail-metadata dd {
  margin: 0;
  color: var(--color--gray-5);
  text-align: right;
  overflow-wrap: anywhere;
}

@media (max-width: 480px) {
  .detail-metadata div {
    grid-template-columns: 1fr;
    gap: var(--space-2xs);
  }

  .detail-metadata dd {
    text-align: start;
  }
}

.detail-loading {
  width: 100%;
  max-width: 900px;
  margin-inline: auto;
  padding: var(--space-md) var(--page-gutter);
  display: grid;
  gap: var(--space-sm);
  box-sizing: border-box;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.artwork-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 480px) {
  .title-row .title-logo { display: none; }
}

.title-logo {
  height: 32px;
  width: 32px;
}
</style>
