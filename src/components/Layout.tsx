import React from 'react';
import {
  ArrowLeftRight,
  Bell,
  CalendarClock,
  Home,
  List,
  Lock,
  LogOut,
  Plus,
  Settings,
  Target,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { PageRoute } from '../types';
import { BrandMark } from './BrandMark';
import { useUrgentNotificationCount } from './NotificationsModal';

const SIDEBAR_ITEMS: {
  id: PageRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'goals', label: 'Objectivos', icon: Target },
  { id: 'moves', label: 'Movimentos', icon: List },
  { id: 'bills', label: 'Contas fixas', icon: CalendarClock },
  { id: 'conv', label: 'Conversor', icon: ArrowLeftRight },
  { id: 'settings', label: 'Definições', icon: Settings },
];

interface LayoutProps {
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  title: string;
  subtitle?: React.ReactNode;
  headerAction?: React.ReactNode;
  onOpenNotifications: () => void;
  onOpenQuickAdd: (mode?: 'in' | 'out') => void;
  children: React.ReactNode;
}

export function Layout({
  activeRoute,
  onNavigate,
  title,
  subtitle,
  headerAction,
  onOpenNotifications,
  onOpenQuickAdd,
  children,
}: LayoutProps) {
  const { profile, logout, lockNow } = useFinance();
  const urgentCount = useUrgentNotificationCount();

  return (
    <div className="min-h-[100dvh] lg:grid lg:grid-cols-[256px_1fr] bg-[#f3f2f8] dark:bg-[#0a0b10] text-[#111118] dark:text-[#f8f8fc]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col sticky top-0 h-screen bg-[#0a0b10] text-white px-4 py-6 border-r border-[#1c1d28]">
        <div className="px-2 mb-7">
          <BrandMark inverted size="md" />
        </div>

        <nav className="flex flex-col gap-1" aria-label="Navegação principal">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap text-left ${
                  active
                    ? 'bg-[#7c3aed] text-white'
                    : 'text-[#c8c8d8] hover:text-white hover:bg-white/6'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 border-t border-[#1e202c] space-y-1">
          {profile?.pinEnabled && profile.pinHash && (
            <button
              type="button"
              onClick={lockNow}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#c8c8d8] hover:text-white hover:bg-white/6 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>Bloquear ecrã</span>
            </button>
          )}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {profile?.name || 'Conta'}
              </div>
              <div className="text-[11px] text-[#8a8a9e] truncate">
                {profile?.email || ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              title="Terminar sessão"
              aria-label="Terminar sessão"
              className="w-9 h-9 rounded-lg grid place-items-center text-[#9a9aae] hover:text-white hover:bg-white/8 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="w-full max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-9 pt-4 sm:pt-6 pb-28 lg:pb-12">
        {/* Mobile Top Utility Row (non-sticky so fixed surfaces stay <= 15% cap) */}
        <div className="lg:hidden flex items-center justify-between gap-2 mb-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="min-h-[44px] flex items-center cursor-pointer"
            aria-label="Ir para o início"
          >
            <BrandMark size="sm" />
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onNavigate('conv')}
              aria-label="Conversor de moedas"
              title="Conversor de moedas"
              className={`w-11 h-11 rounded-full grid place-items-center transition-colors cursor-pointer ${
                activeRoute === 'conv'
                  ? 'bg-[#7c3aed] text-white'
                  : 'bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] text-[#646473] dark:text-[#c8c8d8]'
              }`}
            >
              <ArrowLeftRight className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Definições"
              title="Definições"
              className={`w-11 h-11 rounded-full grid place-items-center transition-colors cursor-pointer ${
                activeRoute === 'settings'
                  ? 'bg-[#7c3aed] text-white'
                  : 'bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] text-[#646473] dark:text-[#c8c8d8]'
              }`}
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>
            {profile?.pinEnabled && profile.pinHash && (
              <button
                type="button"
                onClick={lockNow}
                aria-label="Bloquear ecrã"
                title="Bloquear ecrã"
                className="w-11 h-11 rounded-full grid place-items-center bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] text-[#646473] dark:text-[#c8c8d8] cursor-pointer"
              >
                <Lock className="w-[18px] h-[18px]" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notificações"
              className="relative w-11 h-11 rounded-full grid place-items-center bg-[#ece8fd] dark:bg-[#241d45] text-[#7c3aed] dark:text-[#a78bfa] cursor-pointer"
            >
              <Bell className="w-[18px] h-[18px]" />
              {urgentCount > 0 && (
                <span
                  aria-label={`${urgentCount} alertas`}
                  className="absolute top-0 right-0 min-w-[18px] h-[18px] px-1 rounded-full bg-[#f68b24] text-white text-[10px] font-bold grid place-items-center tabular-nums"
                >
                  {urgentCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Page Title & Contextual Action */}
        <header className="flex items-start justify-between gap-3 mb-5">
          <div className="min-w-0">
            <h1 className="text-[22px] sm:text-[28px] font-bold tracking-tight text-balance leading-tight">
              {title}
            </h1>
            {subtitle && (
              <div className="text-xs sm:text-sm text-[#646473] dark:text-[#9a9aae] mt-0.5">
                {subtitle}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerAction}
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notificações"
              className="hidden lg:grid relative w-11 h-11 rounded-full place-items-center bg-[#ece8fd] dark:bg-[#241d45] text-[#7c3aed] dark:text-[#a78bfa] hover:opacity-90 transition-opacity cursor-pointer shrink-0"
            >
              <Bell className="w-[18px] h-[18px]" />
              {urgentCount > 0 && (
                <span
                  aria-label={`${urgentCount} alertas`}
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#f68b24] text-white text-[10px] font-bold grid place-items-center tabular-nums"
                >
                  {urgentCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {children}
      </main>

      {/* Mobile-First Thumb-Zone Bottom Tab Bar (5 slots with center Quick Add CTA) */}
      <nav
        aria-label="Navegação móvel"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#11121a]/95 backdrop-blur-md border-t border-[#e4e2ee] dark:border-[#262734] px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom,0px))] grid grid-cols-5 items-center"
      >
        <MobileTabButton
          active={activeRoute === 'home'}
          label="Início"
          icon={Home}
          onClick={() => onNavigate('home')}
        />
        <MobileTabButton
          active={activeRoute === 'goals'}
          label="Metas"
          icon={Target}
          onClick={() => onNavigate('goals')}
        />
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onOpenQuickAdd('in')}
            aria-label="Registar movimento"
            className="w-12 h-12 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] active:scale-95 text-white grid place-items-center shadow-md shadow-[#7c3aed]/30 transition-transform cursor-pointer"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
        <MobileTabButton
          active={activeRoute === 'moves'}
          label="Histórico"
          icon={List}
          onClick={() => onNavigate('moves')}
        />
        <MobileTabButton
          active={activeRoute === 'bills'}
          label="Contas"
          icon={CalendarClock}
          onClick={() => onNavigate('bills')}
        />
      </nav>
    </div>
  );
}

function MobileTabButton({
  active,
  label,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer active:scale-95 ${
        active
          ? 'text-[#7c3aed] dark:text-[#a78bfa] font-semibold'
          : 'text-[#646473] dark:text-[#9a9aae]'
      }`}
    >
      <Icon className="w-[21px] h-[21px]" />
      <span className="leading-none">{label}</span>
    </button>
  );
}
