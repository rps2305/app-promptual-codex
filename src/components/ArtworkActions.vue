<template>
  <CuratorButton />
  <ion-button
    v-if="article"
    aria-label="Favorite"
    :aria-pressed="saved"
    :title="saved ? 'Remove from favorites' : 'Add to favorites'"
    @click="store.toggleFavorite(article.id, article)"
  >
    <ion-icon
      slot="icon-only"
      aria-hidden="true"
      :icon="saved ? heart : heartOutline"
      :color="saved ? 'primary' : undefined"
    />
  </ion-button>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonButton, IonIcon } from '@ionic/vue';
import { heart, heartOutline } from 'ionicons/icons';
import CuratorButton from './CuratorButton.vue';
import { useArticlesStore } from '@/stores/articles';
import type { Article } from '@/types';

const props = defineProps<{ article?: Article | null }>();
const store = useArticlesStore();
const saved = computed(() => !!props.article && store.favoriteIds.includes(props.article.id));
</script>
