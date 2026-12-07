import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  appleProvider,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type {
  Bill,
  DistributionRule,
  ExchangeRates,
  FontScale,
  Goal,
  ThemeMode,
  ToastMessage,
  Transaction,
  UserProfile,
} from '../types';
import {
  formatKz,
  getCurrentYm,
  getPreviousYm,
  getTodayIso,
  hashPin,
  makeId,
} from '../utils/format';
import { buildSampleDataset } from '../utils/seed';

interface AddTxInput {
  type: 'in' | 'out';
  amount: number;
  name: string;
  category: string;
  date?: string;
  split?: boolean;
}

interface EditTxInput {
  name: string;
  category: string;
  amount: number;
  date: string;
}

interface FinanceContextValue {
  user: User | null;
  authReady: boolean;
  dataLoading: boolean;
  profile: UserProfile | null;
  transactions: Transaction[];
  sortedTransactions: Transaction[];
  goals: Goal[];
  bills: Bill[];
  balance: number;
  freePercent: number;
  unpaidBillsCurrentMonth: number;
  emergencyGoal: Goal | null;
  suggestedSweep: number;
  sweepBannerVisible: boolean;
  dismissSweepBanner: () => void;
  pinLocked: boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (text: string, kind?: ToastMessage['kind']) => void;
  signInGoogle: () => Promise<void>;
  signInApple: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyPin: (pin: string) => Promise<boolean>;
  lockNow: () => void;
  setTheme: (theme: ThemeMode) => Promise<void>;
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  increaseFontScale: () => void;
  decreaseFontScale: () => void;
  toggleHideBalance: () => Promise<void>;
  saveRates: (rates: ExchangeRates) => Promise<void>;
  updatePin: (enabled: boolean, newPin?: string) => Promise<void>;
  toggleSweep: () => Promise<void>;
  executeSweep: (amount: number, goalId?: string) => Promise<void>;
  saveProfileAndDistribution: (
    name: string,
    distribution: DistributionRule[]
  ) => Promise<void>;
  addTransaction: (input: AddTxInput) => Promise<void>;
  editTransaction: (tx: Transaction, input: EditTxInput) => Promise<void>;
  deleteTransaction: (tx: Transaction) => Promise<void>;
  createGoal: (name: string, target: number, percent: number) => Promise<void>;
  withdrawFromGoal: (
    goal: Goal,
    amount: number,
    reason: string
  ) => Promise<void>;
  updateGoal: (goalId: string, name: string, target: number) => Promise<void>;
  deleteGoal: (goal: Goal) => Promise<void>;
  createBill: (
    name: string,
    amount: number,
    day: number,
    category: string
  ) => Promise<void>;
  togglePayBill: (bill: Bill) => Promise<void>;
  deleteBill: (billId: string) => Promise<void>;
  loadSampleData: () => Promise<void>;
  clearAllData: (keepStructure?: boolean) => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const THEME_STORAGE_KEY = 'mcaccount.theme';
const FONT_SCALE_STORAGE_KEY = 'mcaccount.fontScale';
const PIN_SESSION_KEY = 'mcaccount.pin.unlocked';
const FONT_SCALE_ORDER: FontScale[] = ['sm', 'md', 'lg', 'xl'];

function readInitialFontScale(): FontScale {
  try {
    const saved = localStorage.getItem(FONT_SCALE_STORAGE_KEY);
    if (saved === 'sm' || saved === 'md' || saved === 'lg' || saved === 'xl') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'md';
}

function applyThemeToDom(mode: ThemeMode) {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = mode === 'dark' || (mode === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', shouldBeDark);
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [pinLocked, setPinLocked] = useState(false);
  const [sweepDismissed, setSweepDismissed] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [fontScale, setFontScaleState] = useState<FontScale>(readInitialFontScale);

  const pushToast = useCallback(
    (text: string, kind: ToastMessage['kind'] = 'ok') => {
      const id = makeId('t_');
      setToasts((prev) => [...prev.slice(-3), { id, text, kind }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Theme application (initial + reactive to system changes)
  const activeTheme: ThemeMode = useMemo(() => {
    if (profile?.theme) return profile.theme;
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'system';
  }, [profile?.theme]);

  useEffect(() => {
    applyThemeToDom(activeTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, activeTheme);
    } catch {
      // Ignore
    }
    if (activeTheme !== 'system') return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyThemeToDom('system');
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [activeTheme]);

  // Apply font scale to root element and persist locally
  useEffect(() => {
    document.documentElement.setAttribute('data-font-scale', fontScale);
    try {
      localStorage.setItem(FONT_SCALE_STORAGE_KEY, fontScale);
    } catch {
      // Ignore storage errors
    }
  }, [fontScale]);

  const setFontScale = useCallback((scale: FontScale) => {
    setFontScaleState(scale);
  }, []);

  const increaseFontScale = useCallback(() => {
    setFontScaleState((prev) => {
      const idx = FONT_SCALE_ORDER.indexOf(prev);
      return FONT_SCALE_ORDER[Math.min(FONT_SCALE_ORDER.length - 1, idx + 1)];
    });
  }, []);

  const decreaseFontScale = useCallback(() => {
    setFontScaleState((prev) => {
      const idx = FONT_SCALE_ORDER.indexOf(prev);
      return FONT_SCALE_ORDER[Math.max(0, idx - 1)];
    });
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setTransactions([]);
        setGoals([]);
        setBills([]);
        setPinLocked(false);
        setDataLoading(false);
      }
    });
    return unsub;
  }, []);

  // Ensure user profile exists & attach live listeners when signed in
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !user) return;
    let cancelled = false;
    setDataLoading(true);

    const userDocRef = doc(db, 'users', uid);

    async function ensureProfile() {
      try {
        const snap = await getDoc(userDocRef);
        if (!snap.exists() && !cancelled) {
          let pendingName = '';
          try {
            pendingName = sessionStorage.getItem('mcaccount.pendingName') || '';
            if (pendingName) sessionStorage.removeItem('mcaccount.pendingName');
          } catch {
            // Ignore
          }
          const initialName = (pendingName || user?.displayName || 'Utilizador')
            .trim()
            .slice(0, 100);
          const initialEmail = (user?.email || 'conta@mcaccount.ao').trim().slice(0, 180);
          await setDoc(userDocRef, {
            uid,
            name: initialName || 'Utilizador',
            email: initialEmail,
            baseBalance: 0,
            investmentSaved: 0,
            hideBalance: false,
            theme: 'system',
            rates: { usd: 912, eur: 1060 },
            pinEnabled: false,
            pinHash: '',
            sweepEnabled: false,
            lastSweepMonth: '',
            distribution: [{ name: 'Investimento', percent: 15 }],
            seeded: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    }

    void ensureProfile();

    const unsubProfile = onSnapshot(
      userDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          if (data.pinEnabled && data.pinHash) {
            try {
              const unlockedFor = sessionStorage.getItem(PIN_SESSION_KEY);
              setPinLocked(unlockedFor !== uid);
            } catch {
              setPinLocked(true);
            }
          } else {
            setPinLocked(false);
          }
          setDataLoading(false);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const txPath = `users/${uid}/transactions`;
    const txQuery = query(
      collection(db, txPath),
      where('ownerId', '==', uid),
      limit(250)
    );
    const unsubTx = onSnapshot(
      txQuery,
      (snap) => {
        setTransactions(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Transaction, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, txPath)
    );

    const goalsPath = `users/${uid}/goals`;
    const goalsQuery = query(
      collection(db, goalsPath),
      where('ownerId', '==', uid),
      limit(50)
    );
    const unsubGoals = onSnapshot(
      goalsQuery,
      (snap) => {
        setGoals(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Goal, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, goalsPath)
    );

    const billsPath = `users/${uid}/bills`;
    const billsQuery = query(
      collection(db, billsPath),
      where('ownerId', '==', uid),
      limit(60)
    );
    const unsubBills = onSnapshot(
      billsQuery,
      (snap) => {
        setBills(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Bill, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, billsPath)
    );

    return () => {
      cancelled = true;
      unsubProfile();
      unsubTx();
      unsubGoals();
      unsubBills();
    };
  }, [authReady, uid, user]);

  // Derived metrics
  const sortedTransactions = useMemo(() => {
    return [...transactions].sort((a, b) => {
      const cmp = b.date.localeCompare(a.date);
      if (cmp !== 0) return cmp;
      const aSec = a.createdAt?.seconds ?? 0;
      const bSec = b.createdAt?.seconds ?? 0;
      return bSec - aSec;
    });
  }, [transactions]);

  const balance = useMemo(() => {
    const base = profile?.baseBalance ?? 0;
    const sum = transactions.reduce((acc, t) => acc + t.toBalance, base);
    return Math.round(sum * 100) / 100;
  }, [profile?.baseBalance, transactions]);

  const freePercent = useMemo(() => {
    const dist = profile?.distribution ?? [];
    const total = dist.reduce((acc, r) => acc + r.percent, 0);
    return Math.max(0, 100 - total);
  }, [profile?.distribution]);

  const currentYm = getCurrentYm();

  const unpaidBillsCurrentMonth = useMemo(() => {
    return bills
      .filter((b) => !b.paidMonths?.[currentYm])
      .reduce((acc, b) => acc + b.amount, 0);
  }, [bills, currentYm]);

  const emergencyGoal = useMemo(() => {
    const exact = goals.find(
      (g) => g.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === 'emergencia'
    );
    return exact ?? goals[0] ?? null;
  }, [goals]);

  const suggestedSweep = useMemo(() => {
    const surplus = balance - unpaidBillsCurrentMonth;
    return surplus > 0 ? Math.round(surplus * 100) / 100 : 0;
  }, [balance, unpaidBillsCurrentMonth]);

  const sweepBannerVisible = useMemo(() => {
    if (sweepDismissed || !profile?.sweepEnabled || !emergencyGoal) return false;
    if (suggestedSweep <= 0) return false;
    const prevYm = getPreviousYm(currentYm);
    return profile.lastSweepMonth !== currentYm && profile.lastSweepMonth !== prevYm && transactions.length > 0;
  }, [
    sweepDismissed,
    profile?.sweepEnabled,
    profile?.lastSweepMonth,
    emergencyGoal,
    suggestedSweep,
    currentYm,
    transactions.length,
  ]);

  const dismissSweepBanner = useCallback(() => setSweepDismissed(true), []);

  // Auth actions
  const signInGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInApple = useCallback(async () => {
    await signInWithPopup(auth, appleProvider);
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cleanName = name.trim().slice(0, 100);
      if (cleanName) {
        try {
          sessionStorage.setItem('mcaccount.pendingName', cleanName);
        } catch {
          // Ignore
        }
      }
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
      }
      sendEmailVerification(cred.user).catch(() => {});
    },
    []
  );

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logout = useCallback(async () => {
    try {
      sessionStorage.removeItem(PIN_SESSION_KEY);
    } catch {
      // Ignore
    }
    await signOut(auth);
  }, []);

  const verifyPin = useCallback(
    async (pin: string) => {
      if (!uid || !profile?.pinHash) return true;
      const computed = await hashPin(pin, uid);
      if (computed === profile.pinHash) {
        try {
          sessionStorage.setItem(PIN_SESSION_KEY, uid);
        } catch {
          // Ignore
        }
        setPinLocked(false);
        return true;
      }
      return false;
    },
    [uid, profile?.pinHash]
  );

  const lockNow = useCallback(() => {
    if (!profile?.pinEnabled || !profile.pinHash) {
      pushToast('Ativa e define um PIN nas Definições primeiro.', 'info');
      return;
    }
    try {
      sessionStorage.removeItem(PIN_SESSION_KEY);
    } catch {
      // Ignore
    }
    setPinLocked(true);
  }, [profile?.pinEnabled, profile?.pinHash, pushToast]);

  // Preference actions
  const setTheme = useCallback(
    async (theme: ThemeMode) => {
      if (!uid) return;
      try {
        await updateDoc(doc(db, 'users', uid), {
          theme,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [uid]
  );

  const toggleHideBalance = useCallback(async () => {
    if (!uid || !profile) return;
    try {
      await updateDoc(doc(db, 'users', uid), {
        hideBalance: !profile.hideBalance,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  }, [uid, profile]);

  const saveRates = useCallback(
    async (rates: ExchangeRates) => {
      if (!uid) return;
      try {
        await updateDoc(doc(db, 'users', uid), {
          rates: {
            usd: Math.round(rates.usd * 100) / 100,
            eur: Math.round(rates.eur * 100) / 100,
          },
          updatedAt: serverTimestamp(),
        });
        pushToast('Taxas de câmbio guardadas.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [uid, pushToast]
  );

  const updatePin = useCallback(
    async (enabled: boolean, newPin?: string) => {
      if (!uid) return;
      try {
        let pinHash = profile?.pinHash ?? '';
        if (enabled && newPin) {
          pinHash = await hashPin(newPin, uid);
          try {
            sessionStorage.setItem(PIN_SESSION_KEY, uid);
          } catch {
            // Ignore
          }
        }
        if (!enabled) {
          pinHash = '';
          try {
            sessionStorage.removeItem(PIN_SESSION_KEY);
          } catch {
            // Ignore
          }
        }
        await updateDoc(doc(db, 'users', uid), {
          pinEnabled: enabled,
          pinHash,
          updatedAt: serverTimestamp(),
        });
        pushToast(
          enabled ? 'Bloqueio por PIN ativado.' : 'Bloqueio por PIN desativado.'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [uid, profile?.pinHash, pushToast]
  );

  const toggleSweep = useCallback(async () => {
    if (!uid || !profile) return;
    try {
      const next = !profile.sweepEnabled;
      await updateDoc(doc(db, 'users', uid), {
        sweepEnabled: next,
        updatedAt: serverTimestamp(),
      });
      pushToast(
        next
          ? 'Transferência da sobra para Emergência ativada.'
          : 'Transferência da sobra desativada.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  }, [uid, profile, pushToast]);

  const executeSweep = useCallback(
    async (amount: number, goalId?: string) => {
      if (!uid || !profile) return;
      const targetGoal =
        (goalId ? goals.find((g) => g.id === goalId) : emergencyGoal) ?? null;
      if (!targetGoal) {
        pushToast('Cria primeiro um objectivo (ex.: Emergência).', 'err');
        return;
      }
      const cleanAmt = Math.round(amount * 100) / 100;
      if (cleanAmt <= 0 || cleanAmt > balance) {
        pushToast('Valor inválido ou superior ao saldo disponível.', 'err');
        return;
      }
      const txId = makeId('sw_');
      const batch = writeBatch(db);
      batch.set(doc(db, `users/${uid}/transactions`, txId), {
        ownerId: uid,
        type: 'sweep',
        name: `Sobra para ${targetGoal.name}`.slice(0, 120),
        category: 'Poupança',
        amount: cleanAmt,
        date: getTodayIso(),
        toBalance: -cleanAmt,
        goalId: targetGoal.id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, `users/${uid}/goals`, targetGoal.id), {
        saved: Math.round((targetGoal.saved + cleanAmt) * 100) / 100,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', uid), {
        lastSweepMonth: getCurrentYm(),
        updatedAt: serverTimestamp(),
      });
      try {
        await batch.commit();
        setSweepDismissed(true);
        pushToast(`${formatKz(cleanAmt)} transferidos para ${targetGoal.name}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/transactions/${txId}`);
      }
    },
    [uid, profile, goals, emergencyGoal, balance, pushToast]
  );

  const saveProfileAndDistribution = useCallback(
    async (name: string, distribution: DistributionRule[]) => {
      if (!uid) return;
      const cleanName = name.trim().slice(0, 100);
      const cleanDist = distribution.slice(0, 20).map((d) => ({
        name: d.name.trim().slice(0, 80),
        percent: Math.max(0, Math.min(100, Math.round(d.percent))),
      }));
      try {
        await updateDoc(doc(db, 'users', uid), {
          name: cleanName || profile?.name || 'Utilizador',
          distribution: cleanDist,
          updatedAt: serverTimestamp(),
        });
        pushToast('Preferências guardadas.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [uid, profile?.name, pushToast]
  );

  // Transaction CRUD
  const addTransaction = useCallback(
    async (input: AddTxInput) => {
      if (!uid || !profile) return;
      const amount = Math.round(input.amount * 100) / 100;
      const name = (input.name.trim() || input.category).slice(0, 120);
      const category = input.category.trim().slice(0, 60) || 'Outros';
      const date = input.date || getTodayIso();
      const txId = makeId('tx_');
      const batch = writeBatch(db);

      if (input.type === 'out') {
        batch.set(doc(db, `users/${uid}/transactions`, txId), {
          ownerId: uid,
          type: 'out',
          name,
          category,
          amount,
          date,
          toBalance: -amount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const parts: Record<string, number> = {};
        let used = 0;
        let investmentPart = 0;

        if (input.split) {
          for (const rule of profile.distribution) {
            if (rule.percent <= 0) continue;
            const share = Math.round(((amount * rule.percent) / 100) * 100) / 100;
            const matchingGoal = goals.find((g) => g.name === rule.name);
            if (matchingGoal) {
              parts[matchingGoal.id] = share;
              used += share;
              batch.update(doc(db, `users/${uid}/goals`, matchingGoal.id), {
                saved: Math.round((matchingGoal.saved + share) * 100) / 100,
                updatedAt: serverTimestamp(),
              });
            } else if (rule.name === 'Investimento') {
              investmentPart += share;
              used += share;
            }
          }
        }

        const toBalance = Math.round((amount - used) * 100) / 100;
        const payload: Record<string, unknown> = {
          ownerId: uid,
          type: 'in',
          name,
          category,
          amount,
          date,
          toBalance,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (Object.keys(parts).length > 0) {
          payload.parts = parts;
        }
        if (investmentPart > 0) {
          payload.investmentPart = investmentPart;
          batch.update(doc(db, 'users', uid), {
            investmentSaved:
              Math.round((profile.investmentSaved + investmentPart) * 100) / 100,
            updatedAt: serverTimestamp(),
          });
        }
        batch.set(doc(db, `users/${uid}/transactions`, txId), payload);
      }

      try {
        await batch.commit();
        pushToast(
          input.type === 'in'
            ? `Entrada de ${formatKz(amount)} registada.`
            : `Saída de ${formatKz(amount)} registada.`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/transactions/${txId}`);
      }
    },
    [uid, profile, goals, pushToast]
  );

  const editTransaction = useCallback(
    async (tx: Transaction, input: EditTxInput) => {
      if (!uid || !profile) return;
      const newAmount = Math.round(input.amount * 100) / 100;
      const name = input.name.trim().slice(0, 120) || tx.name;
      const category = input.category.trim().slice(0, 60) || tx.category;
      const date = /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : tx.date;

      const batch = writeBatch(db);
      const txRef = doc(db, `users/${uid}/transactions`, tx.id);

      if (tx.type === 'out') {
        batch.update(txRef, {
          name,
          category,
          amount: newAmount,
          date,
          toBalance: -newAmount,
          updatedAt: serverTimestamp(),
        });
      } else if (tx.type === 'wd') {
        const delta = newAmount - tx.amount;
        if (tx.goalId) {
          const g = goals.find((item) => item.id === tx.goalId);
          if (g) {
            const nextSaved = Math.max(0, Math.round((g.saved - delta) * 100) / 100);
            batch.update(doc(db, `users/${uid}/goals`, g.id), {
              saved: nextSaved,
              updatedAt: serverTimestamp(),
            });
          }
        }
        batch.update(txRef, {
          name,
          category,
          amount: newAmount,
          date,
          toBalance: newAmount,
          updatedAt: serverTimestamp(),
        });
      } else if (tx.type === 'sweep') {
        const delta = newAmount - tx.amount;
        if (tx.goalId) {
          const g = goals.find((item) => item.id === tx.goalId);
          if (g) {
            const nextSaved = Math.max(0, Math.round((g.saved + delta) * 100) / 100);
            batch.update(doc(db, `users/${uid}/goals`, g.id), {
              saved: nextSaved,
              updatedAt: serverTimestamp(),
            });
          }
        }
        batch.update(txRef, {
          name,
          category,
          amount: newAmount,
          date,
          toBalance: -newAmount,
          updatedAt: serverTimestamp(),
        });
      } else {
        // Income ('in'): scale existing split ratios proportionally if it was split
        const ratio = tx.amount > 0 ? newAmount / tx.amount : 1;
        const oldParts = tx.parts ?? {};
        const newParts: Record<string, number> = {};
        let used = 0;

        for (const [gId, oldShare] of Object.entries(oldParts)) {
          const nextShare = Math.round(oldShare * ratio * 100) / 100;
          newParts[gId] = nextShare;
          used += nextShare;
          const g = goals.find((item) => item.id === gId);
          if (g) {
            const diff = nextShare - oldShare;
            batch.update(doc(db, `users/${uid}/goals`, g.id), {
              saved: Math.max(0, Math.round((g.saved + diff) * 100) / 100),
              updatedAt: serverTimestamp(),
            });
          }
        }

        const oldInv = tx.investmentPart ?? 0;
        const nextInv = oldInv > 0 ? Math.round(oldInv * ratio * 100) / 100 : 0;
        if (oldInv > 0) {
          used += nextInv;
          const invDiff = nextInv - oldInv;
          batch.update(doc(db, 'users', uid), {
            investmentSaved: Math.max(
              0,
              Math.round((profile.investmentSaved + invDiff) * 100) / 100
            ),
            updatedAt: serverTimestamp(),
          });
        }

        const updatePayload: Record<string, unknown> = {
          name,
          category,
          amount: newAmount,
          date,
          toBalance: Math.round((newAmount - used) * 100) / 100,
          updatedAt: serverTimestamp(),
        };
        if (Object.keys(newParts).length > 0) {
          updatePayload.parts = newParts;
        }
        if (oldInv > 0) {
          updatePayload.investmentPart = nextInv;
        }
        batch.update(txRef, updatePayload);
      }

      try {
        await batch.commit();
        pushToast('Movimento atualizado.');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `users/${uid}/transactions/${tx.id}`
        );
      }
    },
    [uid, profile, goals, pushToast]
  );

  const deleteTransaction = useCallback(
    async (tx: Transaction) => {
      if (!uid || !profile) return;
      const batch = writeBatch(db);

      // Revert goal allocations
      if (tx.type === 'in' && tx.parts) {
        for (const [gId, share] of Object.entries(tx.parts)) {
          const g = goals.find((item) => item.id === gId);
          if (g) {
            batch.update(doc(db, `users/${uid}/goals`, g.id), {
              saved: Math.max(0, Math.round((g.saved - share) * 100) / 100),
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
      if (tx.type === 'in' && tx.investmentPart && tx.investmentPart > 0) {
        batch.update(doc(db, 'users', uid), {
          investmentSaved: Math.max(
            0,
            Math.round((profile.investmentSaved - tx.investmentPart) * 100) / 100
          ),
          updatedAt: serverTimestamp(),
        });
      }
      if (tx.type === 'wd' && tx.goalId) {
        const g = goals.find((item) => item.id === tx.goalId);
        if (g) {
          batch.update(doc(db, `users/${uid}/goals`, g.id), {
            saved: Math.round((g.saved + tx.amount) * 100) / 100,
            updatedAt: serverTimestamp(),
          });
        }
      }
      if (tx.type === 'sweep' && tx.goalId) {
        const g = goals.find((item) => item.id === tx.goalId);
        if (g) {
          batch.update(doc(db, `users/${uid}/goals`, g.id), {
            saved: Math.max(0, Math.round((g.saved - tx.amount) * 100) / 100),
            updatedAt: serverTimestamp(),
          });
        }
      }
      // If tied to a recurring bill payment, unmark paid status
      if (tx.billRef && tx.billRef.length > 7) {
        const ym = tx.billRef.slice(-7);
        const billId = tx.billRef.slice(0, -7);
        const bill = bills.find((b) => b.id === billId);
        if (bill && bill.paidMonths?.[ym]) {
          batch.update(doc(db, `users/${uid}/bills`, bill.id), {
            [`paidMonths.${ym}`]: deleteField(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      batch.delete(doc(db, `users/${uid}/transactions`, tx.id));

      try {
        await batch.commit();
        pushToast('Movimento apagado.');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `users/${uid}/transactions/${tx.id}`
        );
      }
    },
    [uid, profile, goals, bills, pushToast]
  );

  // Goal CRUD
  const createGoal = useCallback(
    async (name: string, target: number, percent: number) => {
      if (!uid || !profile) return;
      const cleanName = name.trim().slice(0, 80);
      const cleanTarget = Math.round(target * 100) / 100;
      const cleanPct = Math.max(0, Math.min(freePercent, Math.round(percent)));
      const goalId = makeId('g_');

      const batch = writeBatch(db);
      batch.set(doc(db, `users/${uid}/goals`, goalId), {
        ownerId: uid,
        name: cleanName,
        target: cleanTarget,
        saved: 0,
        colorIndex: goals.length % 5,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (cleanPct > 0) {
        batch.update(doc(db, 'users', uid), {
          distribution: [
            ...profile.distribution,
            { name: cleanName, percent: cleanPct },
          ].slice(0, 20),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        pushToast(`Objectivo "${cleanName}" criado.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/goals/${goalId}`);
      }
    },
    [uid, profile, freePercent, goals.length, pushToast]
  );

  const withdrawFromGoal = useCallback(
    async (goal: Goal, amount: number, reason: string) => {
      if (!uid) return;
      const cleanAmt = Math.round(amount * 100) / 100;
      const txId = makeId('wd_');
      const batch = writeBatch(db);
      batch.update(doc(db, `users/${uid}/goals`, goal.id), {
        saved: Math.max(0, Math.round((goal.saved - cleanAmt) * 100) / 100),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, `users/${uid}/transactions`, txId), {
        ownerId: uid,
        type: 'wd',
        name: (reason.trim() || `Levantamento · ${goal.name}`).slice(0, 120),
        category: 'Levantamento',
        amount: cleanAmt,
        date: getTodayIso(),
        toBalance: cleanAmt,
        goalId: goal.id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        pushToast(`${formatKz(cleanAmt)} devolvidos ao saldo da conta.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/goals/${goal.id}`);
      }
    },
    [uid, pushToast]
  );

  const updateGoal = useCallback(
    async (goalId: string, name: string, target: number) => {
      if (!uid || !profile) return;
      const oldGoal = goals.find((g) => g.id === goalId);
      const cleanName = name.trim().slice(0, 80);
      const cleanTarget = Math.round(target * 100) / 100;

      const batch = writeBatch(db);
      batch.update(doc(db, `users/${uid}/goals`, goalId), {
        name: cleanName,
        target: cleanTarget,
        updatedAt: serverTimestamp(),
      });
      if (oldGoal && oldGoal.name !== cleanName) {
        const nextDist = profile.distribution.map((d) =>
          d.name === oldGoal.name ? { ...d, name: cleanName } : d
        );
        batch.update(doc(db, 'users', uid), {
          distribution: nextDist,
          updatedAt: serverTimestamp(),
        });
      }
      try {
        await batch.commit();
        pushToast('Objectivo atualizado.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/goals/${goalId}`);
      }
    },
    [uid, profile, goals, pushToast]
  );

  const deleteGoal = useCallback(
    async (goal: Goal) => {
      if (!uid || !profile) return;
      const batch = writeBatch(db);
      batch.delete(doc(db, `users/${uid}/goals`, goal.id));
      batch.update(doc(db, 'users', uid), {
        baseBalance: Math.round((profile.baseBalance + goal.saved) * 100) / 100,
        distribution: profile.distribution.filter((d) => d.name !== goal.name),
        updatedAt: serverTimestamp(),
      });
      try {
        await batch.commit();
        pushToast(
          `Objectivo "${goal.name}" apagado. ${formatKz(goal.saved)} voltaram ao saldo.`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/goals/${goal.id}`);
      }
    },
    [uid, profile, pushToast]
  );

  // Bills CRUD
  const createBill = useCallback(
    async (name: string, amount: number, day: number, category: string) => {
      if (!uid) return;
      const billId = makeId('b_');
      try {
        await setDoc(doc(db, `users/${uid}/bills`, billId), {
          ownerId: uid,
          name: name.trim().slice(0, 80),
          amount: Math.round(amount * 100) / 100,
          day: Math.max(1, Math.min(31, Math.round(day))),
          category: category.trim().slice(0, 60) || 'Outros',
          paidMonths: {},
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushToast('Conta fixa adicionada.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/bills/${billId}`);
      }
    },
    [uid, pushToast]
  );

  const togglePayBill = useCallback(
    async (bill: Bill) => {
      if (!uid) return;
      const ym = getCurrentYm();
      const isPaid = Boolean(bill.paidMonths?.[ym]);
      const refKey = `${bill.id}${ym}`;
      const batch = writeBatch(db);
      const billRef = doc(db, `users/${uid}/bills`, bill.id);

      if (isPaid) {
        batch.update(billRef, {
          [`paidMonths.${ym}`]: deleteField(),
          updatedAt: serverTimestamp(),
        });
        const linked = transactions.filter((t) => t.billRef === refKey);
        for (const t of linked) {
          batch.delete(doc(db, `users/${uid}/transactions`, t.id));
        }
      } else {
        const txId = makeId('bp_');
        batch.update(billRef, {
          [`paidMonths.${ym}`]: true,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, `users/${uid}/transactions`, txId), {
          ownerId: uid,
          type: 'out',
          name: bill.name.slice(0, 120),
          category: bill.category.slice(0, 60),
          amount: bill.amount,
          date: getTodayIso(),
          toBalance: -bill.amount,
          billRef: refKey,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        pushToast(
          isPaid
            ? `Pagamento de "${bill.name}" desfeito.`
            : `"${bill.name}" marcada como paga.`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/bills/${bill.id}`);
      }
    },
    [uid, transactions, pushToast]
  );

  const deleteBill = useCallback(
    async (billId: string) => {
      if (!uid) return;
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, `users/${uid}/bills`, billId));
        await batch.commit();
        pushToast('Conta fixa removida.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/bills/${billId}`);
      }
    },
    [uid, pushToast]
  );

  // Explicit sample data loader / resetter
  const loadSampleData = useCallback(async () => {
    if (!uid) return;
    const sample = buildSampleDataset();
    try {
      const batch = writeBatch(db);

      // Delete existing subcollection docs
      const [txSnap, gSnap, bSnap] = await Promise.all([
        getDocs(query(collection(db, `users/${uid}/transactions`), where('ownerId', '==', uid), limit(250))),
        getDocs(query(collection(db, `users/${uid}/goals`), where('ownerId', '==', uid), limit(50))),
        getDocs(query(collection(db, `users/${uid}/bills`), where('ownerId', '==', uid), limit(60))),
      ]);

      txSnap.docs.forEach((d) => batch.delete(d.ref));
      gSnap.docs.forEach((d) => batch.delete(d.ref));
      bSnap.docs.forEach((d) => batch.delete(d.ref));

      batch.update(doc(db, 'users', uid), {
        baseBalance: sample.baseBalance,
        investmentSaved: sample.investmentSaved,
        distribution: sample.distribution,
        seeded: true,
        lastSweepMonth: '',
        updatedAt: serverTimestamp(),
      });

      for (const g of sample.goals) {
        batch.set(doc(db, `users/${uid}/goals`, g.id), {
          ownerId: uid,
          name: g.name,
          target: g.target,
          saved: g.saved,
          colorIndex: g.colorIndex,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const b of sample.bills) {
        batch.set(doc(db, `users/${uid}/bills`, b.id), {
          ownerId: uid,
          name: b.name,
          amount: b.amount,
          day: b.day,
          category: b.category,
          paidMonths: b.paidMonths,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const t of sample.transactions) {
        const payload: Record<string, unknown> = {
          ownerId: uid,
          type: t.type,
          name: t.name,
          category: t.category,
          amount: t.amount,
          date: t.date,
          toBalance: t.toBalance,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (t.parts) payload.parts = t.parts;
        if (t.investmentPart) payload.investmentPart = t.investmentPart;
        batch.set(doc(db, `users/${uid}/transactions`, t.id), payload);
      }

      await batch.commit();
      pushToast('Dados de exemplo carregados.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  }, [uid, pushToast]);

  const clearAllData = useCallback(
    async (keepStructure = false) => {
      if (!uid || !profile) return;
      try {
        const batch = writeBatch(db);
        const [txSnap, gSnap, bSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, `users/${uid}/transactions`),
              where('ownerId', '==', uid),
              limit(250)
            )
          ),
          getDocs(
            query(
              collection(db, `users/${uid}/goals`),
              where('ownerId', '==', uid),
              limit(50)
            )
          ),
          getDocs(
            query(
              collection(db, `users/${uid}/bills`),
              where('ownerId', '==', uid),
              limit(60)
            )
          ),
        ]);

        txSnap.docs.forEach((d) => batch.delete(d.ref));

        if (keepStructure) {
          gSnap.docs.forEach((d) =>
            batch.update(d.ref, {
              saved: 0,
              updatedAt: serverTimestamp(),
            })
          );
          bSnap.docs.forEach((d) =>
            batch.update(d.ref, {
              paidMonths: {},
              updatedAt: serverTimestamp(),
            })
          );
        } else {
          gSnap.docs.forEach((d) => batch.delete(d.ref));
          bSnap.docs.forEach((d) => batch.delete(d.ref));
        }

        batch.update(doc(db, 'users', uid), {
          baseBalance: 0,
          investmentSaved: 0,
          distribution: keepStructure
            ? profile.distribution
            : [{ name: 'Investimento', percent: 15 }],
          seeded: true,
          lastSweepMonth: '',
          updatedAt: serverTimestamp(),
        });

        await batch.commit();
        pushToast(
          keepStructure
            ? 'Saldos e movimentos zerados. Objectivos e contas mantidos.'
            : 'Todos os dados foram zerados. Conta pronta para começar do zero.'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    },
    [uid, profile, pushToast]
  );

  const value: FinanceContextValue = {
    user,
    authReady,
    dataLoading,
    profile,
    transactions,
    sortedTransactions,
    goals,
    bills,
    balance,
    freePercent,
    unpaidBillsCurrentMonth,
    emergencyGoal,
    suggestedSweep,
    sweepBannerVisible,
    dismissSweepBanner,
    pinLocked,
    toasts,
    dismissToast,
    pushToast,
    signInGoogle,
    signInApple,
    signInEmail,
    registerEmail,
    resetPassword,
    logout,
    verifyPin,
    lockNow,
    setTheme,
    fontScale,
    setFontScale,
    increaseFontScale,
    decreaseFontScale,
    toggleHideBalance,
    saveRates,
    updatePin,
    toggleSweep,
    executeSweep,
    saveProfileAndDistribution,
    addTransaction,
    editTransaction,
    deleteTransaction,
    createGoal,
    withdrawFromGoal,
    updateGoal,
    deleteGoal,
    createBill,
    togglePayBill,
    deleteBill,
    loadSampleData,
    clearAllData,
  };

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance deve ser usado dentro de FinanceProvider');
  }
  return ctx;
}
