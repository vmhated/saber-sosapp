import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Search,
  Loader2,
  Download,
  List,
  AlertTriangle,
  RefreshCw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface PdfViewerProps {
  url: string;
  currentPage?: number;
  onPageChange?: (page: number) => void;
  onLoadSuccess?: (totalPages: number) => void;
  onLoadError?: () => void;
  allowDownload?: boolean;
  downloadFileName?: string;
}

export const PdfViewer = React.memo(function PdfViewer({
  url,
  currentPage = 1,
  onPageChange,
  onLoadSuccess,
  onLoadError,
  allowDownload = true,
  downloadFileName = "material.pdf",
}: PdfViewerProps) {
  const handlePageChange = (page: number) => {
    if (onPageChange) onPageChange(page);
  };
  const [pdfjsLoaded, setPdfjsLoaded] = useState(false);
  const [pdf, setPdf] = useState<any>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [scale, setScale] = useState<number>(1.0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // UI states
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSidebar, setShowSidebar] = useState<boolean>(() => {
    if (typeof window !== "undefined") return window.innerWidth >= 768;
    return true;
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{ page: number; text: string }[]>([]);
  const [currentSearchIdx, setCurrentSearchIdx] = useState(-1);
  const [pageInputValue, setPageInputValue] = useState(currentPage.toString());

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<any>(null);

  const onLoadSuccessRef = useRef(onLoadSuccess);
  const onLoadErrorRef = useRef(onLoadError);

  useEffect(() => {
    onLoadSuccessRef.current = onLoadSuccess;
  }, [onLoadSuccess]);

  useEffect(() => {
    onLoadErrorRef.current = onLoadError;
  }, [onLoadError]);

  // Dynamic script loader for PDF.js
  useEffect(() => {
    if (typeof window === "undefined") return;

    if ((window as any).pdfjsLib) {
      setPdfjsLoaded(true);
      return;
    }

    const pdfjsCdnUrl = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    const onScriptLoad = () => {
      const pdfjsLib = (window as any).pdfjsLib;
      if (pdfjsLib) {
        pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        setPdfjsLoaded(true);
      }
    };
    const onScriptError = () => {
      setError("Falha ao inicializar o visualizador de PDF (erro de rede CDN).");
      setLoading(false);
      if (onLoadErrorRef.current) onLoadErrorRef.current();
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${pdfjsCdnUrl}"]`,
    );
    if (existingScript) {
      existingScript.addEventListener("load", onScriptLoad);
      existingScript.addEventListener("error", onScriptError);
      return () => {
        existingScript.removeEventListener("load", onScriptLoad);
        existingScript.removeEventListener("error", onScriptError);
      };
    }

    const script = document.createElement("script");
    script.src = pdfjsCdnUrl;
    script.async = true;
    script.addEventListener("load", onScriptLoad);
    script.addEventListener("error", onScriptError);
    document.body.appendChild(script);
    return () => {
      script.removeEventListener("load", onScriptLoad);
      script.removeEventListener("error", onScriptError);
    };
  }, []);

  // Document loader
  useEffect(() => {
    if (!pdfjsLoaded || !url) return;

    let active = true;
    setLoading(true);
    setError(null);

    const fetchPdf = async () => {
      try {
        const pdfjsLib = (window as any).pdfjsLib;
        const loadingTask = pdfjsLib.getDocument(url);
        const pdfDoc = await loadingTask.promise;

        if (!active) return;
        setPdf(pdfDoc);
        setNumPages(pdfDoc.numPages);
        if (onLoadSuccessRef.current) onLoadSuccessRef.current(pdfDoc.numPages);
        setLoading(false);
      } catch (err: any) {
        console.error("PDF.js loading error:", err);
        if (active) {
          setError(
            "Não foi possível carregar este material. O arquivo pode estar corrompido ou inacessível.",
          );
          setLoading(false);
          if (onLoadErrorRef.current) onLoadErrorRef.current();
        }
      }
    };

    fetchPdf();

    return () => {
      active = false;
    };
  }, [pdfjsLoaded, url]);

  // Page renderer
  const renderPage = useCallback(
    async (pageNum: number, currentScale: number) => {
      if (!pdf || !canvasRef.current) return;

      try {
        // Cancel previous render task if active
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }

        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: currentScale });
        const canvas = canvasRef.current;
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) return;

        const dpr = window.devicePixelRatio || 1;
        canvas.width = viewport.width * dpr;
        canvas.height = viewport.height * dpr;
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        context.scale(dpr, dpr);

        // Render background page color (white)
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, viewport.width, viewport.height);

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };

        const renderTask = page.render(renderContext);
        renderTaskRef.current = renderTask;
        await renderTask.promise;
        renderTaskRef.current = null;
      } catch (err: any) {
        if (err.name !== "RenderingCancelledException") {
          console.error("Page render error:", err);
        }
      }
    },
    [pdf],
  );

  // Re-render page when currentPage or scale changes
  useEffect(() => {
    if (pdf && currentPage >= 1 && currentPage <= numPages) {
      renderPage(currentPage, scale);
      setPageInputValue(currentPage.toString());
    }
  }, [pdf, currentPage, scale, numPages, renderPage]);

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const changePage = (page: number) => {
    if (onPageChange) {
      onPageChange(page);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      changePage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < numPages) {
      changePage(currentPage + 1);
    }
  };

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(pageInputValue);
    if (!isNaN(val) && val >= 1 && val <= numPages) {
      changePage(val);
    } else {
      setPageInputValue(currentPage.toString());
    }
  };

  const zoomIn = () => {
    setScale((prev) => Math.min(prev + 0.2, 3.0));
  };

  const zoomOut = () => {
    setScale((prev) => Math.max(prev - 0.2, 0.4));
  };

  const fitToWidth = useCallback(() => {
    if (!pdf || !canvasRef.current || !containerRef.current) return;
    pdf.getPage(currentPage).then((page: any) => {
      const unscaledViewport = page.getViewport({ scale: 1 });
      const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
      const scrollbarWidth = 8;
      const sidebarWidth = showSidebar && !isMobile ? 180 : 0;
      const padding = isMobile ? 16 : 40;
      const availableWidth =
        containerRef.current!.clientWidth - sidebarWidth - scrollbarWidth - padding;
      if (availableWidth > 50 && unscaledViewport.width > 0) {
        const newScale = availableWidth / unscaledViewport.width;
        setScale(Number(Math.min(Math.max(newScale, 0.35), 2.5).toFixed(2)));
      }
    });
  }, [pdf, currentPage, showSidebar]);

  const hasAutoFittedRef = useRef(false);

  // Auto-fit once on initial load (avoid overriding manual zoom on page changes)
  useEffect(() => {
    hasAutoFittedRef.current = false;
  }, [pdf]);

  useEffect(() => {
    if (pdf && numPages > 0 && !hasAutoFittedRef.current) {
      hasAutoFittedRef.current = true;
      fitToWidth();
    }
  }, [pdf, numPages, fitToWidth]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => {
        toast.error("Não foi possível ativar tela cheia.");
      });
    } else {
      document.exitFullscreen();
    }
  };

  // Search inside PDF pages
  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryIsValid(searchQuery)) {
      setSearchResults([]);
      setCurrentSearchIdx(-1);
      return;
    }

    setLoading(true);
    const results: { page: number; text: string }[] = [];
    const query = searchQuery.toLowerCase().trim();

    try {
      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const textItems = textContent.items.map((item: any) => item.str).join(" ");
        if (textItems.toLowerCase().includes(query)) {
          results.push({ page: i, text: textItems });
        }
      }
      setSearchResults(results);
      if (results.length > 0) {
        setCurrentSearchIdx(0);
        changePage(results[0].page);
        toast.success(`${results.length} correspondência(s) encontrada(s).`);
      } else {
        setCurrentSearchIdx(-1);
        toast.error("Nenhum resultado encontrado.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Erro ao realizar a busca.");
    } finally {
      setLoading(false);
    }
  };

  const queryIsValid = (str: string) => {
    return str && str.trim().length >= 2;
  };

  const handleNextSearchMatch = () => {
    if (searchResults.length === 0) return;
    const nextIdx = (currentSearchIdx + 1) % searchResults.length;
    setCurrentSearchIdx(nextIdx);
    changePage(searchResults[nextIdx].page);
  };

  const handlePrevSearchMatch = () => {
    if (searchResults.length === 0) return;
    const prevIdx = (currentSearchIdx - 1 + searchResults.length) % searchResults.length;
    setCurrentSearchIdx(prevIdx);
    changePage(searchResults[prevIdx].page);
  };

  const handleDownload = () => {
    if (!url) return;
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.download = downloadFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Keyboard navigation listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement as HTMLElement | null;
      if (
        active?.tagName === "INPUT" ||
        active?.tagName === "TEXTAREA" ||
        active?.tagName === "SELECT" ||
        active?.isContentEditable
      ) {
        return;
      }
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        handleNextPage();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        handlePrevPage();
      } else if (e.key === "Home") {
        changePage(1);
      } else if (e.key === "End") {
        changePage(numPages);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [currentPage, numPages]);

  if (loading && !pdf) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 p-8 border border-border rounded-2xl bg-muted/10">
        <Loader2 className="animate-spin size-8 text-primary" />
        <p className="text-sm font-semibold text-muted-foreground animate-pulse">
          Carregando visualizador de documentos...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] gap-4 p-8 border border-destructive/20 rounded-2xl bg-destructive/5 text-center">
        <AlertTriangle className="size-10 text-destructive" />
        <div>
          <h4 className="font-extrabold text-destructive text-base">Falha ao abrir arquivo</h4>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">{error}</p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
            className="rounded-full"
          >
            <RefreshCw className="size-3.5 mr-1.5" /> Recarregar Página
          </Button>
          {allowDownload && (
            <Button size="sm" onClick={handleDownload} className="rounded-full bg-primary">
              <Download className="size-3.5 mr-1.5" /> Baixar PDF
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`flex flex-col border border-border bg-stone-900 rounded-2xl overflow-hidden shadow-2xl relative select-none ${isFullscreen ? "fixed inset-0 z-[9999] rounded-none" : "w-full min-h-[460px] sm:min-h-[550px]"}`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap gap-2 items-center justify-between bg-black/90 text-white px-3 sm:px-4 py-2.5 sm:py-3 border-b border-white/10 z-10">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Button
            variant="ghost"
            size="icon"
            className={`text-white hover:bg-white/10 rounded-full h-7 w-7 sm:h-8 sm:w-8 ${showSidebar ? "bg-white/15" : ""}`}
            onClick={() => setShowSidebar((prev) => !prev)}
            title="Sumário/Miniaturas"
          >
            <List className="size-4 sm:size-4.5" />
          </Button>

          <div className="h-4 w-px bg-white/20" />

          {/* Page nav */}
          <div className="flex items-center gap-0.5 sm:gap-1">
            <Button
              variant="ghost"
              size="icon"
              disabled={currentPage <= 1}
              onClick={handlePrevPage}
              className="text-white hover:bg-white/10 disabled:opacity-30 rounded-full h-7 w-7 sm:h-8 sm:w-8"
            >
              <ChevronLeft className="size-4 sm:size-5" />
            </Button>

            <form onSubmit={handlePageInputSubmit} className="flex items-center gap-1">
              <input
                type="text"
                value={pageInputValue}
                onChange={(e) => setPageInputValue(e.target.value)}
                className="w-8 sm:w-10 bg-white/15 border border-white/15 rounded text-center text-xs py-0.5 font-bold focus:outline-none focus:border-primary text-white"
              />
              <span className="text-[11px] sm:text-xs text-white/60">/ {numPages}</span>
            </form>

            <Button
              variant="ghost"
              size="icon"
              disabled={currentPage >= numPages}
              onClick={handleNextPage}
              className="text-white hover:bg-white/10 disabled:opacity-30 rounded-full h-7 w-7 sm:h-8 sm:w-8"
            >
              <ChevronRight className="size-4 sm:size-5" />
            </Button>
          </div>
        </div>

        {/* Center zoom controls */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={zoomOut}
            className="text-white hover:bg-white/10 rounded-full h-7 w-7 sm:h-8 sm:w-8"
            title="Afastar"
          >
            <ZoomOut className="size-3.5 sm:size-4.5" />
          </Button>
          <span className="text-[11px] sm:text-xs font-bold w-10 sm:w-12 text-center text-white/80 font-mono">
            {Math.round(scale * 100)}%
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={zoomIn}
            className="text-white hover:bg-white/10 rounded-full h-7 w-7 sm:h-8 sm:w-8"
            title="Aproximar"
          >
            <ZoomIn className="size-3.5 sm:size-4.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={fitToWidth}
            className="text-[11px] sm:text-xs text-white/70 hover:bg-white/10 hover:text-white rounded-full px-2 sm:px-2.5 h-6 sm:h-7 ml-0.5 font-bold"
          >
            Ajustar
          </Button>
        </div>

        {/* Right utility buttons */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Search trigger */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSearchOpen((prev) => !prev)}
            className={`rounded-full h-7 w-7 sm:h-8 sm:w-8 text-white hover:bg-white/10 ${searchOpen ? "bg-primary text-white hover:bg-primary/95" : ""}`}
            title="Pesquisar no texto"
          >
            <Search className="size-3.5 sm:size-4.5" />
          </Button>

          {allowDownload && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDownload}
              className="text-white hover:bg-white/10 rounded-full h-7 w-7 sm:h-8 sm:w-8"
              title="Baixar PDF"
            >
              <Download className="size-3.5 sm:size-4.5" />
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleFullscreen}
            className="text-white hover:bg-white/10 rounded-full h-7 w-7 sm:h-8 sm:w-8"
            title={isFullscreen ? "Sair da Tela Cheia" : "Tela Cheia"}
          >
            {isFullscreen ? (
              <Minimize2 className="size-3.5 sm:size-4.5" />
            ) : (
              <Maximize2 className="size-3.5 sm:size-4.5" />
            )}
          </Button>
        </div>
      </div>

      {/* Floating Search Toolbar */}
      {searchOpen && (
        <div className="absolute top-12 sm:top-14 left-2 right-2 sm:left-auto sm:right-4 bg-black/95 border border-white/15 p-2.5 sm:p-3 rounded-xl shadow-2xl flex items-center gap-2 z-30 text-white max-w-full sm:max-w-md animate-in fade-in slide-in-from-top-2 duration-200">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 flex-1 min-w-0">
            <Search className="size-3.5 text-white/50 shrink-0" />
            <Input
              type="text"
              placeholder="Pesquisar no PDF..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-7 sm:h-8 bg-white/10 border-white/10 text-white rounded-lg focus-visible:ring-primary focus-visible:border-primary text-xs"
            />
            <Button
              type="submit"
              size="sm"
              className="bg-[#E53935] hover:bg-[#E53935]/90 rounded-lg h-7 sm:h-8 text-xs font-bold px-3 shrink-0"
            >
              Buscar
            </Button>
          </form>

          {searchResults.length > 0 && (
            <div className="flex items-center gap-1 pl-1.5 border-l border-white/20 text-xs text-white/80 font-semibold shrink-0">
              <span className="text-[11px]">
                {currentSearchIdx + 1}/{searchResults.length}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePrevSearchMatch}
                className="h-6 w-6 text-white hover:bg-white/10 rounded-full"
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleNextSearchMatch}
                className="h-6 w-6 text-white hover:bg-white/10 rounded-full"
              >
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setSearchOpen(false);
              setSearchQuery("");
              setSearchResults([]);
              setCurrentSearchIdx(-1);
            }}
            className="h-6 w-6 text-white/60 hover:text-white hover:bg-white/10 rounded-full shrink-0"
          >
            <X className="size-4" />
          </Button>
        </div>
      )}

      {/* Viewer Main Body */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar thumbnails (Desktop: regular panel / Mobile: overlay drawer) */}
        {showSidebar && pdf && (
          <>
            {/* Mobile Backdrop */}
            <div
              className="md:hidden absolute inset-0 bg-black/60 z-20 backdrop-blur-xs"
              onClick={() => setShowSidebar(false)}
            />
            <div className="absolute md:relative inset-y-0 left-0 z-20 w-[190px] bg-stone-950 md:bg-black/45 border-r border-white/10 overflow-y-auto p-4 space-y-4 shrink-0 shadow-2xl md:shadow-none animate-in slide-in-from-left-4 duration-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest">
                  Páginas ({numPages})
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowSidebar(false)}
                  className="md:hidden size-6 text-white/60 hover:text-white"
                >
                  <X className="size-3.5" />
                </Button>
              </div>
              {Array.from({ length: numPages }).map((_, idx) => (
                <PdfThumbnail
                  key={idx + 1}
                  pdf={pdf}
                  pageNumber={idx + 1}
                  active={currentPage === idx + 1}
                  onClick={() => {
                    changePage(idx + 1);
                    if (typeof window !== "undefined" && window.innerWidth < 768) {
                      setShowSidebar(false);
                    }
                  }}
                />
              ))}
            </div>
          </>
        )}

        {/* PDF Canvas display wrapper */}
        <div className="flex-1 overflow-auto bg-stone-800 flex justify-center items-start p-2 sm:p-6 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-stone-900 w-full">
          <div className="shadow-2xl bg-white border border-stone-700/50 rounded-lg overflow-hidden transition-all duration-300 relative max-w-full">
            <canvas ref={canvasRef} className="block select-text max-w-full h-auto" />
          </div>
        </div>
      </div>
    </div>
  );
});

