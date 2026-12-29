import { createApp, watch } from 'vue'
import App from './App.vue'
import router from './router';
import pinia from './stores';

import { IonicVue } from '@ionic/vue';

/* Core CSS required for Ionic components to work properly */
import '@ionic/vue/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/float-elements.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/text-transformation.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';

/**
 * Ionic Dark Mode
 * -----------------------------------------------------
 * For more info, please see:
 * https://ionicframework.com/docs/theming/dark-mode
 */

/* @import '@ionic/vue/css/palettes/dark.always.css'; */
/* @import '@ionic/vue/css/palettes/dark.class.css'; */
import '@ionic/vue/css/palettes/dark.class.css';

/* Theme variables */
import './theme/variables.css';
import { useArticlesStore } from './stores/articles';
import { useUiStore } from './stores/ui';

if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations()
    .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
    .catch(() => {
      /* Ignore development-only cache cleanup failures. */
    });
}

const app = createApp(App)
  .use(IonicVue, {
    animated: typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  .use(router)
  .use(pinia);

if (typeof window !== 'undefined') {
  useArticlesStore(pinia).loadFavorites();
  const ui = useUiStore(pinia);
  ui.loadRecentSearches();
  const scheme = window.matchMedia('(prefers-color-scheme: dark)');
  const applyTheme = () => {
    document.documentElement.classList.toggle('ion-palette-dark',
      ui.theme === 'dark' || (ui.theme === 'system' && scheme.matches));
  };
  scheme.addEventListener('change', applyTheme);
  watch(() => ui.theme, applyTheme, { immediate: true });
}

router.isReady().then(() => {
  app.mount('#app');
});
