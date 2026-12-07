<script setup lang="ts">
import Footer from '@/layouts/components/Footer.vue';
import BackToTop from '@/layouts/components/BackToTop.vue';
import BasicNav from '@/layouts/components/BasicNav.vue';
import { AnimatePresence } from 'motion-v';
import { SPRING_BOUNCE } from '@/constants';
import { useThemeStore } from '@/stores';
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';

defineProps<{ isEntryView: boolean }>();

const themeStore = useThemeStore();
const route = useRoute();
const showBasicNav = ref<boolean | null>(null);

// 这些页面自带导航（或自成一体的工作台），不再叠全站浮动 nav。
// /todos 是排期工作台：顶部是视窗切换 + 操作条，叠 nav 会挤掉时间轴的宽度。
const SELF_NAVIGATED_ROUTES = new Set([
  '/',
  '/fishing-map',
  '/fishing-map/weather',
  '/todos',
]);

// 全屏工作台：页脚同样隐去，否则页面下方多出一截可滚动空白。
const FOOTER_HIDDEN_ROUTES = new Set(['/todos']);

// 路由 → 顶栏导航可见性
watch(
  () => route.path,
  (newPath) => {
    showBasicNav.value = !SELF_NAVIGATED_ROUTES.has(newPath);
  },
  { immediate: true },
);
</script>

<template>
  <!-- Footer -->
  <Footer
    v-if="
      themeStore.showFooter === 'true' &&
      !isEntryView &&
      !FOOTER_HIDDEN_ROUTES.has(route.path)
    "
    :is-entry-view="isEntryView"
  />

  <!-- Back to Top Button -->
  <BackToTop />

  <!-- Navigation -->
  <AnimatePresence>
    <BasicNav
      v-if="showBasicNav === true"
      :animate="{ opacity: 1, y: 0, left: '50%', filter: 'blur(0px)' }"
      :initial="{ opacity: 0, y: -40, left: '50%', filter: 'blur(2px)' }"
      :exit="{ opacity: 0, y: -40, filter: 'blur(2px)' }"
      :transition="SPRING_BOUNCE"
      class="group fixed top-12 z-9999 -translate-x-1/2 -translate-y-1/2"
    />
  </AnimatePresence>
</template>
