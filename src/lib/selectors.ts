import {
  AccessPoint,
  AgentEntity,
  Channel,
  Contract,
  Counterparty,
  CriterionType,
  ServiceEntity,
  Subscription,
  SubscriptionCriteria,
  TagEntity,
  UserProfile,
} from '../types/domain';

export const criterionLabels: Record<CriterionType, string> = {
  contracts: 'Контракты',
  tags: 'Теги',
  services: 'Сервисы',
  accessPoints: 'Точки доступа',
  agents: 'Агенты',
};

export const channelLabels: Record<Channel, string> = {
  email: 'Email',
  telegram: 'Telegram',
};

export const getResponsibleCounterpartyIds = (user: UserProfile, counterparties: Counterparty[]) => {
  const childIds = counterparties
    .filter((counterparty) => counterparty.parentId === user.counterpartyId)
    .map((counterparty) => counterparty.id);

  return new Set([user.counterpartyId, ...childIds]);
};

export const getAccessibleContracts = (
  user: UserProfile,
  counterparties: Counterparty[],
  contracts: Contract[],
) => {
  const responsibleIds = getResponsibleCounterpartyIds(user, counterparties);
  return contracts.filter((contract) => responsibleIds.has(contract.counterpartyId) || contract.userIncluded);
};

export const getManualSlaContracts = (
  user: UserProfile,
  counterparties: Counterparty[],
  contracts: Contract[],
) => {
  const responsibleIds = getResponsibleCounterpartyIds(user, counterparties);
  return contracts.filter((contract) => responsibleIds.has(contract.counterpartyId));
};

export const getAccessibleAgents = (
  user: UserProfile,
  counterparties: Counterparty[],
  agents: AgentEntity[],
) => {
  const responsibleIds = getResponsibleCounterpartyIds(user, counterparties);
  return agents.filter((agent) => responsibleIds.has(agent.counterpartyId));
};

export const getAccessibleServices = (
  user: UserProfile,
  counterparties: Counterparty[],
  contracts: Contract[],
  services: ServiceEntity[],
) => {
  const responsibleIds = getResponsibleCounterpartyIds(user, counterparties);
  const accessibleContractIds = new Set(getAccessibleContracts(user, counterparties, contracts).map((contract) => contract.id));

  return services.filter(
    (service) => responsibleIds.has(service.counterpartyId) || accessibleContractIds.has(service.contractId),
  );
};

export const isFullManualServicesSelection = (
  criteria: SubscriptionCriteria,
  accessibleServices: ServiceEntity[],
  userCounterpartyId: string,
) => {
  if (criteria.allCounterpartyServices || criteria.services.length === 0 || accessibleServices.length === 0) {
    return false;
  }

  const counterpartyServices = accessibleServices.filter((service) => service.counterpartyId === userCounterpartyId);
  if (counterpartyServices.length === 0) {
    return false;
  }

  const counterpartyServiceIds = new Set(counterpartyServices.map((service) => service.id));
  return (
    criteria.services.length >= counterpartyServiceIds.size &&
    [...counterpartyServiceIds].every((serviceId) => criteria.services.includes(serviceId))
  );
};

export const getAccessibleTags = (services: ServiceEntity[], tags: TagEntity[]) => {
  const tagIds = new Set(services.flatMap((service) => service.tagIds));
  return tags.filter((tag) => tagIds.has(tag.id));
};

export const getAccessibleAccessPoints = (services: ServiceEntity[], accessPoints: AccessPoint[]) => {
  const accessPointIds = new Set(services.flatMap((service) => service.accessPointIds));
  return accessPoints.filter((accessPoint) => accessPointIds.has(accessPoint.id));
};

export const hasAnyCriteria = (criteria: SubscriptionCriteria) =>
  criteria.allCounterpartyServices ||
  criteria.contracts.length > 0 ||
  criteria.tags.length > 0 ||
  criteria.services.length > 0 ||
  criteria.accessPoints.length > 0 ||
  criteria.agents.length > 0;

export const serviceMatchesCriteria = (
  service: ServiceEntity,
  criteria: SubscriptionCriteria,
  userCounterpartyId: string,
) => {
  if (!hasAnyCriteria(criteria)) {
    return false;
  }

  return (
    (criteria.allCounterpartyServices && service.counterpartyId === userCounterpartyId) ||
    criteria.contracts.includes(service.contractId) ||
    criteria.services.includes(service.id) ||
    criteria.agents.includes(service.agentId) ||
    criteria.tags.some((tagId) => service.tagIds.includes(tagId)) ||
    criteria.accessPoints.some((accessPointId) => service.accessPointIds.includes(accessPointId))
  );
};

export const getServicesForSubscription = (
  subscription: Subscription,
  services: ServiceEntity[],
  userCounterpartyId: string,
) => services.filter((service) => serviceMatchesCriteria(service, subscription.criteria, userCounterpartyId));

export const getEffectiveNotifications = (
  serviceId: string,
  channel: Channel,
  subscriptions: Subscription[],
  services: ServiceEntity[],
  userCounterpartyId: string,
) => {
  const service = services.find((item) => item.id === serviceId);
  if (!service) {
    return { faultLevels: [], faultEvents: [], emailExtras: [] };
  }

  const matchingSubscriptions = subscriptions.filter(
    (subscription) =>
      subscription.enabled &&
      subscription.channel === channel &&
      serviceMatchesCriteria(service, subscription.criteria, userCounterpartyId),
  );

  return {
    faultLevels: [...new Set(matchingSubscriptions.flatMap((subscription) => subscription.notificationTypes.faultLevels))],
    faultEvents: [...new Set(matchingSubscriptions.flatMap((subscription) => subscription.notificationTypes.faultEvents))],
    emailExtras: [...new Set(matchingSubscriptions.flatMap((subscription) => subscription.notificationTypes.emailExtras))],
  };
};

export const toggleArrayValue = <T>(values: T[], value: T) =>
  values.includes(value) ? values.filter((item) => item !== value) : [...values, value];

export const addUnique = <T>(values: T[], value: T) => (values.includes(value) ? values : [...values, value]);
