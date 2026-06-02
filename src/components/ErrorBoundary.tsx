import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Erro capturado pelo ErrorBoundary:", error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      const errorMsg = this.state.error?.message || '';
      const isTranslationError = errorMsg.includes('removeChild') || 
                                 errorMsg.includes('insertBefore') || 
                                 errorMsg.includes('child') ||
                                 errorMsg.includes('DOM');

      return (
        <div className="min-h-screen bg-[#070b13] flex flex-col items-center justify-center p-4 text-white font-sans">
          <div className="max-w-md w-full bg-[#0d1321] border border-slate-800 rounded-[28px] p-8 shadow-2xl space-y-6 text-center relative overflow-hidden">
            {/* Visual background ambient glow */}
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-full flex items-center justify-center mx-auto relative z-10 animate-pulse">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2 relative z-10">
              <h1 className="text-xl font-black tracking-tight text-white">Ops! Detectamos um Conflito</h1>
              
              {isTranslationError ? (
                <div className="space-y-4">
                  <p className="text-xs text-slate-300 leading-relaxed font-semibold">
                    Uma ferramenta de tradução automática do seu navegador (como o <span className="text-emerald-450 font-bold">Google Tradutor</span>) modificou os textos internos do React em tempo real, causando um travamento na interface.
                  </p>
                  
                  <div className="bg-[#070b13] border border-slate-800/85 rounded-2xl p-4 text-left space-y-2.5">
                    <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider block">Como solucionar:</span>
                    <ol className="text-[11px] text-slate-400 font-medium list-decimal pl-4 space-y-1.5">
                      <li>Clique no ícone de tradução na barra de endereços do seu navegador.</li>
                      <li>Selecione <span className="text-slate-300 font-bold">"Mostrar original"</span> ou desative a tradução para este site.</li>
                      <li>Clique no botão abaixo para recarregar com segurança.</li>
                    </ol>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 leading-relaxed font-medium">
                  Ocorreu uma instabilidade inesperada na interface ou na sincronização de dados. Recarregue a página para tentar restabelecer a conexão.
                </p>
              )}
            </div>

            {this.state.error && (
              <div className="bg-[#070b13] border border-slate-800/60 rounded-xl p-3.5 text-left font-mono text-[10px] text-rose-400/80 overflow-x-auto max-h-24">
                {this.state.error.toString()}
              </div>
            )}

            <button
              onClick={this.handleReset}
              className="w-full py-3 px-4 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] transition-all rounded-xl font-bold text-sm text-[#070b13] flex items-center justify-center gap-2 cursor-pointer shadow-[0_6px_20px_rgba(16,185,129,0.2)]"
            >
              <RefreshCw className="w-4 h-4 animate-spin-slow" />
              Recarregar Aplicação
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
