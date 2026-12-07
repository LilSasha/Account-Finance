import { useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Cloud,
  Eye,
  EyeOff,
  PieChart,
  ShieldCheck,
} from 'lucide-react';
import { BrandMark } from './BrandMark';

type AuthMode = 'login' | 'register' | 'reset';

interface AuthScreenProps {
  onGoogleSignIn: () => Promise<void>;
  onAppleSignIn: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailRegister: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
}

function mapFirebaseAuthError(err: unknown, providerLabel?: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code)
      : err instanceof Error
        ? err.message
        : '';

  if (code.includes('popup-closed-by-user')) {
    return 'A janela de início de sessão foi fechada antes de concluir.';
  }
  if (code.includes('popup-blocked')) {
    return 'O navegador bloqueou a janela de login. Permite pop-ups e tenta novamente.';
  }
  if (code.includes('operation-not-allowed')) {
    return `O método ${providerLabel || 'escolhido'} ainda não está ativado na consola do Firebase. Ativa-o em Authentication → Sign-in method.`;
  }
  if (
    code.includes('invalid-credential') ||
    code.includes('wrong-password') ||
    code.includes('user-not-found')
  ) {
    return 'E-mail ou palavra-passe incorrectos. Verifica e tenta novamente.';
  }
  if (code.includes('email-already-in-use')) {
    return 'Já existe uma conta registada com este e-mail.';
  }
  if (code.includes('weak-password')) {
    return 'A palavra-passe precisa de ter pelo menos 6 caracteres.';
  }
  if (code.includes('invalid-email')) {
    return 'Indica um endereço de e-mail válido.';
  }
  if (code.includes('too-many-requests')) {
    return 'Demasiadas tentativas seguidas. Aguarda alguns instantes e tenta novamente.';
  }
  if (code.includes('account-exists-with-different-credential')) {
    return 'Já existe uma conta com este e-mail usando outro método de entrada.';
  }
  return 'Não foi possível confirmar a sessão. Tenta entrar novamente.';
}

