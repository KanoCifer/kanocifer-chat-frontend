<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-all duration-200 ease-out motion-reduce:transition-none"
      enter-from-class="translate-y-1 scale-[0.97] opacity-0"
      leave-active-class="transition-all duration-150 ease-in motion-reduce:transition-none"
      leave-to-class="scale-[0.97] opacity-0"
    >
      <div
        v-if="open && task"
        ref="cardRef"
        class="bg-card border-border fixed z-[9999] flex max-h-[calc(100vh-2rem)] w-[min(520px,calc(100vw-2rem))] flex-col rounded-xl border shadow-lg"
        :style="{ left: pos.left + 'px', top: pos.top + 'px' }"
        role="dialog"
        aria-label="任务详情"
        @click.stop
      >
        <!-- 头部 -->
        <header class="flex items-start gap-2 px-4 pt-3.5 pb-2">
          <div class="min-w-0 flex-1">
            <h2
              class="text-ink line-clamp-2 text-sm leading-snug font-semibold"
              :title="task.title ?? undefined"
            >
              {{ task.title }}
            </h2>
            <p
              class="text-muted mt-1 flex flex-wrap items-center gap-x-2 text-[11px]"
            >
              <span>{{ task.scope || '未分类' }}</span>
              <span aria-hidden="true">·</span>
              <PriorityBadge :priority="task.priority" />
              <span v-if="task.due_date" aria-hidden="true">·</span>
              <span
                v-if="task.due_date"
                :class="isOverdue ? 'text-destructive' : ''"
              >
                {{ dueLabel }}
              </span>
            </p>
          </div>
          <button
            type="button"
            class="focus-visible:ring-ring text-muted hover:text-ink hover:bg-surface shrink-0 rounded-md p-1 transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
            aria-label="关闭"
            @click="emit('close')"
          >
            <X class="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </header>

        <!-- 状态流转 -->
        <div class="px-4 pb-3">
          <div class="flex flex-wrap items-center gap-1">
            <button
              v-for="s in MAIN_STATUSES"
              :key="s"
              type="button"
              :aria-pressed="task.status === s"
              :class="[
                'focus-visible:ring-ring rounded-full border px-2 py-0.5 text-[11px] transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none',
                task.status === s
                  ? 'border-accent/40 bg-accent/15 text-ink'
                  : 'text-muted hover:border-border hover:bg-surface hover:text-ink',
              ]"
              @click="emit('set-status', task.slug, s)"
            >
              {{ s }}
            </button>
            <button
              v-if="task.status !== '已搁置'"
              type="button"
              class="focus-visible:ring-ring text-muted hover:text-ink hover:bg-surface rounded-full border border-dashed px-2 py-0.5 text-[11px] transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
              @click="emit('set-status', task.slug, '已搁置')"
            >
              搁置
            </button>
          </div>
        </div>

        <!-- 正文 -->
        <div
          class="detail-body min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 pb-3"
        >
          <div
            class="border-border flex flex-wrap items-center gap-1.5 border-t pt-3"
          >
            <TypeBadge :type="task.type" />
            <KindBadge :kind="task.kind" />
            <span
              v-if="task.slug"
              class="bg-secondary/70 border-secondary text-ink rounded-full border px-2 text-[10px] font-medium tabular-nums"
            >
              {{ task.slug }}
            </span>
            <span v-if="task.parent_slug" class="text-muted text-[11px]"
              >归属 {{ task.parent_slug }}</span
            >
            <span
              v-if="task.blocked_by?.length"
              class="bg-warning/15 text-warning rounded-full px-2 py-0.5 text-[10px] font-medium"
              >依赖 {{ task.blocked_by.length }}</span
            >
          </div>

          <div
            v-if="task.description"
            class="prose prose-sm text-ink mt-3 max-w-none leading-relaxed break-words"
            v-html="renderMarkdown(task.description)"
          />
          <div
            v-if="task.detail"
            class="prose prose-sm text-ink mt-3 max-w-none leading-relaxed break-words"
            v-html="renderMarkdown(task.detail)"
          />

          <section v-if="task.acceptance_criteria" class="mt-4">
            <h3 class="text-muted mb-1 font-serif text-xs tracking-widest">
              验收标准
            </h3>
            <div
              class="prose prose-sm text-muted max-w-none"
              v-html="renderMarkdown(task.acceptance_criteria)"
            />
          </section>

          <section v-if="task.constraints" class="mt-4">
            <h3 class="text-muted mb-1 font-serif text-xs tracking-widest">
              约束
            </h3>
            <div
              class="prose prose-sm text-muted max-w-none"
              v-html="renderMarkdown(task.constraints)"
            />
          </section>

          <section v-if="task.context_pointers" class="mt-4">
            <h3 class="text-muted mb-1 font-serif text-xs tracking-widest">
              上下文指针
            </h3>
            <pre
              class="text-muted font-mono text-[11px] leading-relaxed break-words whitespace-pre-wrap"
              >{{ task.context_pointers }}</pre>
          </section>
        </div>

        <!-- 操作 -->
        <footer
          class="border-border flex items-center gap-2 border-t px-4 py-2.5"
        >
          <button
            type="button"
            class="focus-visible:ring-ring text-destructive hover:bg-destructive/10 cursor-pointer rounded-lg px-2 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
            @click="emit('delete', task.slug)"
          >
            永久删除
          </button>
          <div class="ml-auto flex items-center gap-1">
            <Button size="sm" variant="ghost" @click="emit('close')"
              >关闭</Button
            >
            <Button size="sm" @click="emit('edit', task.slug)">编辑</Button>
          </div>
        </footer>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue';
