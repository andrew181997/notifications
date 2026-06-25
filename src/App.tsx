import { ReactNode, useMemo, useState } from 'react';
import {
  accessPoints,
  agents,
  contracts,
  counterparties,
  currentUser,
  emailExtras,
  emptyCriteria,
  emptyNotificationTypes,
  faultEvents,
  faultLevels,
  initialManualSettings,
  initialSubscriptions,
  services,
  tags,
} from './data/mockData';
import {
  addUnique,
  channelLabels,
  criterionLabels,
  getAccessibleAccessPoints,
  getAccessibleAgents,
  getAccessibleContracts,
  getAccessibleServices,
  getAccessibleTags,
  getManualSlaContracts,
  getServicesForSubscription,
  hasAnyCriteria,
  isFullManualServicesSelection,
  toggleArrayValue,
} from './lib/selectors';
import { ProfileShell, ProfileTab, TabPlaceholder, TelegramWislaIdField } from './components/ProfileShell';
import {
  AccessPoint,
  AgentEntity,
  Channel,
  Contract,
  CriterionType,
  ManualSettings,
  PortalNotificationKey,
  PortalNotificationSettings,
  NotificationTypes,
  ServiceEntity,
  Subscription,
  SubscriptionCriteria,
  TagEntity,
} from './types/domain';

type ModalState =
  | { kind: 'edit-subscription'; subscriptionId: string }
  | { kind: 'subscriptions'; channel: Channel }
  | { kind: 'manual-sla' }
  | { kind: 'manual-agents'; channel: Channel }
  | { kind: 'entity-add'; channel: Channel; entityType: CriterionType; entityId: string }
  | null;

const createDraftSubscription = (channel: Channel): Subscription => ({
  id: `sub-${crypto.randomUUID()}`,
  name: '',
  channel,
  enabled: true,
  criteria: { allCounterpartyServices: false, contracts: [], tags: [], services: [], accessPoints: [], agents: [] },
  notificationTypes: { faultLevels: [], faultEvents: [], emailExtras: [] },
});

