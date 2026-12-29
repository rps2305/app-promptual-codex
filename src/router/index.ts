import { createRouter, createWebHistory } from '@ionic/vue-router';
import { RouteRecordRaw } from 'vue-router';
import Tab1Page from '@/views/Tab1Page.vue';
import TabsPage from '../views/TabsPage.vue'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    // Root links return HTTP 200 on GitHub Pages, including for social crawlers.
    redirect: to => {
      const { artwork, ...query } = to.query;
      const valid = typeof artwork === 'string' && /^[a-zA-Z0-9_-]+$/.test(artwork);
      return { path: valid ? `/tabs/tab1/${artwork}` : '/tabs/tab1', query, hash: to.hash };
    }
  },
  {
    path: '/tabs/',
    component: TabsPage,
    children: [
      {
        path: '',
        redirect: '/tabs/tab1'
      },
      {
        path: 'tab1',
        component: Tab1Page
      },
      {
        path: 'tab1/:id',
        component: () => import('@/views/ArticleDetailPage.vue')
      },
      {
        path: 'tab2',
        component: () => import('@/views/Tab2Page.vue')
      },
      {
        path: 'tab3',
        component: () => import('@/views/Tab3Page.vue')
      },
      {
        path: 'slideshow',
        component: () => import('@/views/SlideshowPage.vue')
      },
      {
        path: 'favorites',
        component: () => import('@/views/FavoritesPage.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

const STALE_CHUNK_RELOAD_KEY = 'promptual:stale-chunk-reload';

function isStaleChunkError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return [
    'Importing a module script failed',
    'Failed to fetch dynamically imported module',
    'error loading dynamically imported module',
    'Loading chunk',
    'module script failed'
  ].some(fragment => message.includes(fragment));
}

router.onError((error, to) => {
  if (!isStaleChunkError(error) || typeof window === 'undefined') {
    return;
  }

  if (sessionStorage.getItem(STALE_CHUNK_RELOAD_KEY) === '1') {
    return;
  }

  sessionStorage.setItem(STALE_CHUNK_RELOAD_KEY, '1');
  window.location.assign(to.fullPath || window.location.pathname);
});

router.afterEach(() => {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(STALE_CHUNK_RELOAD_KEY);
  }
});

export default router
