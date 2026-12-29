<template>
  <ion-app>
    <InstallPrompt />
    <ion-toast
      :is-open="updateAvailable"
      position="top"
      message="A new version of Promptual is available."
      :buttons="updateButtons"
      @didDismiss="updateAvailable = false"
    />
    <ion-router-outlet />
    <CuratorLogin :is-open="auth.loginOpen" @close="closeLogin" />
  </ion-app>
</template>

<script setup lang="ts">
import { watchForUpdates } from '@/utils/updates';
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonApp, IonRouterOutlet, IonToast } from '@ionic/vue';
import InstallPrompt from '@/components/InstallPrompt.vue';
import CuratorLogin from '@/components/CuratorLogin.vue';
import { useAuthStore } from '@/stores/auth';

const updateAvailable = ref(false);
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  watchForUpdates(() => { updateAvailable.value = true; }).catch(console.warn);
}

async function applyUpdate() {
  const registration = await navigator.serviceWorker.ready;
  if (!registration.waiting) {
    window.location.reload();
    return;
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
  registration.waiting.postMessage({ type: 'SKIP_WAITING' });
}

const updateButtons = [
  { text: 'Later', role: 'cancel' },
  { text: 'Update', handler: () => { void applyUpdate(); } }
];

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

// Hidden entry point: add ?curator to any page address.
watch(
  () => route.query.curator,
  (value) => {
    if (value !== undefined) {
      auth.openLogin();
    }
  },
  { immediate: true }
);

function closeLogin() {
  auth.closeLogin();
  if (route.query.curator !== undefined) {
    const rest = { ...route.query };
    delete rest.curator;
    void router.replace({ path: route.path, query: rest });
  }
}
</script>
