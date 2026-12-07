<template>
  <ui-modal :open="open" size="2xl" @close="emit('close')">
    <!-- 左栏：任务属性（分类 / 排期 / 归属） · 右栏：正文 -->
    <div class="flex max-h-[85vh] w-full flex-col">
      <!-- ── 头部 ── -->
      <header
        class="border-border flex shrink-0 items-center gap-3 border-b px-5 py-3.5"
      >
        <span
          class="bg-accent/10 text-ink flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
        >
          <Columns2 class="h-4 w-4" aria-hidden="true" />
        </span>
        <div class="min-w-0">
          <h2 class="text-ink text-sm font-semibold">
            {{ isEdit ? '编辑任务' : '新建任务' }}
          </h2>
          <p class="text-muted truncate text-[11px]">
            <template v-if="isEdit">{{ task?.slug }} · </template>
            {{ form.scope || '未分类' }}
          </p>
        </div>
        <div v-if="isEdit" class="ml-auto flex shrink-0 items-center gap-1.5">
          <span
            class="rounded-full px-2 py-0.5 text-[11px] font-medium"
            :class="statusChipActive(form.status)"
          >
            {{ form.status }}
          </span>
          <span
            class="rounded-full px-2 py-0.5 text-[11px] font-medium"
            :class="priorityChipActive(form.priority)"
          >
            {{ form.priority }}
          </span>
        </div>
      </header>

      <div class="flex min-h-0 flex-1 flex-col lg:flex-row">
        <!-- ── 左栏：属性 ── -->
        <aside
          class="border-border bg-surface/40 flex shrink-0 flex-col overflow-y-auto border-b lg:w-[17rem] lg:border-r lg:border-b-0"
        >
          <div class="flex-1 px-4 py-4">
            <section>
              <h3 class="text-muted mb-2 text-[11px] font-medium">类型</h3>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="t in TASK_TYPES"
                  :key="t"
                  type="button"
                  :aria-pressed="form.type === t"
                  class="focus-visible:ring-ring cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
                  :class="
                    form.type === t
                      ? typeChipActive(t)
                      : 'text-muted hover:bg-surface hover:text-ink'
                  "
                  @click="form.type = t"
                >
                  {{ t }}
                </button>
              </div>
            </section>

            <section class="mt-5">
              <h3 class="text-muted mb-2 text-[11px] font-medium">优先级</h3>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="p in PRIORITIES"
                  :key="p"
                  type="button"
                  :aria-pressed="form.priority === p"
                  class="focus-visible:ring-ring cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
                  :class="
                    form.priority === p
                      ? priorityChipActive(p)
                      : 'text-muted hover:bg-surface hover:text-ink'
                  "
                  @click="form.priority = p"
                >
                  {{ p }}
                </button>
              </div>
            </section>

            <section v-if="isEdit" class="mt-5">
              <h3 class="text-muted mb-2 text-[11px] font-medium">状态</h3>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="s in STATUSES"
                  :key="s"
                  type="button"
                  :aria-pressed="form.status === s"
                  class="focus-visible:ring-ring cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
                  :class="
                    form.status === s
                      ? statusChipActive(s)
                      : 'text-muted hover:bg-surface hover:text-ink'
                  "
                  @click="form.status = s"
                >
                  {{ s }}
                </button>
              </div>
            </section>

            <section class="mt-5">
              <label class="block">
                <h3 class="text-muted mb-1.5 text-[11px] font-medium">
                  范围 <span class="text-destructive">*</span>
                </h3>
                <input
                  v-model="form.scope"
                  class="bg-page text-ink focus:border-accent placeholder:text-muted/50 w-full rounded-md border px-2.5 py-1.5 text-[13px] transition-[transform,box-shadow] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] outline-none focus:relative focus:z-20 focus:scale-[1.03] focus:shadow-2xl motion-reduce:transition-none"
                  placeholder="前端-Vue"
                />
              </label>
            </section>

            <section class="mt-3">
              <label class="block">
                <h3 class="text-muted mb-1.5 text-[11px] font-medium">
                  截止日
                </h3>
                <input
                  v-model="form.due_date"
                  type="date"
                  class="bg-page text-ink focus:border-accent w-full cursor-pointer rounded-md border px-2.5 py-1.5 text-[13px] transition-[transform,box-shadow] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] outline-none focus:relative focus:z-20 focus:scale-[1.03] focus:shadow-2xl motion-reduce:transition-none"
                />
              </label>
            </section>

            <section v-if="isEdit" class="border-border mt-5 border-t pt-4">
              <h3 class="text-muted mb-2 text-[11px] font-medium">归属</h3>
              <dl class="space-y-1.5 text-[12px]">
                <div class="flex items-baseline justify-between gap-2">
                  <dt class="text-muted">标识</dt>
                  <dd class="text-ink font-mono tabular-nums">
                    {{ task?.slug }}
                  </dd>
                </div>
                <div class="flex items-baseline justify-between gap-2">
                  <dt class="text-muted">角色</dt>
                  <dd class="text-ink">
                    {{ task?.kind === 'subtask' ? '子任务' : '需求' }}
                  </dd>
                </div>
                <div class="flex items-baseline justify-between gap-2">
                  <dt class="text-muted">依赖</dt>
                  <dd class="text-ink">
                    {{ task?.blocked_by?.length ?? 0 }} 项
                  </dd>
                </div>
                <div class="flex items-baseline justify-between gap-2">
                  <dt class="text-muted">更新</dt>
                  <dd class="text-ink tabular-nums">{{ updatedAt }}</dd>
                </div>
              </dl>
            </section>
          </div>

          <div v-if="isEdit" class="border-border shrink-0 border-t px-4 py-3">
            <button
              type="button"
              class="text-destructive hover:bg-destructive/10 focus-visible:ring-destructive/30 cursor-pointer rounded-md px-2 py-1 text-[12px] font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
              @click="confirmOpen = true"
            >
              永久删除
            </button>
          </div>
        </aside>

        <!-- ── 右栏：正文 ── -->
        <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <label class="block">
            <span class="text-muted mb-2 block text-[11px] font-medium">
              标题 <span class="text-destructive">*</span>
            </span>
            <input
              v-model="form.title"
              class="text-ink placeholder:text-muted/40 focus:border-accent w-full border-0 border-b bg-transparent pb-2 text-xl font-semibold tracking-tight transition-[width,margin-left,transform] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] outline-none focus:relative focus:z-20 focus:-ml-[1rem] focus:w-[calc(100%_+_2rem)] focus:-translate-y-0.5 motion-reduce:transition-none"
              placeholder="一句话说清要做什么"
            />
          </label>

          <section v-for="s in LONG_FIELDS" :key="s.field" class="mt-6">
            <h3 class="text-muted font-serif text-xs tracking-widest">
              {{ s.label }}
            </h3>
            <p v-if="s.hint" class="text-muted/60 mt-1 text-[11px]">
              {{ s.hint }}
            </p>
            <textarea
              v-model="form[s.field]"
              :placeholder="s.placeholder"
              class="bg-page/50 text-ink placeholder:text-muted/50 focus:border-accent mt-2 w-full resize-none rounded-lg border px-3 py-2 transition-[height,width,margin-left,box-shadow] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] outline-none focus:relative focus:z-20 focus:-ml-[1rem] focus:w-[calc(100%_+_2rem)] focus:shadow-2xl motion-reduce:transition-none"
              :class="[
                s.field === 'context_pointers'
                  ? 'font-mono text-xs leading-relaxed'
                  : 'text-sm leading-relaxed',
                s.baseHeight,
                s.focusHeight,
              ]"
            ></textarea>
          </section>
        </div>
      </div>

      <!-- ── 底部 ── -->
      <footer
        class="bg-page border-border flex shrink-0 items-center justify-between gap-3 border-t px-5 py-3"
      >
        <p class="text-muted text-[11px]">{{ bodyLength }} 字正文</p>
        <div class="flex items-center gap-2">
          <Button variant="ghost" size="sm" @click="emit('close')">取消</Button>
          <Button size="sm" :disabled="!form.title.trim()" @click="handleSave">
            {{ isEdit ? '保存' : '创建' }}
          </Button>
        </div>
      </footer>
    </div>

    <!-- 永久删除确认 -->
    <ConfirmDialog
      :open="confirmOpen"
      title="永久删除任务？"
      message="此操作不可撤销，任务将从数据库中彻底移除。"
      confirm-text="永久删除"
      cancel-text="再想想"
      variant="destructive"
      @close="confirmOpen = false"
      @confirm="handleHardDelete"
    />
  </ui-modal>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { Columns2 } from '@lucide/vue';
