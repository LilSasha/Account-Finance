import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'Ocorreu um erro inesperado.';
    try {
      const parsed = JSON.parse(message);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.includes('Quota exceeded')) {
          message =
            'O limite diário de utilização da base de dados foi atingido. O limite é reposto automaticamente amanhã.';
        } else if (parsed.error.includes('Missing or insufficient permissions')) {
          message =
            'Sem permissão para concluir esta operação. Tenta terminar e iniciar sessão novamente.';
        } else {
          message = parsed.error;
        }
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#f3f2f8] dark:bg-[#0a0b10] text-[#111118] dark:text-[#f8f8fc]">
          <div className="max-w-md w-full bg-white dark:bg-[#16171f] border border-[#e4e2ee] dark:border-[#262734] rounded-3xl p-7 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#fbe4e4] dark:bg-[#3b1a1c] text-[#dc2626] dark:text-[#f87171] grid place-items-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold mb-2">Algo correu mal</h1>
            <p className="text-sm text-[#646473] dark:text-[#9a9aae] mb-6 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Recarregar aplicação
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