// ----------------------------------------------------
// THUMBNAIL RENDERER HELPER COMPONENT (LAZY)
// ----------------------------------------------------
function PdfThumbnail({
  pdf,
  pageNumber,
  active,
  onClick,
}: {
  pdf: any;
  pageNumber: number;
  active: boolean;
  onClick: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    const renderThumb = async () => {
      try {
        const page = await pdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 0.15 });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, viewport.width, viewport.height);

        await page.render({ canvasContext: context, viewport }).promise;
        if (isCurrent) setRendered(true);
      } catch (err) {
        console.error("Thumbnail error:", err);
      }
    };

    renderThumb();

    return () => {
      isCurrent = false;
    };
  }, [pdf, pageNumber]);

  return (
    <div
      onClick={onClick}
      className={`cursor-pointer p-2 rounded-xl transition-all border flex flex-col items-center justify-center gap-1.5 ${active ? "bg-[#E53935]/10 border-[#E53935] text-white" : "bg-white/5 border-transparent text-white/50 hover:bg-white/10 hover:text-white"}`}
    >
      <div className="relative border border-white/10 shadow bg-white rounded overflow-hidden">
        {!rendered && (
          <div className="absolute inset-0 flex items-center justify-center bg-stone-900 w-[60px] h-[80px]">
            <Loader2 className="animate-spin size-3.5 text-white/30" />
          </div>
        )}
        <canvas
          ref={canvasRef}
          className={`block max-w-[70px] ${rendered ? "opacity-100" : "opacity-0"}`}
        />
      </div>
      <span className="text-[10px] font-bold">{pageNumber}</span>
    </div>
  );
}