import { Button, ConfirmDialog, Modal as UiModal } from '@/components';
import type {
  CreateDevTaskPayload,
  DevTask,
  DevTaskPriority,
  DevTaskStatus,
  DevTaskType,
  UpdateDevTaskPayload,
} from '@/features/todos/api';
import { PRIORITIES, V3_STATUSES } from '@/features/todos/composables';

const TASK_TYPES: DevTaskType[] = ['问题', '功能需求', '优化', '技术债'];
const STATUSES = V3_STATUSES;

// 类型 chip 激活态颜色（token + opacity，无硬编码 hex）
const TYPE_ACTIVE: Record<DevTaskType, string> = {
  问题: 'border-rose-300/60 bg-rose-50 text-rose-700 dark:border-rose-700/60 dark:bg-rose-950/30 dark:text-rose-400',
  功能需求: 'border-blue-300/60 bg-blue-50 text-blue-700 dark:border-blue-700/60 dark:bg-blue-950/30 dark:text-blue-400',
  优化: 'border-amber-300/60 bg-amber-50 text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-400',
  技术债: 'border-purple-300/60 bg-purple-50 text-purple-700 dark:border-purple-700/60 dark:bg-purple-950/30 dark:text-purple-400',
};

// 优先级 chip 激活态：P0 用 destructive 强调，其余走 token
const PRIORITY_ACTIVE: Record<DevTaskPriority, string> = {
  'P0 紧急': 'border-destructive/40 bg-destructive/10 text-destructive',
  'P1 高':
    'border-orange-300/60 bg-orange-50 text-orange-700 dark:border-orange-700/60 dark:bg-orange-950/30 dark:text-orange-400',
  'P2 中': 'border-accent/40 bg-accent/10 text-ink',
  'P3 低': 'bg-surface text-muted',
};

