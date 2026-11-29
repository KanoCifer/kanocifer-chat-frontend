<template>
  <button
    type="button"
    class="bg-card/30 group block w-full rounded-3xl border p-3 text-left"
    :aria-label="`open ${task.title}`"
    @click="$emit('open', task.slug)"
  >
    <div class="grid grid-cols-[auto_1fr] items-start gap-3">
      <!-- LEFT: task state badge — 语义图标（逾期 / 临近 / 无期限 / 子任务 / 规格） -->
      <div class="relative shrink-0 pt-0.5">
        <div
          class="flex size-12 items-center justify-center rounded-full"
          :class="stateMeta.toneClass"
          :title="stateMeta.label"
        >
          <component
            :is="stateMeta.icon"
            class="size-6"
            :stroke-width="1.75"
            aria-hidden="true"
          />
        </div>
      </div>

      <!-- RIGHT: title, badges, desc, footer -->
      <div class="flex min-w-0 flex-col gap-1.5">
        <div class="text-ink truncate text-sm leading-snug font-medium">
          {{ task.title }}
        </div>

        <div class="flex flex-wrap items-center gap-1">
          <SlugBadge :slug="task.slug" />
          <StatusChip :type="task.type" />
          <PriorityBadge :priority="task.priority" />
          <KindBadge :kind="task.kind" />
        </div>

        <p
          v-if="task.description"
          class="text-muted line-clamp-2 text-xs leading-relaxed"
        >
          {{ task.description }}
        </p>

        <div class="mt-1 flex items-center justify-between gap-2">
          <div
            class="flex items-center gap-2 font-mono text-[11px] tabular-nums"
            :class="dueLabel.overdue ? 'text-destructive' : 'text-muted'"
          >
            <svg
              class="h-[11px] w-[11px] shrink-0"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect x="2" y="3" width="12" height="11" rx="1.5" />
              <path d="M2 6.5h12" />
              <path d="M5.5 1.5v3M10.5 1.5v3" />
            </svg>
            <span>{{ dueLabel.text }}</span>
          </div>

          <!-- actions (reveal on hover). @click.stop so the outer button's open event doesn't fire. -->
          <div class="fc-actions flex items-center gap-1">
            <button
              type="button"
              class="text-muted border-border bg-surface hover:text-ink grid h-6 w-6 place-items-center rounded-full border transition-colors"
              title="推进状态"
              aria-label="推进状态"
              @click.stop="$emit('cycle', task.slug)"
            >
              <svg
                class="h-[11px] w-[11px]"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M3 8a5 5 0 0 1 8.5-3.5L13 6" />
                <path d="M13 3v3h-3" />
                <path d="M13 8a5 5 0 0 1-8.5 3.5L3 10" />
                <path d="M3 13v-3h3" />
              </svg>
            </button>
            <button
              type="button"
              class="text-muted hover:text-destructive border-border bg-surface grid h-6 w-6 place-items-center rounded-full border transition-colors"
              title="删除"
              aria-label="删除"
              @click.stop="$emit('delete', task.slug)"
            >
              <svg
                class="h-[11px] w-[11px]"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M3 4.5h10" />
                <path d="M6.5 4.5V3.5a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1" />
                <path
                  d="M4.5 4.5l.7 8a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.7-8"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { DevTask } from '@/features/todos/api';
import {
  pickTaskState,
  TASK_STATE_TONE_CLASS,
} from '@/features/todos/taskState';
import StatusChip from './StatusChip.vue';
import PriorityBadge from './PriorityBadge.vue';
import KindBadge from './KindBadge.vue';
import SlugBadge from './SlugBadge.vue';

// ── Due-date label formatting (C-ring uses "overdue Nd" or "M月 DD" or "—") ──
function formatDue(due: string | null | undefined): {
  text: string;
  overdue: boolean;
} {
  if (!due) return { text: '—', overdue: false };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDate = new Date(due);
  if (Number.isNaN(dueDate.getTime())) return { text: due, overdue: false };
  if (dueDate < today) {
    const days = Math.floor((today.getTime() - dueDate.getTime()) / 86400000);
    return { text: `overdue ${days}d`, overdue: true };
  }
  const m = dueDate.getMonth() + 1;
  const d = String(dueDate.getDate()).padStart(2, '0');
  return { text: `${m}月 ${d}`, overdue: false };
}

const props = defineProps<{ task: DevTask }>();
defineEmits<{
  open: [slug: string];
  cycle: [slug: string];
  delete: [slug: string];
}>();

const stateMeta = computed(() => {
  const state = pickTaskState(props.task);
  return { ...state, toneClass: TASK_STATE_TONE_CLASS[state.tone] };
});
const dueLabel = computed(() => formatDue(props.task.due_date));
</script>

<style scoped>
/* Reveal action buttons on group hover (matches C-ring's .fc:hover .fc-actions).
   opacity + transition-opacity 都是合成层属性，不触发 paint。 */
.fc-actions {
  opacity: 0;
  transition: opacity 150ms ease;
}
.group:hover .fc-actions,
.group:focus-within .fc-actions {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .fc-actions {
    transition: none;
  }
}
</style>
