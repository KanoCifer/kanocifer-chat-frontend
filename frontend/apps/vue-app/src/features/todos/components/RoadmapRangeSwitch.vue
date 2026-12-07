<template>
  <!-- 视窗切换 —— 取数口径是"截止日"，三个视窗互斥。 -->
  <div
    class="bg-secondary flex h-8 shrink-0 items-center gap-0.5 rounded-lg p-0.5"
    role="group"
    aria-label="时间视窗"
  >
    <button
      v-for="r in ROADMAP_RANGES"
      :key="r.key"
      type="button"
      :title="r.hint"
      :aria-pressed="range === r.key"
      class="focus-visible:ring-ring h-7 rounded-md px-3 text-xs transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
      :class="
        range === r.key
          ? 'bg-page text-ink shadow-sm'
          : 'text-muted hover:text-ink'
      "
      @click="emit('change', r.key)"
    >
      {{ r.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
import {
  ROADMAP_RANGES,
  type RoadmapRange,
} from '@/features/todos/composables/roadmap';

defineProps<{ range: RoadmapRange }>();

const emit = defineEmits<{ change: [range: RoadmapRange] }>();
</script>