// 状态 chip 激活态
const STATUS_ACTIVE: Record<DevTaskStatus, string> = {
  待评估: 'border-accent/40 bg-accent/10 text-ink',
  待排期: 'border-accent/40 bg-accent/10 text-ink',
  进行中: 'border-accent/60 bg-accent/15 text-ink',
  已搁置: 'border-border bg-surface text-muted',
  已完成: 'border-success/40 bg-success/10 text-success',
};

function typeChipActive(t: DevTaskType): string {
  return TYPE_ACTIVE[t] ?? 'border-accent/40 bg-accent/10 text-ink';
}
function priorityChipActive(p: DevTaskPriority): string {
  return PRIORITY_ACTIVE[p] ?? 'border-accent/40 bg-accent/10 text-ink';
}
function statusChipActive(s: DevTaskStatus): string {
  return STATUS_ACTIVE[s] ?? 'border-accent/40 bg-accent/10 text-ink';
}

type LongFieldKey =
  | 'description'
  | 'detail'
  | 'acceptance_criteria'
  | 'constraints'
  | 'context_pointers';

interface LongField {
  field: LongFieldKey;
  label: string;
  hint?: string;
  placeholder: string;
  /** 常态高度 —— 聚焦时涨到 focusHeight，字段"胀"出原来的位置 */
  baseHeight: string;
  focusHeight: string;
}

