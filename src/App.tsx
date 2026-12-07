/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
import { Plus } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { BrandMark } from './components/BrandMark';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { Modal } from './components/Modal';
import { NotificationsModal } from './components/NotificationsModal';
import { PinLockScreen } from './components/PinLockScreen';
import { QuickTxForm } from './components/QuickTxForm';
import { ToastHost } from './components/ToastHost';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { BillsPage } from './pages/BillsPage';
import { ConverterPage } from './pages/ConverterPage';
import { GoalsPage } from './pages/GoalsPage';
import { HomePage } from './pages/HomePage';
import { MovesPage } from './pages/MovesPage';
import { SettingsPage } from './pages/SettingsPage';
import type { PageRoute } from './types';
import {
  formatMonthLabel,
  getCurrentYm,
  getFirstName,
  getGreeting,
} from './utils/format';

function LoadingScreen() {
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-4 bg-[#f3f2f8] dark:bg-[#0a0b10] text-[#111118] dark:text-[#f8f8fc]">
      <BrandMark size="lg" />
      <div className="w-36 h-1.5 rounded-full bg-[#e4e2ee] dark:bg-[#262734] overflow-hidden">
        <div className="h-full w-1/2 rounded-full bg-[#7c3aed] animate-pulse" />
      </div>
    </div>
  );
}

function AppShell() {
  const {
    user,
    authReady,
    dataLoading,
    profile,
    goals,
    pinLocked,
    toasts,
    dismissToast,
    signInGoogle,
    signInApple,
    signInEmail,
    registerEmail,
    resetPassword,
    logout,
    verifyPin,
  } = useFinance();

  const [route, setRoute] = useState<PageRoute>('home');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddMode, setQuickAddMode] = useState<'in' | 'out'>('in');
  const [goalCreateSignal, setGoalCreateSignal] = useState(0);
  const [billCreateSignal, setBillCreateSignal] = useState(0);

  const handleNavigate = useCallback((next: PageRoute, goalId?: string) => {
    setRoute(next);
    setSelectedGoalId(next === 'goals' ? goalId ?? null : null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openQuickAdd = useCallback((mode: 'in' | 'out' = 'in') => {
    setQuickAddMode(mode);
    setQuickAddOpen(true);
  }, []);

  if (!authReady) {
    return <LoadingScreen />;
  }

  if (!user) {
    return (
      <>
        <AuthScreen
          onGoogleSignIn={signInGoogle}
          onAppleSignIn={signInApple}
          onEmailSignIn={signInEmail}
          onEmailRegister={registerEmail}
          onResetPassword={resetPassword}
        />
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (dataLoading && !profile) {
    return <LoadingScreen />;
  }

  if (pinLocked && profile) {
    return (
      <>
        <PinLockScreen
          userName={profile.name}
          onVerify={verifyPin}
          onSignOut={logout}
        />
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const ym = getCurrentYm();
  const activeGoal = selectedGoalId
    ? goals.find((g) => g.id === selectedGoalId) ?? null
    : null;

  let title = `${getGreeting()}, ${getFirstName(profile?.name || user.displayName)}`;
  let subtitle: string = `Resumo de ${formatMonthLabel(ym)}`;
  let headerAction: React.ReactNode = null;

  if (route === 'goals') {
    if (activeGoal) {
      title = activeGoal.name;
      subtitle = 'Detalhe e histórico do objectivo';
    } else {
      title = 'Objectivos';
      subtitle = 'Recebe uma parte de cada entrada';
      headerAction = (
        <button
          type="button"
          onClick={() => setGoalCreateSignal((n) => n + 1)}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 sm:px-4 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] active:scale-95 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Novo</span>
        </button>
      );
    }
  } else if (route === 'moves') {
    title = 'Movimentos';
    subtitle = 'Pesquisa, edita, filtra e exporta';
  } else if (route === 'bills') {
    title = 'Contas fixas';
    subtitle = 'Pagamentos recorrentes do mês';
    headerAction = (
      <button
        type="button"
        onClick={() => setBillCreateSignal((n) => n + 1)}
        className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 sm:px-4 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] active:scale-95 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
      >
        <Plus className="w-4 h-4" />
        <span>Adicionar</span>
      </button>
    );
  } else if (route === 'conv') {
    title = 'Conversor';
    subtitle = 'Kwanza, dólar e euro';
  } else if (route === 'settings') {
    title = 'Definições';
    subtitle = 'Perfil, tema, PIN e percentagens';
  }

  return (
    <>
      <Layout
        activeRoute={route}
        onNavigate={(r) => handleNavigate(r)}
        title={title}
        subtitle={subtitle}
        headerAction={headerAction}
        onOpenNotifications={() => setNotifOpen(true)}
        onOpenQuickAdd={openQuickAdd}
      >
        {route === 'home' && (
          <HomePage
            onNavigate={handleNavigate}
            onOpenQuickAdd={openQuickAdd}
          />
        )}
        {route === 'goals' && (
          <GoalsPage
            selectedGoalId={selectedGoalId}
            onSelectGoal={setSelectedGoalId}
            onNavigate={(r) => handleNavigate(r)}
            openCreateSignal={goalCreateSignal}
          />
        )}
        {route === 'moves' && <MovesPage />}
        {route === 'bills' && <BillsPage openCreateSignal={billCreateSignal} />}
        {route === 'conv' && <ConverterPage />}
        {route === 'settings' && <SettingsPage />}
      </Layout>

      {/* Global Mobile-First Quick Transaction Bottom Sheet */}
      <Modal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        title="Registar movimento"
      >
        <QuickTxForm
          initialMode={quickAddMode}
          onSuccess={() => setQuickAddOpen(false)}
        />
      </Modal>

      <NotificationsModal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
      />
      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FinanceProvider>
        <AppShell />
      </FinanceProvider>
    </ErrorBoundary>
  );
}
