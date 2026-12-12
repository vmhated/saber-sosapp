import { useEffect, useState, createContext, useContext } from "react";
import { toast } from "sonner";
import { Download, WifiOff, Wifi, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { LogoMark } from "@/components/LogoMark";
import { Button } from "@/components/ui/button";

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
            className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 rounded-2xl border border-border bg-card p-4 shadow-xl sm:left-auto sm:right-5 sm:max-w-sm lg:bottom-5"
          >
            <div className="flex items-start justify-between gap-3">
              <LogoMark className="mt-0.5 h-8 w-10 shrink-0 text-primary" />
              <div className="flex-1">
                <h4 className="font-bold text-foreground">Instale o S.O.S Saber</h4>
                <p className="mt-0.5 text-sm leading-snug text-muted-foreground">
                  Acesse os protocolos de emergência mesmo sem internet.
                </p>
              </div>
              <button
                onClick={() => setShowBanner(false)}
                aria-label="Fechar"
                className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3.5 flex items-center gap-2">
              <Button onClick={installPwa} className="flex-1">
                <Download /> Instalar
              </Button>
              <Button variant="ghost" onClick={() => setShowBanner(false)}>
                Depois
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </PwaContext.Provider>
  );
}