function App() {
  const [subscriptions, setSubscriptions] = useState(initialSubscriptions);
  const [manualSettings, setManualSettings] = useState<ManualSettings>(initialManualSettings);
  const [serviceList, setServiceList] = useState(services);
  const [modal, setModal] = useState<ModalState>(null);
  const [savedMessage, setSavedMessage] = useState('');
  const [activeTab, setActiveTab] = useState<ProfileTab>('notifications');

  const accessibleServices = useMemo(
    () => getAccessibleServices(currentUser, counterparties, contracts, serviceList),
    [serviceList],
  );
  const accessibleContracts = useMemo(
    () => getAccessibleContracts(currentUser, counterparties, contracts),
    [],
  );
  const manualSlaContracts = useMemo(
    () => getManualSlaContracts(currentUser, counterparties, contracts),
    [],
  );
  const accessibleAgents = useMemo(() => getAccessibleAgents(currentUser, counterparties, agents), []);
  const userCounterpartyName =
    counterparties.find((counterparty) => counterparty.id === currentUser.counterpartyId)?.name ?? 'Контрагент';
  const accessibleTags = useMemo(() => getAccessibleTags(accessibleServices, tags), [accessibleServices]);
  const accessibleAccessPoints = useMemo(
    () => getAccessibleAccessPoints(accessibleServices, accessPoints),
    [accessibleServices],
  );

  const accessibleCollections = {
    contracts: accessibleContracts,
    tags: accessibleTags,
    services: accessibleServices,
    accessPoints: accessibleAccessPoints,
    agents: accessibleAgents,
  };

  const addDemoService = () => {
    const number = serviceList.length + 1;
    const contract = accessibleContracts.find((item) => item.counterpartyId === currentUser.counterpartyId) ?? accessibleContracts[0];
    const agent = accessibleAgents.find((item) => item.counterpartyId === currentUser.counterpartyId) ?? accessibleAgents[0];

    if (!contract || !agent) {
      return;
    }

    const newService: ServiceEntity = {
      id: `service-${number}`,
      name: `Новый сервис ${String(number).padStart(2, '0')}`,
      counterpartyId: currentUser.counterpartyId,
      contractId: contract.id,
      agentId: agent.id,
      tagIds: [tags[0]?.id ?? 'tag-1'],
      accessPointIds: [accessPoints[0]?.id ?? 'ap-1'],
    };

    setServiceList((items) => [...items, newService]);
    setSavedMessage(`Добавлен сервис «${newService.name}». Проверьте подписки с включённым «Все сервисы контрагента».`);
  };

  const closeModal = () => setModal(null);

  const saveSubscription = (subscription: Subscription) => {
    setSubscriptions((items) => {
      const exists = items.some((item) => item.id === subscription.id);
      return exists ? items.map((item) => (item.id === subscription.id ? subscription : item)) : [...items, subscription];
    });
    setSavedMessage(`Сохранено: ${subscription.name}`);
  };

  const deleteSubscription = (subscriptionId: string) => {
    setSubscriptions((items) => items.filter((item) => item.id !== subscriptionId));
    setSavedMessage('Подписка удалена. Остальные пересекающиеся уведомления сохранены.');
  };

  const toggleSubscription = (subscriptionId: string, enabled: boolean) => {
    setSubscriptions((items) =>
      items.map((item) => (item.id === subscriptionId ? { ...item, enabled } : item)),
    );
    setSavedMessage(enabled ? 'Подписка включена' : 'Подписка выключена');
  };

  const openEntityAdd = (entityType: CriterionType, entityId: string) => {
    setModal({ kind: 'entity-add', channel: 'email', entityType, entityId });
  };

  return (
    <>
      <ProfileShell
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onSave={() => setSavedMessage('Настройки профиля сохранены')}
      >
        {activeTab === 'basic' && <TabPlaceholder title="Основные параметры" />}
        {activeTab === 'contracts' && <TabPlaceholder title="Контракты" />}
        {activeTab === 'help' && <TabPlaceholder title="Справка" />}
        {activeTab === 'additional' && (
          <>
            <TabPlaceholder title="Дополнительно" />
            <section className="panel dev-prototype-panel">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Прототип</p>
                  <h2>Добавление сущности в подписку</h2>
                </div>
              </div>
              <EntityPages
                collections={accessibleCollections}
                onAdd={openEntityAdd}
                inaccessibleService={serviceList.find((service) => service.counterpartyId === 'cp-external')}
                onAddDemoService={addDemoService}
              />
            </section>
          </>
        )}
        {activeTab === 'notifications' && (
          <ProfileNotificationsPanel
            subscriptions={subscriptions}
            accessibleServices={accessibleServices}
            onEdit={(subscriptionId) => setModal({ kind: 'edit-subscription', subscriptionId })}
            onDelete={deleteSubscription}
            onToggle={toggleSubscription}
            onEmailSubscriptions={() => setModal({ kind: 'subscriptions', channel: 'email' })}
            onTelegramSubscriptions={() => setModal({ kind: 'subscriptions', channel: 'telegram' })}
            onEmailSla={() => setModal({ kind: 'manual-sla' })}
            onEmailAgents={() => setModal({ kind: 'manual-agents', channel: 'email' })}
            onTelegramAgents={() => setModal({ kind: 'manual-agents', channel: 'telegram' })}
            portalSettings={manualSettings.portal}
            onPortalSettingChange={(key, enabled) =>
              setManualSettings((settings) => ({
                ...settings,
                portal: { ...settings.portal, [key]: enabled },
              }))
            }
          />
        )}
      </ProfileShell>

      {savedMessage && <div className="toast profile-toast">{savedMessage}</div>}

      {modal?.kind === 'edit-subscription' && (
        <SubscriptionEditorModal
          title="Редактирование подписки"
          initialDraft={structuredClone(
            subscriptions.find((subscription) => subscription.id === modal.subscriptionId) ?? createDraftSubscription('email'),
          )}
          accessibleServices={accessibleServices}
          collections={accessibleCollections}
          counterpartyName={userCounterpartyName}
          onClose={closeModal}
          onSave={(subscription) => {
            saveSubscription(subscription);
            closeModal();
          }}
        />
      )}

      {modal?.kind === 'subscriptions' && (
        <SubscriptionsModal
          channel={modal.channel}
          accessibleServices={accessibleServices}
          collections={accessibleCollections}
          counterpartyName={userCounterpartyName}
          onClose={closeModal}
          onSave={(subscription) => {
            saveSubscription(subscription);
            closeModal();
          }}
        />
      )}

      {modal?.kind === 'manual-sla' && (
        <ManualSettingsModal
          title="Email: уведомления об отчётах SLA"
          items={manualSlaContracts}
          selectedIds={manualSettings.emailSlaContracts}
          onClose={closeModal}
          onSave={(selectedIds) => {
            setManualSettings((settings) => ({ ...settings, emailSlaContracts: selectedIds }));
            setSavedMessage('Настройки отчетов SLA сохранены');
          }}
        />
      )}

      {modal?.kind === 'manual-agents' && (
        <ManualSettingsModal
          title={`${channelLabels[modal.channel]}: уведомления о доступности агентов`}
          items={accessibleAgents}
          selectedIds={
            modal.channel === 'email'
              ? manualSettings.emailAgentAvailability
              : manualSettings.telegramAgentAvailability
          }
          onClose={closeModal}
          onSave={(selectedIds) => {
            setManualSettings((settings) =>
              modal.channel === 'email'
                ? { ...settings, emailAgentAvailability: selectedIds }
                : { ...settings, telegramAgentAvailability: selectedIds },
            );
            setSavedMessage('Настройки доступности агентов сохранены');
          }}
        />
      )}

      {modal?.kind === 'entity-add' && (
        <EntityAddModal
          state={modal}
          subscriptions={subscriptions}
          entityName={getEntityName(modal.entityType, modal.entityId, accessibleCollections)}
          onChannelChange={(channel) => setModal({ ...modal, channel })}
          onClose={closeModal}
          onSave={(subscription) => {
            saveSubscription(subscription);
            closeModal();
          }}
        />
      )}
    </>
  );
}

