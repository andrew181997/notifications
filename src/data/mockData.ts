import {
  AccessPoint,
  AgentEntity,
  Contract,
  Counterparty,
  ExtraEmailNotification,
  FaultEvent,
  FaultLevel,
  ManualSettings,
  NotificationTypes,
  ServiceEntity,
  Subscription,
  SubscriptionCriteria,
  TagEntity,
  UserProfile,
} from '../types/domain';

export const faultLevels: FaultLevel[] = ['Отказ', 'Деградация', 'Не определено'];

export const faultEvents: FaultEvent[] = [
  'Открытие',
  'Закрытие',
  'Изменение уровня',
  'Приостановка',
  'Продолжение',
  'Комментарий',
];

export const emailExtras: ExtraEmailNotification[] = [
  'Планово-профилактические работы',
  'Действия по событиям',
  'Провалы нагрузочного тестирования',
];

export const emptyCriteria: SubscriptionCriteria = {
  allCounterpartyServices: false,
  contracts: [],
  tags: [],
  services: [],
  accessPoints: [],
  agents: [],
};

export const emptyNotificationTypes: NotificationTypes = {
  faultLevels: [],
  faultEvents: [],
  emailExtras: [],
};

export const currentUser: UserProfile = {
  id: 'user-1',
  name: 'Андрей Иванов',
  role: 'Администратор',
  counterpartyId: 'cp-main',
};

export const counterparties: Counterparty[] = [
  { id: 'cp-main', name: 'ООО Север' },
  { id: 'cp-child-1', name: 'Филиал Север-Запад', parentId: 'cp-main' },
  { id: 'cp-child-2', name: 'Филиал Центр', parentId: 'cp-main' },
  { id: 'cp-partner', name: 'АО Партнер' },
  { id: 'cp-external', name: 'Внешний контрагент' },
];

export const contracts: Contract[] = Array.from({ length: 10 }, (_, index) => {
  const counterpartyCycle = ['cp-main', 'cp-child-1', 'cp-child-2', 'cp-partner', 'cp-external'];
  return {
    id: `contract-${index + 1}`,
    name: `Контракт К-${String(index + 1).padStart(2, '0')}`,
    counterpartyId: counterpartyCycle[index % counterpartyCycle.length],
    userIncluded: index === 3 || index === 8,
  };
});

export const agents: AgentEntity[] = Array.from({ length: 10 }, (_, index) => {
  const counterpartyCycle = ['cp-main', 'cp-child-1', 'cp-child-2', 'cp-partner', 'cp-external'];
  return {
    id: `agent-${index + 1}`,
    name: `Агент ${['Москва', 'Санкт-Петербург', 'Казань', 'Екатеринбург', 'Новосибирск'][index % 5]}-${index + 1}`,
    counterpartyId: counterpartyCycle[index % counterpartyCycle.length],
  };
});

export const tags: TagEntity[] = [
  'VIP',
  'Критичный',
  'Банк',
  'Госуслуги',
  '24x7',
  'Пилот',
  'Интернет',
  'Интеграция',
  'Платежи',
  'Внутренний',
].map((name, index) => ({ id: `tag-${index + 1}`, name }));

export const accessPoints: AccessPoint[] = Array.from({ length: 10 }, (_, index) => ({
  id: `ap-${index + 1}`,
  name: `Точка доступа ${index + 1}`,
  description: ['DMZ', 'Внутренний контур', 'Публичный API', 'VPN', 'Региональный узел'][index % 5],
}));

export const services: ServiceEntity[] = Array.from({ length: 50 }, (_, index) => {
  const number = index + 1;
  const contract = contracts[index % contracts.length];
  const agent = agents[(index * 3) % agents.length];
  return {
    id: `service-${number}`,
    name: `Сервис мониторинга ${String(number).padStart(2, '0')}`,
    counterpartyId: contract.counterpartyId,
    contractId: contract.id,
    agentId: agent.id,
    tagIds: [`tag-${(index % tags.length) + 1}`, `tag-${((index + 3) % tags.length) + 1}`],
    accessPointIds: [`ap-${(index % accessPoints.length) + 1}`, `ap-${((index + 5) % accessPoints.length) + 1}`],
  };
});

export const initialSubscriptions: Subscription[] = [
  {
    id: 'sub-counterparty',
    name: 'Все сервисы организации',
    channel: 'email',
    enabled: true,
    criteria: { ...emptyCriteria, allCounterpartyServices: true },
    notificationTypes: {
      faultLevels: ['Отказ', 'Деградация'],
      faultEvents: ['Открытие', 'Закрытие'],
      emailExtras: [],
    },
  },
  {
    id: 'sub-contract',
    name: 'Критичные сервисы по договору К-01',
    channel: 'email',
    enabled: true,
    criteria: { ...emptyCriteria, contracts: ['contract-1'] },
    notificationTypes: {
      faultLevels: ['Отказ'],
      faultEvents: ['Открытие', 'Закрытие'],
      emailExtras: ['Планово-профилактические работы'],
    },
  },
  {
    id: 'sub-tag',
    name: 'VIP-сервисы',
    channel: 'email',
    enabled: true,
    criteria: { ...emptyCriteria, tags: ['tag-1'] },
    notificationTypes: {
      faultLevels: ['Деградация'],
      faultEvents: ['Открытие', 'Изменение уровня'],
      emailExtras: ['Действия по событиям'],
    },
  },
  {
    id: 'sub-service',
    name: 'Отдельный сервис',
    channel: 'telegram',
    enabled: true,
    criteria: { ...emptyCriteria, services: ['service-1'] },
    notificationTypes: {
      faultLevels: ['Отказ'],
      faultEvents: ['Открытие', 'Комментарий'],
      emailExtras: [],
    },
  },
  {
    id: 'sub-access-point',
    name: 'Публичные точки доступа',
    channel: 'telegram',
    enabled: true,
    criteria: { ...emptyCriteria, accessPoints: ['ap-3'] },
    notificationTypes: {
      faultLevels: ['Деградация', 'Не определено'],
      faultEvents: ['Открытие', 'Закрытие'],
      emailExtras: [],
    },
  },
  {
    id: 'sub-agent',
    name: 'Сервисы агента Москва',
    channel: 'email',
    enabled: false,
    criteria: { ...emptyCriteria, agents: ['agent-1'] },
    notificationTypes: {
      faultLevels: ['Отказ', 'Деградация'],
      faultEvents: ['Открытие', 'Продолжение'],
      emailExtras: ['Провалы нагрузочного тестирования'],
    },
  },
  {
    id: 'sub-overlap',
    name: 'Пересечение для проверки объединения',
    channel: 'email',
    enabled: true,
    criteria: { ...emptyCriteria, services: ['service-1'], tags: ['tag-4'] },
    notificationTypes: {
      faultLevels: ['Не определено'],
      faultEvents: ['Комментарий'],
      emailExtras: [],
    },
  },
];

export const initialManualSettings: ManualSettings = {
  portal: {
    faultPassports: true,
    slaReports: false,
    eventActions: false,
    agentAvailability: false,
  },
  emailSlaContracts: ['contract-1', 'contract-2'],
  emailAgentAvailability: ['agent-1', 'agent-2'],
  telegramAgentAvailability: ['agent-1'],
};
