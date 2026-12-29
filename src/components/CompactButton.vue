<template>
  <button
    type="button"
    aria-label="Compact view"
    title="Compact view"
    :aria-pressed="ui.compact"
    @click="ui.toggleCompact"
  >
    <ion-icon :icon="ui.compact ? grid : gridOutline" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { grid, gridOutline } from 'ionicons/icons';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
</script>

<style scoped>
button {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  font-size: 21px;
  color: var(--brand-cream);
  background: transparent;
  cursor: pointer;
}

button[aria-pressed="true"] {
  color: var(--color--gold);
}

button:focus-visible {
  outline: 2px solid var(--color--gold);
  outline-offset: -4px;
}
</style>
