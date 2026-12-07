<template>
  <!-- 未排期池 —— 没有落点的任务在这里，点一条排到今天。 -->
  <aside
    class="border-border bg-surface/30 hidden w-72 shrink-0 flex-col border-r lg:flex"
    aria-label="未排期"
  >
    <div class="border-border flex items-center justify-between border-b px-4 py-3">
      <h2 class="text-ink text-[13px] font-medium">未排期</h2>
      <span class="text-muted text-[11px] tabular-nums">{{ tasks.length }}</span>
    </div>

    <ul class="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-3">
      <li v-for="task in tasks" :key="task.slug">
        <button
          type="button"
          class="bg-card border-border hover:border-accent/40 focus-visible:ring-ring group flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
          :title="'把「' + task.title + '」排到今天'"
          @click="emit('schedule', task.slug)"
        >
          <span class="min-w-0 flex-1">
            <span class="text-ink block truncate text-[13px]">{{ task.title }}</span>
            <span class="text-muted mt-0.5 block text-[10px]">{{ task.scope }}</span>
          </span>
          <CalendarPlus
            class="text-muted group-hover:text-accent h-3.5 w-3.5 shrink-0 transition-colors duration-150"
            aria-hidden="true"
          />
        </button>
      </li>
      <li v-if="!tasks.length" class="text-muted px-1 text-[11px]">
        所有任务都已排期
      </li>
    </ul>

    <p class="text-muted border-border border-t px-4 py-3 text-[11px] leading-relaxed">
      点一条排到今天 · 条的右端即截止日
    </p>
  </aside>
</template>

<script setup lang="ts">
import { CalendarPlus } from '@lucide/vue';
import type { DevTask } from '@/features/todos/api';

defineProps<{ tasks: DevTask[] }>();

const emit = defineEmits<{ schedule: [slug: string] }>();
</script>
