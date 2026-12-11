import { useEffect, useState, createContext, useContext } from "react";
import { toast } from "sonner";
import { Download, WifiOff, Wifi, Sparkles, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaContextType {
  isInstallable: boolean;
  isOffline: boolean;
  installPwa: () => void;
}

const PwaContext = createContext<PwaContextType>({
  isInstallable: false,
  isOffline: false,
  installPwa: () => {},
});

export const usePwa = () => useContext(PwaContext);

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    // 1. Registro do Service Worker
    const registerSw = () => {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          console.log("[PWA] ServiceWorker registrado com sucesso no escopo:", reg.scope);
        })
        .catch((err) => {
          console.warn("[PWA] Falha ao registrar ServiceWorker:", err);
        });
    };

    let hasLoadListener = false;
    if (import.meta.env.DEV && "serviceWorker" in navigator) {
      // In development the SW would serve stale source modules after every edit.
      void navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((reg) => void reg.unregister()));
    } else if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      if (document.readyState === "complete") {
        registerSw();
      } else {
        hasLoadListener = true;
        window.addEventListener("load", registerSw);
      }
    }

    // 2. Monitoramento de Estado de Conexão (Online / Offline)
    const handleOnline = () => {
      setIsOffline(false);
      toast.success("Conexão reestabelecida!", {
        description: "Você está online novamente e sincronizado com o servidor.",
        icon: <Wifi className="w-5 h-5 text-emerald-500" />,
      });
    };

    const handleOffline = () => {
      setIsOffline(true);
      toast.warning("Modo Offline Ativo", {
        description:
          "A Biblioteca Inteligente e os Protocolos de Emergência continuam disponíveis sem internet!",
        duration: 7000,
        icon: <WifiOff className="w-5 h-5 text-amber-500" />,
      });
    };

    if (typeof window !== "undefined") {
      setIsOffline(!navigator.onLine);
      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);
    }

    // 3. Captura do Evento PWA Install Prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      setDeferredPrompt(promptEvent);
      setIsInstallable(true);
      setShowBanner(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      if (hasLoadListener) window.removeEventListener("load", registerSw);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const installPwa = async () => {
    if (!deferredPrompt) {
      toast.info("Instalação do App", {
        description: "No celular, abra o menu do navegador e selecione 'Adicionar à Tela Inicial'.",
      });
      return;
    }
    deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    if (choiceResult.outcome === "accepted") {
      toast.success("App Instalado!", {
        description: "O Saber S.O.S agora está disponível diretamente na sua tela inicial.",
      });
      setIsInstallable(false);
      setShowBanner(false);
    }
    setDeferredPrompt(null);
  };

  return (
    <PwaContext.Provider value={{ isInstallable, isOffline, installPwa }}>
      {children}

      {/* Alerta / Banner Flutuante de Instalação do PWA */}
      <AnimatePresence>
        {showBanner && isInstallable && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl bg-gradient-to-b from-card/95 to-card border border-primary/30 p-4 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                    App Saber S.O.S
                  </span>
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-500 border border-emerald-500/20">
                    Modo Offline
                  </span>
                </div>
                <h4 className="mt-0.5 text-sm font-bold text-foreground">
                  Instalar no seu dispositivo
                </h4>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  Acesse protocolos de emergência instantaneamente, mesmo sem conexão de internet.
                </p>
              </div>
              <button
                onClick={() => setShowBanner(false)}
                className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-muted/50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3.5 flex items-center gap-2">
              <button
                onClick={installPwa}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-md shadow-primary/20 hover:bg-primary/90 transition-all hover:scale-[1.02]"
              >
                <Download className="w-3.5 h-3.5" />
                Instalar Agora
              </button>
              <button
                onClick={() => setShowBanner(false)}
                className="rounded-xl border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50 transition-colors"
              >
                Depois
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </PwaContext.Provider>
  );
}
