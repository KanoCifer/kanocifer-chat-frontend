import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import TaskDetailCard from '../TaskDetailCard.vue';
import type { DevTask } from '@/features/todos/api';

function makeTask(overrides: Partial<DevTask> = {}): DevTask {
  return {
    id: '1',
    slug: 'task-1',
    title: '重写看板',
    type: '功能需求',
    priority: 'P1 高',
    status: '待排期',
    scope: '前端-Vue',
    user_id: 1,
    sort_order: 0,
    is_deleted: false,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function mountCard(task: DevTask | null) {
  return mount(TaskDetailCard, {
    props: { open: true, task },
    global: { stubs: { teleport: true } },
  });
}

describe('TaskDetailCard', () => {
  it('渲染标题、范围与优先级', () => {
    const wrapper = mountCard(makeTask());
    expect(wrapper.text()).toContain('重写看板');
    expect(wrapper.text()).toContain('前端-Vue');
    expect(wrapper.text()).toContain('P1');
  });

  it('没有任务时不渲染卡片', () => {
    const wrapper = mountCard(null);
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
  });

  it('点状态按钮抛出 set-status', async () => {
    const wrapper = mountCard(makeTask());
    const target = wrapper
      .findAll('button')
      .find((b) => b.text() === '进行中');
    await target!.trigger('click');
    expect(wrapper.emitted('set-status')).toEqual([['task-1', '进行中']]);
  });

  it('点搁置抛出 set-status', async () => {
    const wrapper = mountCard(makeTask());
    const target = wrapper
      .findAll('button')
      .find((b) => b.text() === '搁置');
    await target!.trigger('click');
    expect(wrapper.emitted('set-status')).toEqual([['task-1', '已搁置']]);
  });

  it('关闭与编辑分别抛出 close / edit', async () => {
    const wrapper = mountCard(makeTask());
    await wrapper.find('button[aria-label="关闭"]').trigger('click');
    const edit = wrapper.findAll('button').find((b) => b.text() === '编辑');
    await edit!.trigger('click');
    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(wrapper.emitted('edit')).toEqual([['task-1']]);
  });

  it('永久删除抛出 delete', async () => {
    const wrapper = mountCard(makeTask());
    const target = wrapper
      .findAll('button')
      .find((b) => b.text() === '永久删除');
    await target!.trigger('click');
    expect(wrapper.emitted('delete')).toEqual([['task-1']]);
  });
});
