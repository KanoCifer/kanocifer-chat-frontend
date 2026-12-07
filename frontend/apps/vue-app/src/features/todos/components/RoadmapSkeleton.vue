<template>
  <!-- 取数中的排期轴占位 —— 形状贴近真实行，切换视窗时不跳版。 -->
  <div class="min-w-0 flex-1" aria-hidden="true">
    <div class="border-border/60 flex h-10 items-center gap-3 border-b px-4">
      <div class="bg-surface h-2.5 w-20 shrink-0 animate-pulse rounded"></div>
      <div class="bg-surface/60 h-3 w-1/4 shrink-0 animate-pulse rounded-full"></div>
    </div>
    <div
      v-for="n in rows"
      :key="n"
      class="border-border/60 flex h-10 items-center gap-3 border-b px-4"
    >
      <div class="bg-surface h-2.5 w-28 shrink-0 animate-pulse rounded"></div>
      <div
        class="bg-surface/70 h-4 shrink-0 animate-pulse rounded-full"
        :style="{ width: barWidth(n) }"
      ></div>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ rows?: number }>(), { rows: 8 });

/** 条宽按行号错开，避免整片齐刷刷的占位。 */
function barWidth(n: number): string {
  return 16 + ((n * 7) % 5) * 9 + '%';
}
</script>
