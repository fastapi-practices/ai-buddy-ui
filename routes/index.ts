import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    name: 'PluginAIBuddy',
    path: '/plugins/ai-buddy',
    redirect: '/plugins/ai-buddy/model-service',
    meta: {
      title: $t('ai-buddy.menu'),
      icon: 'tabler:robot',
    },
  },
  {
    name: 'AIBuddyModelService',
    path: '/plugins/ai-buddy/model-service',
    component: () => import('../views/model-service/index.vue'),
    meta: {
      title: $t('ai-buddy.model'),
      icon: 'carbon:model-alt',
    },
  },
  {
    name: 'AIBuddyDefaultModel',
    path: '/plugins/ai-buddy/default-model',
    component: () => import('../views/default-model/index.vue'),
    meta: {
      title: $t('ai-buddy.default_model'),
      icon: 'carbon:model-alt',
    },
  },
  {
    name: 'AIBuddyQuickPhraseManage',
    path: '/plugins/ai-buddy/quick-phrase',
    component: () => import('../views/quick-phrase/index.vue'),
    meta: {
      title: $t('ai-buddy.quick_phrase'),
      icon: 'mdi:lightning-bolt-outline',
    },
  },
  {
    name: 'AIBuddyMcpManage',
    path: '/plugins/ai-buddy/mcp',
    component: () => import('../views/mcp/index.vue'),
    meta: {
      title: $t('ai-buddy.mcp'),
      icon: 'simple-icons:modelcontextprotocol',
    },
  },
  {
    name: 'AIBuddyKnowledgeManage',
    path: '/plugins/ai-buddy/knowledge',
    component: () => import('../views/knowledge/index.vue'),
    meta: {
      title: $t('ai-buddy.knowledge'),
      icon: 'mdi:book-open-variant-outline',
    },
  },
  {
    name: 'AIBuddySkillManage',
    path: '/plugins/ai-buddy/skill',
    component: () => import('../views/skill/index.vue'),
    meta: {
      title: $t('ai-buddy.skill'),
      icon: 'mdi:puzzle-outline',
    },
  },
  {
    name: 'AIBuddyAssistantManage',
    path: '/plugins/ai-buddy/assistant',
    component: () => import('../views/assistant/index.vue'),
    meta: {
      title: $t('ai-buddy.assistant'),
      icon: 'mdi:account-tie-outline',
    },
  },
  {
    name: 'AIBuddyExpertManage',
    path: '/plugins/ai-buddy/expert',
    component: () => import('../views/expert/index.vue'),
    meta: {
      title: $t('ai-buddy.expert'),
      icon: 'mdi:account-star-outline',
    },
  },
  {
    name: 'AIBuddySubagentManage',
    path: '/plugins/ai-buddy/subagent',
    component: () => import('../views/subagent/index.vue'),
    meta: {
      title: $t('ai-buddy.subagent'),
      icon: 'mdi:sitemap-outline',
    },
  },
  {
    name: 'AIBuddyConfigManage',
    path: '/plugins/ai-buddy/config',
    component: () => import('../views/config/index.vue'),
    meta: {
      title: $t('ai-buddy.config'),
      icon: 'codicon:symbol-parameter',
    },
  },
  {
    name: 'AIBuddyPermissionProfileManage',
    path: '/plugins/ai-buddy/permission-profile',
    component: () => import('../views/permission-profile/index.vue'),
    meta: {
      title: $t('ai-buddy.permission_profile'),
      icon: 'mdi:shield-account-outline',
    },
  },
];

export default routes;
