/* eslint-disable vue/one-component-per-file */
import type { App, Component } from 'vue';

import { createApp, defineComponent, h, nextTick, ref } from 'vue';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ModelService from './index.vue';

const mocks = vi.hoisted(() => ({
  preview: vi.fn(),
  sync: vi.fn(),
  refresh: vi.fn(),
  success: vi.fn(),
  data: {} as object,
  dialog: {} as {
    onConfirm: () => Promise<void>;
    onOpenChange: (open: boolean) => void;
  },
}));

vi.mock('../../api', () => ({
  previewAIModelsArchitectureApi: mocks.preview,
  syncAIModelsArchitectureApi: mocks.sync,
}));
vi.mock('./data', () => ({ pickActiveProviderId: () => 12 }));
vi.mock('@vben/icons', () => ({ RotateCw: () => null }));
vi.mock('@vben/locales', () => ({ $t: (key: string) => key }));
vi.mock('@vben/common-ui', () => ({
  ColPage: defineComponent({
    setup:
      (_, { slots }) =>
      () =>
        h('main', [slots.left?.(), slots.default?.()]),
  }),
  useVbenModal(
    options: typeof mocks.dialog & { connectedComponent?: Component },
  ) {
    if (options.connectedComponent)
      return [
        options.connectedComponent,
        {
          setData(data: object) {
            mocks.data = data;
            return { open: () => mocks.dialog.onOpenChange(true) };
          },
        },
      ];
    const open = ref(false);
    mocks.dialog = {
      ...options,
      onOpenChange(value) {
        open.value = value;
        options.onOpenChange(value);
      },
    };
    const modal = defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          open.value ? h('section', slots.default?.()) : null,
    });
    return [
      modal,
      {
        getData: () => mocks.data,
        lock: vi.fn(),
        unlock: vi.fn(),
        close: () => {
          open.value = false;
        },
      },
    ];
  },
}));
vi.mock('antdv-next', () => {
  const container = defineComponent({
    setup:
      (_, { slots }) =>
      () =>
        h('div', slots.default?.()),
  });
  return {
    Button: container,
    Checkbox: container,
    Select: container,
    Tag: container,
    Spin: container,
    Tabs: container,
    Pagination: container,
    message: { success: mocks.success },
  };
});
vi.mock('./components/model-pane.vue', () => ({
  default: defineComponent({
    setup: (_, { expose }) => {
      expose({ refresh: mocks.refresh });
      return () => h('div');
    },
  }),
}));
vi.mock('./components/provider-pane.vue', () => ({
  default: defineComponent({
    emits: ['providersChange', 'syncArchitecture'],
    setup:
      (_, { emit }) =>
      () =>
        h('div', [
          h('button', {
            id: 'select',
            onClick: () =>
              emit('providersChange', [
                { id: 12, name: 'Example', user_id: 0, status: 1 },
              ]),
          }),
          h('button', {
            id: 'preview',
            onClick: () => emit('syncArchitecture'),
          }),
        ]),
  }),
}));

let app: App;
let container: HTMLDivElement;
beforeEach(() => {
  vi.clearAllMocks();
  container = document.createElement('div');
  app = createApp(ModelService);
  app.mount(container);
});
afterEach(() => app.unmount());

const plan = {
  preview_id: 'p1',
  unchanged: 2,
  items: [
    { id: 41, model_id: 'safe', status: 'update', changes: [], reasons: [] },
    {
      id: 42,
      model_id: 'manual',
      status: 'review',
      changes: [],
      reasons: ['manual'],
    },
    {
      id: 43,
      model_id: 'blocked',
      status: 'blocked',
      changes: [],
      reasons: ['knowledge'],
    },
  ],
};
async function click(selector: string) {
  container.querySelector<HTMLButtonElement>(selector)?.click();
  await nextTick();
  await nextTick();
}

describe('platform model capability synchronization', () => {
  it('does not implicitly preview every provider without a selection', async () => {
    await click('#preview');
    expect(mocks.preview).not.toHaveBeenCalled();
    expect(mocks.sync).not.toHaveBeenCalled();
  });
  it('previews the selected provider and applies only safe changes by default', async () => {
    mocks.preview.mockResolvedValue(plan);
    mocks.sync.mockResolvedValue({ updated_count: 1 });
    await click('#select');
    await click('#preview');
    expect(mocks.preview).toHaveBeenCalledExactlyOnceWith(12);
    expect(mocks.sync).not.toHaveBeenCalled();
    expect(container.textContent).toContain('safe');
    await mocks.dialog.onConfirm();
    expect(mocks.sync).toHaveBeenCalledExactlyOnceWith({
      preview_id: 'p1',
      model_ids: [41],
      confirmed_ids: [],
    });
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });
  it('blocks duplicate submissions and reloads an expired preview', async () => {
    mocks.preview.mockResolvedValue(plan);
    mocks.sync.mockRejectedValueOnce(new Error('expired'));
    await click('#select');
    await click('#preview');
    await Promise.all([mocks.dialog.onConfirm(), mocks.dialog.onConfirm()]);
    expect(mocks.sync).toHaveBeenCalledOnce();
    expect(mocks.preview).toHaveBeenCalledTimes(2);
    expect(mocks.refresh).not.toHaveBeenCalled();
    expect(mocks.success).not.toHaveBeenCalled();
  });
});
