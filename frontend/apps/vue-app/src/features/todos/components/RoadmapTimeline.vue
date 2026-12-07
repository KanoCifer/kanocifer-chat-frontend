<template>
  <!-- 排期轴 —— 所有任务沿时间收敛到"今天"。 -->
  <div class="flex min-w-0 flex-1 flex-col" aria-label="排期时间轴">
    <!-- 刻度 -->
    <div
      class="border-border grid h-10 shrink-0 grid-cols-[var(--lane-w)_1fr] items-end border-b"
    >
      <div class="text-muted px-4 pb-2 text-[10px] tracking-widest">任务</div>
      <div class="relative h-full">
        <span
          v-for="tick in ticks"
          :key="tick.left"
          class="text-muted absolute bottom-2 -translate-x-1/2 text-[10px] tabular-nums"
          :style="{ left: tick.left + '%' }"
        >
          {{ tick.label }}
        </span>
      </div>
    </div>

    <!-- 轨道 -->
    <div class="min-h-0 flex-1 overflow-y-auto">
      <p
        v-if="!groups.length"
        class="text-muted px-4 py-12 text-center text-sm"
      >
        没有可排期的任务
      </p>

      <template v-for="group in groups" :key="group.key">
        <div
          class="bg-surface/40 border-border grid grid-cols-[var(--lane-w)_1fr] border-b px-4 py-1.5"
        >
          <h3 class="text-muted col-span-2 truncate text-[11px]">
            {{ group.label }}
            <span class="text-muted/70 ml-1 text-[10px] tabular-nums">{{
              group.rows.length
            }}</span>
          </h3>
        </div>

        <div
          v-for="row in group.rows"
          :key="row.task.slug"
          class="border-border/60 hover:bg-card/40 grid grid-cols-[var(--lane-w)_1fr] border-b transition-colors duration-150"
        >
          <div class="flex h-10 min-w-0 items-center px-4">
            <button
              type="button"
              :data-task-slug="row.task.slug"
              class="focus-visible:ring-ring flex min-w-0 max-w-full items-center gap-1.5 rounded text-left focus-visible:ring-2 focus-visible:outline-none"
              @click="emit('open', row.task.slug)"
            >
              <span
                class="h-1.5 w-1.5 shrink-0 rounded-full"
                :class="dotClass(row.task.status)"
                aria-hidden="true"
              ></span>
              <span class="text-ink truncate text-[12px]">{{ row.task.title }}</span>
            </button>
          </div>

          <div class="relative h-10">
            <span
              v-for="left in dayLines"
              :key="left"
              class="border-border/40 absolute top-0 bottom-0 w-px"
              :style="{ left: left + '%' }"
              aria-hidden="true"
            ></span>
            <span
              class="bg-accent/50 absolute top-0 bottom-0 w-px"
              :style="{ left: todayPercent + '%' }"
              aria-hidden="true"
            ></span>
            <button
              type="button"
              :data-task-bar="row.task.slug"
              class="bar-in focus-visible:ring-ring absolute top-1/2 flex h-5 -translate-y-1/2 items-center overflow-hidden rounded-md transition-[left,width] duration-300 ease-out focus-visible:ring-2 focus-visible:outline-none"
              :class="[
                barClass(row.bar.tone),
                selectedSlug === row.task.slug ? 'ring-accent ring-2' : '',
              ]"
              :style="{ left: row.bar.left + '%', width: row.bar.width + '%' }"
              :aria-label="row.task.title ?? row.task.slug"
              @click="emit('open', row.task.slug)"
            >
              <span class="block min-w-0 truncate pl-2 pr-3 text-[11px]">{{
                row.task.title
              }}</span>
            </button>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { DevTask, DevTaskStatus } from '@/features/todos/api';
import type { RoadmapBarTone } from '@/features/todos/composables/roadmap';
import {
  roadmapDayLines,
  roadmapDomain,
  roadmapGroups,
  roadmapTicks,
  roadmapTodayPercent,
} from '@/features/todos/composables/roadmap';

const props = defineProps<{
  tasks: DevTask[];
  selectedSlug?: string | null;
}>();

const emit = defineEmits<{ open: [slug: string] }>();

// 横轴自适应取数结果（截止日区间），今天永远在轴上
const domain = computed(() => roadmapDomain(props.tasks));
const groups = computed(() => roadmapGroups(props.tasks, domain.value));
const ticks = computed(() => roadmapTicks(domain.value));
const dayLines = computed(() => roadmapDayLines(domain.value));
const todayPercent = computed(() => roadmapTodayPercent(domain.value));

function dotClass(status: DevTaskStatus): string {
  switch (status) {
    case '进行中':
      return 'bg-accent';
    case '待排期':
      return 'bg-chart-3';
    case '已搁置':
      return 'bg-warning';
    case '已完成':
      return 'bg-success';
    default:
      return 'bg-border';
  }
}

function barClass(tone: RoadmapBarTone): string {
  if (tone === 'done') return 'bg-success/25 text-success';
  if (tone === 'overdue') return 'bg-destructive/25 text-destructive';
  return 'bg-accent/20 text-ink';
}
</script>

<style scoped>
.bar-in {
  animation: bar-in 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes bar-in {
  from {
    opacity: 0;
    transform: translateY(-50%) scaleX(0.4);
    transform-origin: left center;
  }
  to {
    opacity: 1;
    transform: translateY(-50%) scaleX(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .bar-in {
    animation: none;
  }
}
</style>
