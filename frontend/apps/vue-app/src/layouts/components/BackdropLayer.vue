<script setup lang="ts">
/*
 * 背景层 —— 柔光 mesh。
 *
 * 层结构见 styles/backgrounds.css：
 *   .scheme-base   底色
 *   .scheme-blob×3 光斑，--depth 决定各自的视差幅度
 *   .scheme-pointer 跟随鼠标的柔光
 *   .scheme-grain  颗粒噪点
 *
 * scale / blur / brightness 三个调整仍生效：
 *   · scale 直接作用于 .scheme-bg 容器
 *   · blur + brightness 通过额外的 backdrop-filter 蒙版层实现
 *
 * 鼠标跟踪只在首页启用：阅读页（博客、长文）背后有跟随光会干扰阅读。
 * 指针位置由 usePointerParallax 写成 CSS 变量，不触发逐帧渲染。
 */
import { useThemeStore } from '@/stores';
import { usePointerParallax } from '@/composables';
import { computed, useTemplateRef } from 'vue';

const props = defineProps<{ isEntryView: boolean }>();

const themeStore = useThemeStore();
const backdropRef = useTemplateRef<HTMLElement>('backdrop');

const trackPointer = computed(() => props.isEntryView);
usePointerParallax(backdropRef, { enabled: trackPointer });
</script>

<template>
  <div
    ref="backdrop"
    class="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    aria-hidden="true"
  >
    <div
      class="scheme-bg"
      :style="{ transform: `scale(${themeStore.bgScale})` }"
    >
      <div class="scheme-base" />
      <div class="scheme-blob scheme-blob--a" />
      <div class="scheme-blob scheme-blob--b" />
      <div class="scheme-blob scheme-blob--c" />
    </div>

    <div class="scheme-pointer" />
    <div class="scheme-grain" />

    <!-- 模糊 + 亮度蒙版层：用 backdrop-filter 作用在下方渐变上，避免 filter 在同一节点上翻倍占用 GPU 纹理 -->
    <div
      v-if="themeStore.bgBlur > 0 || themeStore.bgBrightness !== 1"
      class="pointer-events-none absolute inset-0"
      :style="{
        backdropFilter: `blur(${themeStore.bgBlur}px) brightness(${themeStore.bgBrightness})`,
        WebkitBackdropFilter: `blur(${themeStore.bgBlur}px) brightness(${themeStore.bgBrightness})`,
      }"
    />
  </div>
</template>
