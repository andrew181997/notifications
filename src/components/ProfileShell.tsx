import { ReactNode, useState } from 'react';

export type ProfileTab = 'basic' | 'notifications' | 'contracts' | 'additional' | 'help';

const profileTabs: { id: ProfileTab; label: string }[] = [
  { id: 'basic', label: 'Основные параметры' },
  { id: 'notifications', label: 'Уведомления' },
  { id: 'contracts', label: 'Контракты' },
  { id: 'additional', label: 'Дополнительно' },
  { id: 'help', label: 'Справка' },
];

type NavItem = { id: string; label: string; active?: boolean };

const sidebarSections: { title: string; items: NavItem[] }[] = [
  {
    title: 'Мониторинг',
    items: [
      { id: 'analytics', label: 'Аналитика' },
      { id: 'service-map', label: 'Карта сервисов' },
      { id: 'events', label: 'События' },
      { id: 'topology', label: 'Топология сети' },
      { id: 'correlation', label: 'Корреляция событий' },
    ],
  },
  {
    title: 'Отчёты',
    items: [{ id: 'sla-reports', label: 'Отчёты SLA' }],
  },
  {
    title: 'Инфраструктура',
    items: [
      { id: 'services', label: 'Сервисы' },
      { id: 'contracts-nav', label: 'Контракты' },
      { id: 'probes', label: 'Зонды' },
      { id: 'access-points', label: 'Точки доступа' },
      { id: 'tests', label: 'Тесты' },
      { id: 'indicators', label: 'Показатели' },
      { id: 'sla', label: 'SLA' },
    ],
  },
  {
    title: 'Администрирование',
    items: [
      { id: 'counterparties', label: 'Контрагенты' },
      { id: 'users', label: 'Пользователи', active: true },
    ],
  },
];

function NavIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    user: 'M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z',
    logout: 'M10 7V5a2 2 0 0 1 2-2h8v16h-8a2 2 0 0 1-2-2v-2M7 12H3m0 0 3-3M3 12l3 3',
    back: 'M15 6l-6 6 6 6',
    save: 'M5 13l4 4L19 7',
    menu: 'M12 6v12M6 12h12',
    help: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-2h2v2Zm0-4h-2V9h2v4Z',
    globe: 'M12 2a10 10 0 0 0 0 20 10 10 0 0 0 0-20Zm0 0v20M2 12h20',
    moon: 'M21 14.5A8.5 8.5 0 0 1 9.5 3 7 7 0 1 0 21 14.5Z',
    copy: 'M8 8h10v10H8V8Zm2-4h10v2H10V4Z',
    info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2v6Zm0-8h-2V7h2v2Z',
  };

  return (
    <svg className={`shell-icon shell-icon-${name}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name] ?? paths.info} fill="currentColor" />
    </svg>
  );
}

export function TabPlaceholder({ title }: { title: string }) {
  return (
    <div className="tab-placeholder">
      <p>Раздел «{title}» в прототипе пока не реализован.</p>
    </div>
  );
}

export function ProfileShell({
  activeTab,
  onTabChange,
  onSave,
  children,
}: {
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  onSave: () => void;
  children: ReactNode;
}) {
  const [activeNav] = useState('users');

  return (
    <div className="app-layout">
      <aside className="app-sidebar">
        <div className="sidebar-user">
          <NavIcon name="user" />
          <span className="sidebar-user-email">ademidov@wellink.ru</span>
          <button type="button" className="icon-button" title="Выход" aria-label="Выход">
            <NavIcon name="logout" />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Основная навигация">
          {sidebarSections.map((section) => (
            <div key={section.title} className="sidebar-section">
              <p className="sidebar-section-title">{section.title}</p>
              <ul>
                {section.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`sidebar-link ${item.active || activeNav === item.id ? 'active' : ''}`}
                      onClick={() => undefined}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <footer className="sidebar-footer">
          <p className="sidebar-version">© Wellink, 2024 | v.5.2.17.2606011529</p>
          <div className="sidebar-footer-tools">
            <span className="sidebar-brand">wiSLA</span>
            <button type="button" className="icon-button" title="Справка" aria-label="Справка">
              <NavIcon name="help" />
            </button>
            <button type="button" className="sidebar-lang" title="Язык">
              <NavIcon name="globe" />
              Ru
            </button>
            <button type="button" className="icon-button" title="Тема" aria-label="Тема">
              <NavIcon name="moon" />
            </button>
          </div>
        </footer>
      </aside>

      <div className="app-main">
        <header className="profile-header">
          <button type="button" className="icon-button profile-back" title="Назад" aria-label="Назад">
            <NavIcon name="back" />
          </button>
          <h1 className="profile-title">Настройка профиля пользователя</h1>
          <div className="profile-header-actions">
            <button type="button" className="primary profile-save" onClick={onSave}>
              <NavIcon name="save" />
              Сохранить
            </button>
            <button type="button" className="icon-button" title="Дополнительные действия" aria-label="Меню">
              <NavIcon name="menu" />
            </button>
          </div>
        </header>

        <div className="profile-tabs" role="tablist" aria-label="Разделы профиля">
          {profileTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`profile-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => onTabChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="profile-content" role="tabpanel">
          {children}
        </div>
      </div>
    </div>
  );
}

export const TELEGRAM_WISLA_ID = 'wisla_id: 6969a782add01ab3';

export function TelegramWislaIdField() {
  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(TELEGRAM_WISLA_ID);
    } catch {
      /* clipboard unavailable in some contexts */
    }
  };

  return (
    <div className="telegram-wisla-id">
      <div className="telegram-wisla-id-label">
        <span>wiSLA_ID</span>
        <button type="button" className="icon-button info-hint" title="Идентификатор для привязки Telegram" aria-label="Подсказка">
          <NavIcon name="info" />
        </button>
      </div>
      <div className="copy-field">
        <input type="text" readOnly value={TELEGRAM_WISLA_ID} aria-label="wiSLA_ID" />
        <button type="button" className="icon-button" onClick={copyId} title="Копировать" aria-label="Копировать">
          <NavIcon name="copy" />
        </button>
      </div>
    </div>
  );
}
