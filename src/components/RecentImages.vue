<template>
  <details v-if="recent.items.length" class="section-pad recent" @toggle="setOpen">
    <summary>Recently viewed</summary>
    <template v-if="open">
      <div v-if="visible.length" class="strip">
        <router-link v-for="item in visible" :key="item.id" :to="`/tabs/tab1/${item.id}`">
          <img :src="item.thumbnailUrl || item.src" @error="fallback($event, item.src)" :alt="item.title" loading="lazy" decoding="async" />
        </router-link>
      </div>
      <p v-else>No recent images match your filter.</p>
      <button type="button" @click="recent.clear">Clear viewing history</button>
    </template>
  </details>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRecentStore } from '@/stores/recent';
import { useUiStore } from '@/stores/ui';

const recent = useRecentStore();
const ui = useUiStore();
const open = ref(false);
function fallback(event: Event, src: string) {
  const image = event.target as HTMLImageElement;
  if (image.src !== new URL(src, document.baseURI).href) image.src = src;
}
function setOpen(event: Event) {
  open.value = (event.target as HTMLDetailsElement).open;
}
const visible = computed(() => recent.items.filter(item =>
  ui.nsfwFilter === 'all' || item.nsfw === (ui.nsfwFilter === 'nsfw')
));
</script>

<style scoped>
.recent summary, .recent button {
  color: var(--ion-color-primary);
  padding-block: 10px;
  font: inherit;
  font-weight: 600;
  background: transparent;
  cursor: pointer;
}

.strip {
  display: flex;
  gap: var(--space-xs);
  overflow-x: auto;
  padding: 4px;
}

.strip img {
  display: block;
  width: 96px;
  max-width: none;
  height: 96px;
  border-radius: 10px;
  object-fit: cover;
}
</style>
