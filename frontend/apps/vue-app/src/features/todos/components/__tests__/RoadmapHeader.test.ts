import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import RoadmapHeader from '../RoadmapHeader.vue';
import type { RoadmapRange } from '@/features/todos/composables/roadmap';

function mountHeader(props: { range?: RoadmapRange; busy?: boolean } = {}) {
  return mount(RoadmapHeader, {
    props: { range: 'future', busy: false, ...props },
    global: {
      stubs: {
        RouterLink: {
          props: ['to'],
          template: '<a :href="to"><slot /></a>',
        },
      },
    },
  });
}

describe('RoadmapHeader', () => {
  it('提供返回主页入口', () => {
    const wrapper = mountHeader();
    const home = wrapper.find('a[aria-label="返回主页"]');
    expect(home.exists()).toBe(true);
    expect(home.attributes('href')).toBe('/');
    expect(home.text()).toContain('主页');
  });

  it('切换视窗抛出 change', async () => {
    const wrapper = mountHeader();
    const week = wrapper
      .findAll('button')
      .find((b) => b.text() === '本周');
    await week!.trigger('click');
    expect(wrapper.emitted('change')).toEqual([['week']]);
  });

  it('当前视窗标记为按下态', () => {
    const wrapper = mountHeader({ range: 'all' });
    const all = wrapper
      .findAll('button')
      .find((b) => b.text() === '全部');
    expect(all!.attributes('aria-pressed')).toBe('true');
  });

  it('刷新、新建、Token 分别抛出事件', async () => {
    const wrapper = mountHeader();
    await wrapper.find('button[aria-label="刷新任务列表"]').trigger('click');
    await wrapper.find('button[aria-label="签发 MCP 服务 Token"]').trigger('click');
    await wrapper.find('button[aria-label="新建任务"]').trigger('click');
    expect(wrapper.emitted('refresh')).toHaveLength(1);
    expect(wrapper.emitted('token')).toHaveLength(1);
    expect(wrapper.emitted('create')).toHaveLength(1);
  });

  it('取数中禁用刷新按钮', () => {
    const wrapper = mountHeader({ busy: true });
    const refresh = wrapper.find('button[aria-label="刷新任务列表"]');
    expect(refresh.attributes('disabled')).toBeDefined();
  });
});