import { X } from '@lucide/vue';
import { Button } from '@/components';
import { renderMarkdown } from '@/composables';
import type { DevTask, DevTaskStatus } from '@/features/todos/api';
import KindBadge from './KindBadge.vue';
import PriorityBadge from './PriorityBadge.vue';
import TypeBadge from './TypeBadge.vue';

const MAIN_STATUSES: DevTaskStatus[] = ['待评估', '待排期', '进行中', '已完成'];

const props = defineProps<{
  open: boolean;
  task: DevTask | null;
  /** 锚点任务 —— 卡片贴着时间轴上那一条定位 */
  anchorSlug?: string | null;
}>();

const emit = defineEmits<{
  close: [];
  'set-status': [slug: string, status: DevTaskStatus];
  edit: [slug: string];
  delete: [slug: string];
}>();

const cardRef = ref<HTMLElement | null>(null);
const pos = ref({ left: 16, top: 16 });

const dueLabel = computed(() => {
  if (!props.task?.due_date) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(props.task.due_date);
  due.setHours(0, 0, 0, 0);
  const days = Math.round((due.getTime() - today.getTime()) / 86400000);
  if (days < 0) return `逾期 ${-days} 天`;
  if (days === 0) return '今天到期';
  if (days === 1) return '明天到期';
  return `${days} 天后`;
});

const isOverdue = computed(() => {
  if (!props.task?.due_date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(props.task.due_date);
  due.setHours(0, 0, 0, 0);
  return due < today && props.task.status !== '已完成';
});

function anchorEl(): HTMLElement | null {
  const slug = props.task?.slug;
  if (!slug) return null;
  // 时间轴上的条优先；条不在视窗时退回行标签
  return (
    document.querySelector<HTMLElement>(`[data-task-bar="${slug}"]`) ??
    document.querySelector<HTMLElement>(`[data-task-slug="${slug}"]`)
  );
}

/** 贴着锚点条定位：右侧放不下就翻到左侧，整体不越出视窗。 */
function measure() {
  const anchor = anchorEl();
  const card = cardRef.value;
  if (!anchor || !card) return;
  const r = anchor.getBoundingClientRect();
  const cw = card.offsetWidth || 520;
  const ch = card.offsetHeight || 320;
  // clientWidth/Height 是扣掉滚动条后的可视区：用 innerWidth 会把卡片推到右边缘之外，
  // 撑出横向滚动条。
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;

  let left = r.right + 12;
  if (left + cw > vw - 16) left = r.left - cw - 12;
  left = Math.min(Math.max(16, left), Math.max(16, vw - cw - 16));

  let top = r.top - 8;
  top = Math.min(Math.max(16, top), Math.max(16, vh - ch - 16));

  pos.value = { left, top };
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) emit('close');
}

function onDocumentPointerDown(e: PointerEvent) {
  if (!props.open) return;
  const target = e.target as Node | null;
  if (!target) return;
  if (cardRef.value?.contains(target)) return;
  if (anchorEl()?.contains(target)) return;
  emit('close');
}

watch(
  () => [props.open, props.task?.slug] as const,
  async ([open]) => {
    if (!open) return;
    await nextTick();
    measure();
  },
  { immediate: true, flush: 'post' },
);

onMounted(() => {
  // scroll 不冒泡，用捕获阶段监听，锚点被滚出视野时卡片跟着走
  document.addEventListener('scroll', measure, true);
  window.addEventListener('resize', measure);
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('pointerdown', onDocumentPointerDown);
});

onBeforeUnmount(() => {
  document.removeEventListener('scroll', measure, true);
  window.removeEventListener('resize', measure);
  document.removeEventListener('keydown', onKeydown);
  document.removeEventListener('pointerdown', onDocumentPointerDown);
});
</script>

<style scoped>
/* markdown 没有 typography 兜底：代码块与表格自己管住宽度，别把正文撑出横向滚动。 */
.detail-body :deep(pre) {
  white-space: pre-wrap;
  word-break: break-word;
}

.detail-body :deep(code) {
  word-break: break-word;
}

.detail-body :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
}

.detail-body :deep(img) {
  max-width: 100%;
  height: auto;
}
</style>