export function AuthScreen({
  onGoogleSignIn,
  onAppleSignIn,
  onEmailSignIn,
  onEmailRegister,
  onResetPassword,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [busyProvider, setBusyProvider] = useState<
    null | 'google' | 'apple' | 'email'
  >(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function switchMode(next: AuthMode) {
    setMode(next);
    setError('');
    setSuccess('');
  }

  async function handleGoogle() {
    setError('');
    setSuccess('');
    setBusyProvider('google');
    try {
      await onGoogleSignIn();
    } catch (err) {
      setError(mapFirebaseAuthError(err, 'Google'));
    } finally {
      setBusyProvider(null);
    }
  }

  async function handleApple() {
    setError('');
    setSuccess('');
    setBusyProvider('apple');
    try {
      await onAppleSignIn();
    } catch (err) {
      setError(mapFirebaseAuthError(err, 'Apple'));
    } finally {
      setBusyProvider(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanEmail = email.trim();
    if (!/\S+@\S+\.\S+/.test(cleanEmail)) {
      setError('Indica um endereço de e-mail válido.');
      return;
    }

    if (mode === 'reset') {
      setBusyProvider('email');
      try {
        await onResetPassword(cleanEmail);
        setSuccess(
          'Enviámos um link de recuperação para o teu e-mail. Verifica também a pasta de spam.'
        );
      } catch (err) {
        setError(mapFirebaseAuthError(err, 'E-mail'));
      } finally {
        setBusyProvider(null);
      }
      return;
    }

    if (password.length < 6) {
      setError('A palavra-passe precisa de ter pelo menos 6 caracteres.');
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Indica o teu nome completo.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As palavras-passe não coincidem.');
        return;
      }
    }

    setBusyProvider('email');
    try {
      if (mode === 'register') {
        await onEmailRegister(name.trim(), cleanEmail, password);
      } else {
        await onEmailSignIn(cleanEmail, password);
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err, 'E-mail e palavra-passe'));
    } finally {
      setBusyProvider(null);
    }
  }

  const disabled = busyProvider !== null;

  return (
    <div className="min-h-[100dvh] grid lg:grid-cols-2 bg-[#f8f7fc] dark:bg-[#0a0b10]">
      {/* Desktop Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#7c3aed] text-white p-12 xl:p-16 relative overflow-hidden">
        <div
          className="absolute -right-24 -bottom-24 w-96 h-96 rounded-full bg-white/10 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute right-24 top-20 w-44 h-44 rounded-full bg-[#f68b24]/25 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <BrandMark inverted size="lg" />
        </div>

        <div className="relative z-10 max-w-lg my-auto">
          <h1 className="text-4xl xl:text-[46px] font-bold leading-[1.12] tracking-tight mb-5 text-balance">
            O teu dinheiro,
            <br />
            sob controlo.
          </h1>
          <p className="text-base text-[#ebe2ff] leading-relaxed mb-10">
            Regista entradas e saídas em Kwanzas, divide automaticamente pelos
            teus objectivos de poupança e acompanha as contas fixas do mês.
          </p>

          <div className="grid grid-cols-2 gap-x-8 gap-y-5 text-sm text-white/95 border-t border-white/20 pt-8">
            <div className="flex items-start gap-3">
              <PieChart className="w-5 h-5 text-[#fed7aa] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Divisão automática</div>
                <div className="text-xs text-[#e3d6ff] mt-0.5">
                  Cada entrada alimenta as tuas metas.
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Cloud className="w-5 h-5 text-[#fed7aa] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Sincronizado na nuvem</div>
                <div className="text-xs text-[#e3d6ff] mt-0.5">
                  Acede no telemóvel ou no computador.
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ArrowLeftRight className="w-5 h-5 text-[#fed7aa] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Conversor Kz · USD · EUR</div>
                <div className="text-xs text-[#e3d6ff] mt-0.5">
                  Com as tuas taxas de referência.
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#fed7aa] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Privacidade com PIN</div>
                <div className="text-xs text-[#e3d6ff] mt-0.5">
                  Bloqueio rápido de 4 dígitos.
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#e3d6ff]">
          McAccount · Moeda principal: Kwanza (Kz)
        </p>
      </div>

      {/* Mobile-First Auth Container */}
      <div className="flex flex-col justify-center items-center px-5 py-8 sm:p-10">
        <div className="w-full max-w-[420px] sm:bg-white sm:dark:bg-[#16171f] sm:border sm:border-[#e4e2ee] sm:dark:border-[#262734] sm:rounded-3xl sm:p-8">
          <div className="mb-6 flex items-center justify-between text-[#111118] dark:text-white">
            <BrandMark size="md" />
            {mode !== 'login' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7c3aed] dark:text-[#a78bfa] min-h-[44px] px-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar
              </button>
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#111118] dark:text-white mb-1">
            {mode === 'login'
              ? 'Entrar na tua conta'
              : mode === 'register'
                ? 'Criar conta nova'
                : 'Recuperar palavra-passe'}
          </h1>
          <p className="text-sm text-[#646473] dark:text-[#9a9aae] mb-6">
            {mode === 'login'
              ? 'O teu dinheiro em Kwanzas, sempre contigo.'
              : mode === 'register'
                ? 'Começa a controlar entradas, saídas e objectivos.'
                : 'Indica o teu e-mail para receberes o link de reposição.'}
          </p>

          {mode !== 'reset' && (
            <>
              {/* Social Login Buttons */}
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => void handleGoogle()}
                  className="w-full min-h-[50px] px-4 rounded-2xl bg-white dark:bg-[#1c1d28] border border-[#dcd9e8] dark:border-[#323446] hover:bg-[#f3f2f8] dark:hover:bg-[#242634] active:scale-[0.99] text-[#111118] dark:text-white font-semibold text-sm flex items-center justify-center gap-3 transition-all cursor-pointer disabled:opacity-60"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-5 h-5 shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29a11.99 11.99 0 0 0 0 10.76l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  <span>
                    {busyProvider === 'google'
                      ? 'A abrir Google…'
                      : 'Continuar com Google'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => void handleApple()}
                  className="w-full min-h-[50px] px-4 rounded-2xl bg-[#11121c] hover:bg-[#1e2030] dark:bg-white dark:hover:bg-white/90 active:scale-[0.99] text-white dark:text-[#11121c] font-semibold text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-[18px] h-[18px] fill-current shrink-0 -mt-0.5"
                    aria-hidden="true"
                  >
                    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                  </svg>
                  <span>
                    {busyProvider === 'apple'
                      ? 'A abrir Apple…'
                      : 'Continuar com Apple'}
                  </span>
                </button>
              </div>

              {/* Divider */}
              <div className="flex items-center gap-3 my-6">
                <div className="h-px flex-1 bg-[#e4e2ee] dark:bg-[#262734]" />
                <span className="text-xs text-[#646473] dark:text-[#9a9aae] whitespace-nowrap">
                  ou usa o teu e-mail
                </span>
                <div className="h-px flex-1 bg-[#e4e2ee] dark:bg-[#262734]" />
              </div>
            </>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-sm font-medium text-[#111118] dark:text-[#f8f8fc] mb-1.5"
                >
                  Nome completo
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  placeholder="Manuel Francisco"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[48px] px-4 py-3 rounded-2xl border border-[#dcd9e8] dark:border-[#323446] focus:border-[#7c3aed] bg-white dark:bg-[#0f1017] text-sm"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-[#111118] dark:text-[#f8f8fc] mb-1.5"
              >
                E-mail
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="nome@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl border border-[#dcd9e8] dark:border-[#323446] focus:border-[#7c3aed] bg-white dark:bg-[#0f1017] text-sm"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-medium text-[#111118] dark:text-[#f8f8fc] mb-1.5"
                >
                  Palavra-passe
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      mode === 'register' ? 'new-password' : 'current-password'
                    }
                    placeholder={
                      mode === 'register'
                        ? 'Mínimo 6 caracteres'
                        : '••••••••'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[48px] pl-4 pr-12 py-3 rounded-2xl border border-[#dcd9e8] dark:border-[#323446] focus:border-[#7c3aed] bg-white dark:bg-[#0f1017] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword
                        ? 'Ocultar palavra-passe'
                        : 'Mostrar palavra-passe'
                    }
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl grid place-items-center text-[#646473] dark:text-[#9a9aae] hover:text-[#111118] dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-confirm"
                  className="block text-sm font-medium text-[#111118] dark:text-[#f8f8fc] mb-1.5"
                >
                  Confirmar palavra-passe
                </label>
                <input
                  id="auth-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Repete a palavra-passe"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full min-h-[48px] px-4 py-3 rounded-2xl border border-[#dcd9e8] dark:border-[#323446] focus:border-[#7c3aed] bg-white dark:bg-[#0f1017] text-sm"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-2xl bg-[#fbe4e4]/80 dark:bg-[#3b1a1c]/80 border border-[#f5bcbc] dark:border-[#7f1d1d] px-4 py-3 text-sm text-[#dc2626] dark:text-[#fca5a5] leading-snug"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="rounded-2xl bg-[#e0f5e8] dark:bg-[#12301d] border border-[#bbf7d0] dark:border-[#166534] px-4 py-3 text-sm text-[#16a34a] dark:text-[#86efac] leading-snug"
              >
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={disabled}
              className="w-full min-h-[50px] px-5 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm transition-all cursor-pointer"
            >
              {busyProvider === 'email'
                ? mode === 'register'
                  ? 'A criar conta…'
                  : mode === 'reset'
                    ? 'A enviar…'
                    : 'A entrar…'
                : mode === 'register'
                  ? 'Criar conta'
                  : mode === 'reset'
                    ? 'Enviar link de recuperação'
                    : 'Entrar'}
            </button>
          </form>

          {/* Secondary links matching reference */}
          {mode === 'login' && (
            <div className="mt-4 flex items-center justify-between gap-2 text-sm">
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-semibold text-[#7c3aed] dark:text-[#a78bfa] hover:underline py-2 cursor-pointer whitespace-nowrap"
              >
                Criar conta nova
              </button>
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="text-[#646473] dark:text-[#9a9aae] hover:text-[#111118] dark:hover:text-white py-2 cursor-pointer text-right"
              >
                Esqueci-me da palavra-passe
              </button>
            </div>
          )}

          {mode === 'register' && (
            <div className="mt-4 text-center text-sm text-[#646473] dark:text-[#9a9aae]">
              Já tens conta?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-semibold text-[#7c3aed] dark:text-[#a78bfa] hover:underline py-2 cursor-pointer"
              >
                Entrar
              </button>
            </div>
          )}

          <p className="mt-6 text-xs text-[#646473] dark:text-[#9a9aae] leading-relaxed">
            Ao continuares, os teus registos financeiros ficam privados e
            associados apenas à tua conta.
          </p>
        </div>
      </div>
    </div>
  );
}