const LONG_FIELDS: LongField[] = [
  {
    field: 'description',
    label: '描述',
    placeholder: '一两句话说清楚要做什么、为什么...',
    baseHeight: 'h-[6rem]',
    focusHeight: 'focus:h-[18rem]',
  },
  {
    field: 'detail',
    label: '详情',
    hint: '支持 Markdown',
    placeholder: '实现思路、参考链接、验收标准等，可较长...',
    baseHeight: 'h-[12rem]',
    focusHeight: 'focus:h-[28rem]',
  },
  {
    field: 'acceptance_criteria',
    label: '验收标准',
    hint: '满足这几条算完成 · agent 会逐条自检',
    placeholder: '- 所有接口有单测覆盖\n- 文档同步更新',
    baseHeight: 'h-[8rem]',
    focusHeight: 'focus:h-[20rem]',
  },
  {
    field: 'constraints',
    label: '约束',
    hint: 'agent 不可违反的硬性边界',
    placeholder: '- 不动 src/legacy/ 目录\n- 后端继续用 Gin，不换框架',
    baseHeight: 'h-[8rem]',
    focusHeight: 'focus:h-[20rem]',
  },
  {
    field: 'context_pointers',
    label: '上下文指针',
    hint: '相关代码 / 文档路径，减少 agent 找文件的往返',
    placeholder: 'internal/auth/, docs/adr/0003, src/middleware/session.ts',
    baseHeight: 'h-[8rem]',
    focusHeight: 'focus:h-[20rem]',
  },
];

interface FormState {
  slug?: string;
  title: string;
  description: string;
  detail: string;
  type: DevTaskType;
  priority: DevTaskPriority;
  scope: string;
  status: DevTaskStatus;
  due_date: string;
  acceptance_criteria: string;
  constraints: string;
  context_pointers: string;
}

const props = defineProps<{
  open: boolean;
  task: DevTask | null;
}>();

const emit = defineEmits<{
  close: [];
  saveCreate: [payload: CreateDevTaskPayload];
  saveUpdate: [slug: string, payload: UpdateDevTaskPayload];
  hardDelete: [slug: string];
}>();

function defaultForm(): FormState {
  return {
    slug: undefined,
    title: '',
    description: '',
    detail: '',
    type: '功能需求',
    priority: 'P2 中',
    scope: '',
    status: '待评估',
    due_date: '',
    acceptance_criteria: '',
    constraints: '',
    context_pointers: '',
  };
}

const form = reactive<FormState>(defaultForm());
const confirmOpen = ref(false);

const isEdit = computed(() => !!form.slug);

watch(
  () => props.task,
  (t) => {
    if (t) {
      Object.assign(form, {
        slug: t.slug,
        title: t.title ?? '',
        description: t.description ?? '',
        detail: t.detail ?? '',
        type: t.type,
        priority: t.priority,
        scope: t.scope ?? '',
        status: t.status,
        due_date: t.due_date ?? '',
        acceptance_criteria: t.acceptance_criteria ?? '',
        constraints: t.constraints ?? '',
        context_pointers: t.context_pointers ?? '',
      });
    } else {
      Object.assign(form, defaultForm());
    }
  },
  { immediate: true },
);

const bodyLength = computed(
  () =>
    form.description.length +
    form.detail.length +
    form.acceptance_criteria.length +
    form.constraints.length +
    form.context_pointers.length,
);

const updatedAt = computed(() => {
  const raw = props.task?.updated_at;
  if (!raw) return '—';
  return raw.slice(0, 10);
});

function handleSave() {
  if (!form.title.trim()) return;
  const base = {
    title: form.title.trim(),
    description: form.description.trim() || undefined,
    detail: form.detail.trim() || undefined,
    type: form.type,
    priority: form.priority,
    scope: form.scope.trim(),
    due_date: form.due_date || undefined,
    acceptance_criteria: form.acceptance_criteria.trim() || undefined,
    constraints: form.constraints.trim() || undefined,
    context_pointers: form.context_pointers.trim() || undefined,
  };
  if (form.slug) {
    emit('saveUpdate', form.slug, { ...base, status: form.status });
  } else {
    // 新建时 status 由后端默认（待评估），不写入 payload
    emit('saveCreate', base);
  }
}

function handleHardDelete() {
  if (!form.slug) return;
  confirmOpen.value = false;
  emit('hardDelete', form.slug);
}
</script>
