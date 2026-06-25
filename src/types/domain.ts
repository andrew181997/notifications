export type Channel = 'email' | 'telegram';

export type CriterionType = 'contracts' | 'tags' | 'services' | 'accessPoints' | 'agents';

export type FaultLevel = 'Отказ' | 'Деградация' | 'Не определено';

export type FaultEvent =
  | 'Открытие'
  | 'Закрытие'
  | 'Изменение уровня'
  | 'Приостановка'
  | 'Продолжение'
  | 'Комментарий';

export type ExtraEmailNotification =
  | 'Планово-профилактические работы'
  | 'Действия по событиям'
  | 'Провалы нагрузочного тестирования';

export interface Counterparty {
  id: string;
  name: string;
  parentId?: string;
}

export interface Contract {
  id: string;
  name: string;
  counterpartyId: string;
  userIncluded: boolean;
}

export interface AgentEntity {
  id: string;
  name: string;
  counterpartyId: string;
}

export interface TagEntity {
  id: string;
  name: string;
}

export interface AccessPoint {
  id: string;
  name: string;
  description: string;
}

export interface ServiceEntity {
  id: string;
  name: string;
  counterpartyId: string;
  contractId: string;
  agentId: string;
  tagIds: string[];
  accessPointIds: string[];
}

export interface UserProfile {
  id: string;
  name: string;
  role: 'Администратор' | 'Пользователь';
  counterpartyId: string;
}

export interface SubscriptionCriteria {
  allCounterpartyServices: boolean;
  contracts: string[];
  tags: string[];
  services: string[];
  accessPoints: string[];
  agents: string[];
}

export interface NotificationTypes {
  faultLevels: FaultLevel[];
  faultEvents: FaultEvent[];
  emailExtras: ExtraEmailNotification[];
}

export interface Subscription {
  id: string;
  name: string;
  channel: Channel;
  enabled: boolean;
  criteria: SubscriptionCriteria;
  notificationTypes: NotificationTypes;
}

export interface PortalNotificationSettings {
  faultPassports: boolean;
  slaReports: boolean;
  eventActions: boolean;
  agentAvailability: boolean;
}

export type PortalNotificationKey = keyof PortalNotificationSettings;

export interface ManualSettings {
  portal: PortalNotificationSettings;
  emailSlaContracts: string[];
  emailAgentAvailability: string[];
  telegramAgentAvailability: string[];
}
