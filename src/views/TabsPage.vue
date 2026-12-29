<template>
  <ion-page>
    <ion-router-outlet></ion-router-outlet>
    <nav class="app-tab-nav" aria-label="Primary">
      <button
        v-for="item in tabs"
        :key="item.path"
        type="button"
        class="app-tab-nav__button"
        :class="{ 'app-tab-nav__button--active': isActive(item.path) }"
        :aria-current="isActive(item.path) ? 'page' : undefined"
        @click="goToTab(item.path)"
      >
        <ion-icon aria-hidden="true" :icon="item.icon" />
        <span>{{ item.label }}</span>
      </button>
    </nav>
  </ion-page>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonIcon, IonPage, IonRouterOutlet } from '@ionic/vue';
import { imagesOutline, pricetagsOutline, shuffleOutline, playOutline, heartOutline } from 'ionicons/icons';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();
const tabs = [
  { path: '/tabs/tab1', label: 'Gallery', icon: imagesOutline },
  { path: '/tabs/tab2', label: 'Tags', icon: pricetagsOutline },
  { path: '/tabs/tab3', label: 'Random', icon: shuffleOutline },
  { path: '/tabs/slideshow', label: 'Slide show', icon: playOutline },
  { path: '/tabs/favorites', label: 'Favorites', icon: heartOutline },
];
const currentPath = computed(() => route.path);

function isActive(path: string) {
  if (path === '/tabs/tab1') {
    return currentPath.value === path || currentPath.value.startsWith('/tabs/tab1/');
  }
  return currentPath.value === path;
}

function goToTab(path: string) {
  if (currentPath.value !== path) {
    router.push(path);
  }
}
</script>

<style scoped>
.app-tab-nav {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1000;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  min-height: calc(64px + env(safe-area-inset-bottom));
  padding-bottom: env(safe-area-inset-bottom);
  background: var(--ion-card-background);
  border-top: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-nav);
}

.app-tab-nav__button {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 2px;
  min-width: 0;
  min-height: 64px;
  padding: 6px 4px;
  border: 0;
  background: transparent;
  color: var(--text-muted);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  touch-action: manipulation;
}

.app-tab-nav__button ion-icon {
  font-size: 22px;
  padding: 4px 15px;
  border-radius: 10px;
}

.app-tab-nav__button:hover ion-icon {
  background: var(--surface-muted);
}

.app-tab-nav__button.app-tab-nav__button--active ion-icon {
  background: var(--brand-clay);
  color: var(--color--gold);
}

.app-tab-nav__button--active {
  color: var(--ion-color-primary);
}

.app-tab-nav__button:focus-visible {
  outline: 3px solid var(--color--focus-ring);
  outline-offset: -5px;
}

@media (max-width: 420px) {
  .app-tab-nav__button {
    font-size: 0.75rem;
  }
}

.app-tab-nav__button span {
  overflow: hidden;
  max-width: 100%;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
