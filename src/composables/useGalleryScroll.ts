import { ref } from 'vue';
import { onIonViewDidEnter, onIonViewWillLeave } from '@ionic/vue';

// Each cached Ionic page owns its scroll element, including when another tab is visible.
export function useGalleryScroll() {
  const galleryContent = ref<{ $el: HTMLIonContentElement }>();
  let position = 0;
  let scroller: HTMLElement | undefined;

  onIonViewWillLeave(() => {
    position = scroller?.scrollTop ?? 0;
  });
  onIonViewDidEnter(async () => {
    scroller = await galleryContent.value?.$el.getScrollElement();
    if (scroller && position > 0) scroller.scrollTop = position;
  });
  return galleryContent;
}