const portalNotificationOptions: { key: PortalNotificationKey; label: string }[] = [
  { key: 'faultPassports', label: 'Паспорта неисправности' },
  { key: 'slaReports', label: 'Публикации отчётов SLA' },
  { key: 'eventActions', label: 'Действия по событиям' },
  { key: 'agentAvailability', label: 'Доступность агентов' },
];

function ProfileNotificationsPanel({
  subscriptions,
  accessibleServices,
  onEdit,
  onDelete,
  onToggle,
  onEmailSubscriptions,
  onTelegramSubscriptions,
  onEmailSla,
  onEmailAgents,
  onTelegramAgents,
  portalSettings,
  onPortalSettingChange,
}: {
  subscriptions: Subscription[];
  accessibleServices: ServiceEntity[];
  onEdit: (subscriptionId: string) => void;
  onDelete: (subscriptionId: string) => void;
  onToggle: (subscriptionId: string, enabled: boolean) => void;
  onEmailSubscriptions: () => void;
  onTelegramSubscriptions: () => void;
  onEmailSla: () => void;
  onEmailAgents: () => void;
  onTelegramAgents: () => void;
  portalSettings: PortalNotificationSettings;
  onPortalSettingChange: (key: PortalNotificationKey, enabled: boolean) => void;
}) {
  const channelColumns = [
    {
      id: 'email',
      title: 'Уведомления по электронной почте',
      actions: [
        { label: 'Сервисные уведомления', onClick: onEmailSubscriptions },
        { label: 'Отчёты SLA', onClick: onEmailSla },
        { label: 'Доступность агентов', onClick: onEmailAgents },
      ],
    },
    {
      id: 'telegram',
      title: 'Уведомления по Telegram',
      actions: [
        { label: 'Сервисные уведомления', onClick: onTelegramSubscriptions },
        { label: 'Доступность агентов', onClick: onTelegramAgents },
      ],
    },
  ] as const;

  return (
    <section className="profile-notifications">
      <div className="notification-channels" role="group" aria-label="Настройки уведомлений по каналам">
        <article className="notification-channel channel-card">
          <h3>Всплывающие уведомления на портале</h3>
          <div className="notification-channel-checkboxes">
            {portalNotificationOptions.map((option) => (
              <label key={option.key} className="checkbox portal-checkbox">
                <input
                  type="checkbox"
                  checked={portalSettings[option.key]}
                  onChange={(event) => onPortalSettingChange(option.key, event.target.checked)}
                />
                {option.label}
              </label>
            ))}
          </div>
        </article>
        {channelColumns.map((column) => (
          <article
            key={column.id}
            className={`notification-channel channel-card ${column.id === 'telegram' ? 'telegram-channel' : ''}`}
          >
            <h3>{column.title}</h3>
            <div className="notification-channel-actions">
              {column.actions.map((action) => (
                <button key={action.label} type="button" onClick={action.onClick}>
                  {action.label}
                </button>
              ))}
            </div>
            {column.id === 'telegram' && <TelegramWislaIdField />}
          </article>
        ))}
      </div>
      <div className="inline-subscriptions">
        <h3 className="subscriptions-heading">Активные подписки</h3>
        <div className="subscription-list">
          {subscriptions.map((subscription) => (
            <article key={subscription.id} className="subscription-card">
              <div className="subscription-card-header">
                <div>
                  <h3>{subscription.name}</h3>
                  <span className={subscription.enabled ? 'status enabled' : 'status'}>
                    {channelLabels[subscription.channel]} · {subscription.enabled ? 'Активна' : 'Выключена'}
                  </span>
                </div>
                <label className="switch compact-switch" title="Включить или выключить подписку">
                  <input
                    type="checkbox"
                    checked={subscription.enabled}
                    onChange={(event) => onToggle(subscription.id, event.target.checked)}
                  />
                  <span />
                </label>
              </div>
              <p>
                {getServicesForSubscription(subscription, accessibleServices, currentUser.counterpartyId).length} сервисов сейчас попадает под
                подписку.
              </p>
              <div className="actions">
                <button onClick={() => onEdit(subscription.id)}>Редактировать</button>
                <button className="ghost danger" onClick={() => onDelete(subscription.id)}>
                  Удалить
                </button>
              </div>
            </article>
          ))}
          {subscriptions.length === 0 && (
            <p className="warning">
              Подписок пока нет. Нажмите «Сервисные уведомления» в нужном канале, чтобы создать первую.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function SubscriptionEditorModal({
  title,
  initialDraft,
  accessibleServices,
  collections,
  counterpartyName,
  onClose,
  onSave,
}: {
  title: string;
  initialDraft: Subscription;
  accessibleServices: ServiceEntity[];
  collections: EntityCollections;
  counterpartyName: string;
  onClose: () => void;
  onSave: (subscription: Subscription) => void;
}) {
  const [draft, setDraft] = useState(initialDraft);

  return (
    <Modal title={title} onClose={onClose}>
        <SubscriptionEditor
          draft={draft}
          collections={collections}
          accessibleServices={accessibleServices}
          counterpartyName={counterpartyName}
          onChange={setDraft}
          onCancel={onClose}
          onSave={() => onSave(draft)}
        />
    </Modal>
  );
}

function SubscriptionsModal({
  channel,
  accessibleServices,
  collections,
  counterpartyName,
  onClose,
  onSave,
}: {
  channel: Channel;
  accessibleServices: ServiceEntity[];
  collections: EntityCollections;
  counterpartyName: string;
  onClose: () => void;
  onSave: (subscription: Subscription) => void;
}) {
  const [draft, setDraft] = useState(() => createDraftSubscription(channel));

  return (
    <Modal title={`${channelLabels[channel]}: подписка на сервисные уведомления`} onClose={onClose}>
        <SubscriptionEditor
          draft={draft}
          collections={collections}
          accessibleServices={accessibleServices}
          counterpartyName={counterpartyName}
          onChange={setDraft}
          onCancel={onClose}
          onSave={() => onSave(draft)}
        />
    </Modal>
  );
}

function SubscriptionEditor({
  draft,
  collections,
  accessibleServices,
  counterpartyName,
  onChange,
  onCancel,
  onSave,
}: {
  draft: Subscription;
  collections: EntityCollections;
  accessibleServices: ServiceEntity[];
  counterpartyName: string;
  onChange: (subscription: Subscription) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const [step, setStep] = useState(0);
  const [reviewMode, setReviewMode] = useState<'services' | 'criteria'>('criteria');
  const [serviceFilters, setServiceFilters] = useState({
    search: '',
    contractId: '',
    agentId: '',
    tagId: '',
    accessPointId: '',
  });
  const matchingServices = getServicesForSubscription(draft, accessibleServices, currentUser.counterpartyId);
  const selectedCriteriaRows = getSelectedCriteriaRows(draft.criteria, collections, counterpartyName);
  const canSave = draft.name.trim().length > 0 && hasAnyCriteria(draft.criteria);
  const canGoNext = step === 0 ? hasAnyCriteria(draft.criteria) : true;
  const steps = ['Критерии подписки', 'Типы уведомлений', 'Сохранение'];

  const setCriteria = (criteria: SubscriptionCriteria) => onChange({ ...draft, criteria });
  const setNotificationTypes = (notificationTypes: NotificationTypes) => onChange({ ...draft, notificationTypes });

  return (
    <div className="editor">
      <ol className="steps">
        {steps.map((label, index) => (
          <li key={label} className={step === index ? 'active' : ''}>
            <button onClick={() => setStep(index)}>{label}</button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="editor-section">
          <h3>Критерии подписки</h3>
          <CriteriaPicker
            criteria={draft.criteria}
            collections={collections}
            counterpartyName={counterpartyName}
            serviceFilters={serviceFilters}
            onFilterChange={setServiceFilters}
            onChange={setCriteria}
          />
        </section>
      )}

      {step === 1 && (
        <section className="editor-section">
          <h3>Типы уведомлений</h3>
          <NotificationTypePicker
            channel={draft.channel}
            value={draft.notificationTypes}
            onChange={setNotificationTypes}
          />
        </section>
      )}

      {step === 2 && (
        <section className="editor-section">
          <h3>Сохранение</h3>
          <p>
            Проверьте выбранные сущности подписки или расчетный список сервисов, которые сейчас подходят под критерии.
            Новые подходящие сервисы будут включаться автоматически.
          </p>

          <div className="subscription-final-fields">
            <label>
              <span>Название подписки</span>
              <input
                value={draft.name}
                placeholder="Например: Сервисы с тегом VIP"
                onChange={(event) => onChange({ ...draft, name: event.target.value })}
              />
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(event) => onChange({ ...draft, enabled: event.target.checked })}
              />
              Подписка активна
            </label>
          </div>

          <div className="review-switch">
            <button
              className={reviewMode === 'criteria' ? 'selected' : ''}
              onClick={() => setReviewMode('criteria')}
            >
              Критерии подписки ({selectedCriteriaRows.length})
            </button>
            <button
              className={reviewMode === 'services' ? 'selected' : ''}
              onClick={() => setReviewMode('services')}
            >
              Расчетные сервисы ({matchingServices.length})
            </button>
          </div>

          <div className="subscription-entity-list">
            {reviewMode === 'criteria' &&
              selectedCriteriaRows.map((row) => (
                <div key={`${row.type}-${row.id}`} className="entity-row">
                  <div>
                    <strong>{row.name}</strong>
                    <span>{row.type === 'scope' ? 'Все сервисы контрагента' : criterionLabels[row.type]}</span>
                  </div>
                  <span>{row.meta}</span>
                </div>
              ))}
            {reviewMode === 'services' &&
              matchingServices.map((service) => (
                <div key={service.id} className="entity-row">
                  <strong>{service.name}</strong>
                  <span>{getMeta('services', service, collections)}</span>
                </div>
              ))}
            {reviewMode === 'criteria' && selectedCriteriaRows.length === 0 && (
              <p className="warning">Критерии подписки не выбраны.</p>
            )}
            {reviewMode === 'services' && matchingServices.length === 0 && (
              <p className="warning">По выбранным критериям пока нет сервисов.</p>
            )}
          </div>
        </section>
      )}

      <div className="modal-actions">
        <button onClick={onCancel}>Отмена</button>
        {step > 0 && <button onClick={() => setStep((value) => value - 1)}>Назад</button>}
        {step < steps.length - 1 ? (
          <button className="primary" disabled={!canGoNext} onClick={() => setStep((value) => value + 1)}>
            Далее
          </button>
        ) : (
          <button className="primary" disabled={!canSave} onClick={onSave}>
            Сохранить
          </button>
        )}
      </div>
    </div>
  );
}

function CriteriaPicker({
  criteria,
  collections,
  counterpartyName,
  serviceFilters,
  onFilterChange,
  onChange,
}: {
  criteria: SubscriptionCriteria;
  collections: EntityCollections;
  counterpartyName: string;
  serviceFilters: ServiceFilters;
  onFilterChange: (filters: ServiceFilters) => void;
  onChange: (criteria: SubscriptionCriteria) => void;
}) {
  const [selectedCriterion, setSelectedCriterion] = useState<CriterionType>('services');
  const searchText = serviceFilters.search.toLowerCase();
  const filteredItems = collections[selectedCriterion].filter((item) => item.name.toLowerCase().includes(searchText));
  const showsManualAllServicesWarning = isFullManualServicesSelection(
    criteria,
    collections.services,
    currentUser.counterpartyId,
  );

  const criteriaLocked = criteria.allCounterpartyServices;

  const toggleCriterion = (type: CriterionType, id: string) => {
    if (criteriaLocked) {
      return;
    }

    onChange({ ...criteria, [type]: toggleArrayValue(criteria[type], id) });
  };

  const enableAllCounterpartyServices = () => {
    onChange({
      allCounterpartyServices: true,
      contracts: [],
      tags: [],
      services: [],
      accessPoints: [],
      agents: [],
    });
  };

  const toggleAllCounterpartyServices = (enabled: boolean) => {
    if (enabled) {
      enableAllCounterpartyServices();
      return;
    }

    onChange({ ...criteria, allCounterpartyServices: false });
  };

  const selectAllVisible = () => {
    if (criteriaLocked) {
      return;
    }

    if (selectedCriterion === 'services') {
      enableAllCounterpartyServices();
      return;
    }

    const visibleIds = filteredItems.map((item) => item.id);
    onChange({ ...criteria, [selectedCriterion]: [...new Set([...criteria[selectedCriterion], ...visibleIds])] });
  };

  return (
    <div className="criteria-picker">
      <label className="checkbox counterparty-scope">
        <input
          type="checkbox"
          checked={criteria.allCounterpartyServices}
          onChange={(event) => toggleAllCounterpartyServices(event.target.checked)}
        />
        <span>
          <strong>Контрагент</strong>
          <small>{counterpartyName}</small>
        </span>
      </label>

      <div className={`criteria-entities ${criteriaLocked ? 'disabled-block' : ''}`} aria-disabled={criteriaLocked}>
        {criteriaLocked && (
          <div className="criteria-notice subtle">
            <p>
              Выбор сущностей недоступен: подписка охватывает все сервисы {counterpartyName}, включая создаваемые
              позже.
            </p>
          </div>
        )}

        <div className="criteria-search">
          <input
            placeholder={`Поиск: ${criterionLabels[selectedCriterion].toLowerCase()}`}
            value={serviceFilters.search}
            disabled={criteriaLocked}
            onChange={(event) => onFilterChange({ ...serviceFilters, search: event.target.value })}
          />
          <select
            aria-label="Тип критерия"
            value={selectedCriterion}
            disabled={criteriaLocked}
            onChange={(event) => {
              setSelectedCriterion(event.target.value as CriterionType);
              onFilterChange({ ...serviceFilters, search: '' });
            }}
          >
            {(Object.keys(criterionLabels) as CriterionType[]).map((type) => (
              <option key={type} value={type}>
                {criterionLabels[type]}
              </option>
            ))}
          </select>
        </div>

        {selectedCriterion === 'services' && !criteriaLocked && (
          <div className="criteria-notice">
            <p>
              Выбор отдельных сервисов фиксирует только текущий список. Чтобы новые сервисы контрагента попадали в
              подписку автоматически, включите «Все сервисы контрагента» выше.
            </p>
          </div>
        )}

        {showsManualAllServicesWarning && (
          <div className="criteria-notice warning">
            <p>Выбраны все сервисы контрагента поштучно — новые сервисы не попадут в подписку.</p>
            <div className="criteria-notice-actions">
              <button type="button" onClick={enableAllCounterpartyServices}>
                Включить «Все сервисы контрагента»
              </button>
            </div>
          </div>
        )}

        <div className="criteria-column">
          <div className="criteria-column-header">
            <h4>{criterionLabels[selectedCriterion]}</h4>
            <div className="criteria-column-tools">
              <button type="button" disabled={criteriaLocked} onClick={selectAllVisible}>
                {selectedCriterion === 'services' ? 'Контрагент' : 'Выбрать все'}
              </button>
              <span className="badge">Выбрано: {criteria[selectedCriterion].length}</span>
            </div>
          </div>
          <div className="check-list">
            {filteredItems.slice(0, 24).map((item) => (
              <label key={item.id} className="checkbox">
                <input
                  type="checkbox"
                  checked={criteria[selectedCriterion].includes(item.id)}
                  disabled={criteriaLocked}
                  onChange={() => toggleCriterion(selectedCriterion, item.id)}
                />
                <span>{getDisplayName(item)}</span>
                <small>{getMeta(selectedCriterion, item, collections)}</small>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function NotificationTypePicker({
  channel,
  value,
  onChange,
}: {
  channel: Channel;
  value: NotificationTypes;
  onChange: (value: NotificationTypes) => void;
}) {
  const levelsSelected = value.faultLevels.length > 0;

  return (
    <div className="notification-picker">
      <div className="fault-settings">
        <div className="fault-settings-header">
          <div>
            <h4>Паспорта неисправностей</h4>
            <p>Настройте уровни паспорта, затем события, которые будут отслеживаться для этих уровней.</p>
          </div>
          <span className="badge">{value.faultLevels.length} уровня выбрано</span>
        </div>

        <div className="fault-setting-group">
          <div className="setting-copy">
            <strong>Уровни</strong>
            <span>Основной критерий сервисного уведомления.</span>
          </div>
          <div className="chips selectable">
            {faultLevels.map((level) => (
              <button
                key={level}
                className={value.faultLevels.includes(level) ? 'selected' : ''}
                onClick={() =>
                  onChange({
                    ...value,
                    faultLevels: toggleArrayValue(value.faultLevels, level),
                    faultEvents:
                      value.faultLevels.length === 1 && value.faultLevels.includes(level) ? [] : value.faultEvents,
                  })
                }
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className={`fault-setting-group nested-setting ${!levelsSelected ? 'disabled-block' : ''}`}>
          <div className="setting-copy">
            <strong>События жизненного цикла</strong>
            <span>
              Зависимая настройка: применяется ко всем выбранным уровням
              {value.faultLevels.length ? ` (${value.faultLevels.join(', ')})` : ''}.
            </span>
          </div>
          <div className="chips selectable">
            {faultEvents.map((eventName) => (
              <button
                key={eventName}
                disabled={!levelsSelected}
                className={value.faultEvents.includes(eventName) ? 'selected' : ''}
                onClick={() => onChange({ ...value, faultEvents: toggleArrayValue(value.faultEvents, eventName) })}
              >
                {eventName}
              </button>
            ))}
          </div>
        </div>
      </div>
      {channel === 'email' && (
        <div>
          <h4>Дополнительные email-уведомления</h4>
          <div className="chips selectable">
            {emailExtras.map((extra) => (
              <button
                key={extra}
                className={value.emailExtras.includes(extra) ? 'selected' : ''}
                onClick={() => onChange({ ...value, emailExtras: toggleArrayValue(value.emailExtras, extra) })}
              >
                {extra}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ManualSettingsModal<T extends { id: string; name: string }>({
  title,
  items,
  selectedIds,
  onClose,
  onSave,
}: {
  title: string;
  items: T[];
  selectedIds: string[];
  onClose: () => void;
  onSave: (selectedIds: string[]) => void;
}) {
  const [draftIds, setDraftIds] = useState(selectedIds);
  const [search, setSearch] = useState('');
  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return items;
    }
    return items.filter((item) => item.name.toLowerCase().includes(query));
  }, [items, search]);

  const selectAllVisible = () => {
    setDraftIds((prev) => [...new Set([...prev, ...filteredItems.map((item) => item.id)])]);
  };

  return (
    <Modal title={title} onClose={onClose}>
      <section className="editor-section manual-settings">
        <div className="manual-settings-toolbar">
          <input
            type="search"
            placeholder="Поиск"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="button" onClick={selectAllVisible}>
            Выбрать все
          </button>
          <span className="badge">Выбрано: {draftIds.length}</span>
        </div>
        <div className="check-list manual-check-list">
          {filteredItems.map((item) => (
            <label key={item.id} className="checkbox">
              <input
                type="checkbox"
                checked={draftIds.includes(item.id)}
                onChange={() => setDraftIds(toggleArrayValue(draftIds, item.id))}
              />
              {item.name}
            </label>
          ))}
          {filteredItems.length === 0 && <p className="warning">Ничего не найдено. Измените запрос поиска.</p>}
        </div>
      </section>
      <div className="modal-actions">
        <button type="button" onClick={onClose}>
          Отмена
        </button>
        <button
          type="button"
          className="primary"
          onClick={() => {
            onSave(draftIds);
            onClose();
          }}
        >
          Сохранить
        </button>
      </div>
    </Modal>
  );
}

function EntityPages({
  collections,
  inaccessibleService,
  onAdd,
  onAddDemoService,
}: {
  collections: EntityCollections;
  inaccessibleService?: ServiceEntity;
  onAdd: (type: CriterionType, id: string) => void;
  onAddDemoService: () => void;
}) {
  const cards = [
    { type: 'contracts', item: collections.contracts[0] },
    { type: 'tags', item: collections.tags[0] },
    { type: 'services', item: collections.services[0] },
    { type: 'accessPoints', item: collections.accessPoints[0] },
    { type: 'agents', item: collections.agents[0] },
  ].filter((card): card is { type: CriterionType; item: EntityItem } => Boolean(card.item));

  return (
    <>
      <div className="entity-grid">
        {cards.map(({ type, item }) => (
          <article key={`${type}-${item.id}`} className="entity-card">
            <span className="badge">{criterionLabels[type]}</span>
            <h3>{getDisplayName(item)}</h3>
            <p>{getMeta(type, item, collections)}</p>
            <button onClick={() => onAdd(type, item.id)}>Добавить в подписку</button>
          </article>
        ))}
      </div>
      {inaccessibleService && (
        <div className="blocked-note">
          <strong>{inaccessibleService.name}</strong> относится к недоступному стороннему контрагенту, поэтому действие
          добавления в подписку заблокировано.
        </div>
      )}
      <div className="dev-demo-actions">
        <button type="button" onClick={onAddDemoService}>
          Добавить тестовый сервис контрагента
        </button>
        <p className="hint">
          Сервис появится в расчётных подписках с включённым «Все сервисы контрагента», но не в подписках с поштучным выбором.
        </p>
      </div>
    </>
  );
}

function EntityAddModal({
  state,
  subscriptions,
  entityName,
  onChannelChange,
  onClose,
  onSave,
}: {
  state: Extract<ModalState, { kind: 'entity-add' }>;
  subscriptions: Subscription[];
  entityName: string;
  onChannelChange: (channel: Channel) => void;
  onClose: () => void;
  onSave: (subscription: Subscription) => void;
}) {
  const channelSubscriptions = subscriptions.filter((subscription) => subscription.channel === state.channel);
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [selectedSubscriptionId, setSelectedSubscriptionId] = useState(channelSubscriptions[0]?.id ?? '');
  const [newSubscription, setNewSubscription] = useState<Subscription>(() => ({
    ...createDraftSubscription(state.channel),
    criteria: { ...emptyCriteria, [state.entityType]: [state.entityId] },
    notificationTypes: { ...emptyNotificationTypes, faultLevels: ['Отказ'], faultEvents: ['Открытие'] },
  }));
  const [feedback, setFeedback] = useState('');

  const changeChannel = (channel: Channel) => {
    onChannelChange(channel);
    const firstSubscription = subscriptions.find((subscription) => subscription.channel === channel);
    setSelectedSubscriptionId(firstSubscription?.id ?? '');
    setNewSubscription({
      ...createDraftSubscription(channel),
      criteria: { ...emptyCriteria, [state.entityType]: [state.entityId] },
      notificationTypes: { ...emptyNotificationTypes, faultLevels: ['Отказ'], faultEvents: ['Открытие'] },
    });
  };

  const saveExisting = () => {
    const subscription = subscriptions.find((item) => item.id === selectedSubscriptionId);
    if (!subscription) {
      return;
    }
    if (subscription.criteria[state.entityType].includes(state.entityId)) {
      setFeedback('Этот критерий уже присутствует в выбранной подписке.');
      return;
    }
    onSave({
      ...subscription,
      criteria: {
        ...subscription.criteria,
        [state.entityType]: addUnique(subscription.criteria[state.entityType], state.entityId),
      },
    });
  };

  return (
    <Modal title={`Добавить "${entityName}" в подписку`} onClose={onClose}>
      <div className="editor-section">
        <h3>Канал уведомлений</h3>
        <div className="chips selectable">
          {(['email', 'telegram'] as Channel[]).map((channel) => (
            <button
              key={channel}
              className={state.channel === channel ? 'selected' : ''}
              onClick={() => changeChannel(channel)}
            >
              {channelLabels[channel]}
            </button>
          ))}
        </div>
      </div>
      <div className="editor-section">
        <h3>Подписка</h3>
        <div className="segmented">
          <button className={mode === 'existing' ? 'selected' : ''} onClick={() => setMode('existing')}>
            Существующая
          </button>
          <button className={mode === 'new' ? 'selected' : ''} onClick={() => setMode('new')}>
            Новая
          </button>
        </div>
        {mode === 'existing' ? (
          <>
            <select value={selectedSubscriptionId} onChange={(event) => setSelectedSubscriptionId(event.target.value)}>
              {channelSubscriptions.map((subscription) => (
                <option key={subscription.id} value={subscription.id}>
                  {subscription.name}
                </option>
              ))}
            </select>
            {feedback && <p className="warning">{feedback}</p>}
            <div className="modal-actions">
              <button onClick={onClose}>Отмена</button>
              <button className="primary" disabled={!selectedSubscriptionId} onClick={saveExisting}>
                Добавить
              </button>
            </div>
          </>
        ) : (
          <>
            <input
              value={newSubscription.name}
              placeholder="Название новой подписки"
              onChange={(event) => setNewSubscription({ ...newSubscription, name: event.target.value })}
            />
            <NotificationTypePicker
              channel={state.channel}
              value={newSubscription.notificationTypes}
              onChange={(notificationTypes) => setNewSubscription({ ...newSubscription, notificationTypes })}
            />
            <div className="modal-actions">
              <button onClick={onClose}>Отмена</button>
              <button
                className="primary"
                disabled={!newSubscription.name.trim()}
                onClick={() => onSave(newSubscription)}
              >
                Создать и добавить
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <header className="modal-header">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Закрыть">
            ×
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

type EntityCollections = {
  contracts: Contract[];
  tags: TagEntity[];
  services: ServiceEntity[];
  accessPoints: AccessPoint[];
  agents: AgentEntity[];
};

type EntityItem = Contract | TagEntity | ServiceEntity | AccessPoint | AgentEntity;

type CriteriaReviewRow = {
  id: string;
  type: CriterionType | 'scope';
  name: string;
  meta: string;
};

type ServiceFilters = {
  search: string;
  contractId: string;
  agentId: string;
  tagId: string;
  accessPointId: string;
};

function getDisplayName(item: EntityItem) {
  return item.name;
}

function getMeta(type: CriterionType, item: EntityItem, collections: EntityCollections) {
  if (type === 'contracts') {
    const contract = item as Contract;
    return `${services.filter((service) => service.contractId === contract.id).length} сервисов`;
  }
  if (type === 'tags') {
    return `${services.filter((service) => service.tagIds.includes(item.id)).length} сервисов`;
  }
  if (type === 'services') {
    const service = item as ServiceEntity;
    const contract = collections.contracts.find((contractItem) => contractItem.id === service.contractId);
    const agent = collections.agents.find((agentItem) => agentItem.id === service.agentId);
    return `${contract?.name ?? 'Контракт недоступен'}, ${agent?.name ?? 'агент недоступен'}`;
  }
  if (type === 'accessPoints') {
    const accessPoint = item as AccessPoint;
    return `${accessPoint.description}, ${services.filter((service) => service.accessPointIds.includes(accessPoint.id)).length} сервисов`;
  }
  const agent = item as AgentEntity;
  return `${services.filter((service) => service.agentId === agent.id).length} сервисов`;
}

function getSelectedCriteriaRows(
  criteria: SubscriptionCriteria,
  collections: EntityCollections,
  counterpartyName: string,
): CriteriaReviewRow[] {
  const rows: CriteriaReviewRow[] = [];

  (Object.keys(criterionLabels) as CriterionType[]).forEach((type) => {
    criteria[type].forEach((id) => {
      const item = collections[type].find((entity) => entity.id === id);
      if (!item) {
        return;
      }

      rows.push({
        id,
        type,
        name: item.name,
        meta: getMeta(type, item, collections),
      });
    });
  });

  if (criteria.allCounterpartyServices) {
    const counterpartyServiceCount = collections.services.filter(
      (service) => service.counterpartyId === currentUser.counterpartyId,
    ).length;

    return [
      {
        id: 'all-counterparty-services',
        type: 'scope',
        name: counterpartyName,
        meta: `Все сервисы контрагента (${counterpartyServiceCount} сейчас, новые автоматически)`,
      },
    ];
  }

  return rows;
}

function formatNotificationTypes(types: NotificationTypes) {
  const parts = [
    types.faultLevels.length ? `Уровни: ${types.faultLevels.join(', ')}` : '',
    types.faultEvents.length ? `События: ${types.faultEvents.join(', ')}` : '',
    types.emailExtras.length ? `Дополнительно: ${types.emailExtras.join(', ')}` : '',
  ].filter(Boolean);

  return parts.length ? parts.join(' | ') : 'Нет активных уведомлений';
}

function getEntityName(type: CriterionType, id: string, collections: EntityCollections) {
  return collections[type].find((item) => item.id === id)?.name ?? 'Сущность';
}

export default App;
