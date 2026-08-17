import React, { useState, useRef, useEffect } from "react";
import { Camera, Trash2, Upload, ZoomIn, ZoomOut, Check, X, Loader2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { saveProfile } from "@/lib/queries";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface AvatarUploadProps {
  userId: string;
  currentAvatarUrl?: string | null;
  userName?: string | null;
  onAvatarUpdated?: (newUrl: string | null) => void;
}

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const OUTPUT_SIZE = 512; // 512x512 px WebP

export function AvatarUpload({
  userId,
  currentAvatarUrl,
  userName,
  onAvatarUpdated
}: AvatarUploadProps) {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Crop Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedImageSrc, setSelectedImageSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isUploading, setIsUploading] = useState(false);

  const imageRef = useRef<HTMLImageElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so re-selecting same file works
    e.target.value = "";

    // 1. Validate MIME type
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      toast.error("Formato inválido. Use imagens PNG, JPEG ou WebP.");
      return;
    }

    // 2. Validate File Size
    if (file.size > MAX_FILE_SIZE) {
      toast.error("Arquivo muito grande. O limite máximo é de 5MB.");
      return;
    }

    // 3. Read image as data URL
    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;
      setSelectedImageSrc(src);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setModalOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({
        x: e.touches[0].clientX - pan.x,
        y: e.touches[0].clientY - pan.y
      });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    setPan({
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y
    });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Generate cropped 512x512 WebP canvas blob
  const generateCroppedBlob = async (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const image = imageRef.current;
      if (!image) {
        reject(new Error("Imagem não carregada."));
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Não foi possível criar o contexto 2D."));
        return;
      }

      // Fill background white
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

      // Save canvas state
      ctx.save();

      // Translate to center of output
      ctx.translate(OUTPUT_SIZE / 2, OUTPUT_SIZE / 2);

      // The viewport diameter in modal is 240px
      const viewportDiameter = 240;
      const scaleFactor = OUTPUT_SIZE / viewportDiameter;

      ctx.translate(pan.x * scaleFactor, pan.y * scaleFactor);
      ctx.scale(zoom * scaleFactor, zoom * scaleFactor);

      // Draw image centered
      const imgW = image.naturalWidth;
      const imgH = image.naturalHeight;

      // Fit image initially to cover the 240px circle
      const initialFitScale = Math.max(viewportDiameter / imgW, viewportDiameter / imgH);
      const drawW = imgW * initialFitScale;
      const drawH = imgH * initialFitScale;

      ctx.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Erro ao gerar arquivo WebP."));
        },
        "image/webp",
        0.9
      );
    });
  };

  const handleSaveCroppedImage = async () => {
    if (!userId) return;
    setIsUploading(true);

    try {
      const blob = await generateCroppedBlob();
      const fileName = `${userId}/avatar-${Date.now()}.webp`;

      let publicUrl: string | null = null;

      // 1. Attempt upload to 'avatars' bucket
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, blob, {
          contentType: "image/webp",
          upsert: true
        });

      if (!uploadError && uploadData) {
        const { data: urlData } = supabase.storage
          .from("avatars")
          .getPublicUrl(uploadData.path);
        publicUrl = urlData.publicUrl;
      } else {
        // 2. Fallback to 'illustrations' bucket if avatars bucket is not created
        const { data: illusData, error: illusError } = await supabase.storage
          .from("illustrations")
          .upload(`avatars/${fileName}`, blob, {
            contentType: "image/webp",
            upsert: true
          });

        if (!illusError && illusData) {
          const { data: urlData } = supabase.storage
            .from("illustrations")
            .getPublicUrl(illusData.path);
          publicUrl = urlData.publicUrl;
        } else {
          // 3. Resilient fallback: Convert compact 512x512 WebP to direct data URI
          publicUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(blob);
          });
        }
      }

      // Update user profile record with the resulting avatar URL
      await saveProfile(userId, { avatar_url: publicUrl });

      // Invalidate profile query in cache
      await qc.invalidateQueries({ queryKey: ["profile", userId] });

      if (onAvatarUpdated) onAvatarUpdated(publicUrl);
      toast.success("Foto de perfil atualizada com sucesso!");
      setModalOpen(false);
    } catch (err: any) {
      console.error("Avatar upload error:", err);
      toast.error(`Falha ao atualizar foto: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!userId || !currentAvatarUrl) return;
    if (!window.confirm("Deseja realmente remover sua foto de perfil?")) return;

    setIsUploading(true);
    try {
      await saveProfile(userId, { avatar_url: null });
      await qc.invalidateQueries({ queryKey: ["profile", userId] });
      if (onAvatarUpdated) onAvatarUpdated(null);
      toast.success("Foto de perfil removida com sucesso!");
    } catch (err: any) {
      toast.error(`Erro ao remover foto: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  // Fallback monogram for empty avatar
  const initials = (userName || "Aluno")
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Hidden native input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Main Avatar Presentation */}
      <div className="relative group">
        <div className="size-28 sm:size-32 rounded-full ring-4 ring-primary/20 p-1 bg-background overflow-hidden shadow-xl transition-all duration-300 group-hover:ring-primary/40">
          <div className="size-full rounded-full overflow-hidden bg-stone-900 flex items-center justify-center relative">
            {currentAvatarUrl ? (
              <img
                src={currentAvatarUrl}
                alt={`Foto de ${userName || "Aluno"}`}
                className="size-full object-cover object-center"
              />
            ) : (
              <div className="size-full flex items-center justify-center bg-gradient-to-br from-stone-800 to-stone-900 text-white font-extrabold text-2xl tracking-wider select-none">
                {initials || <User className="size-10 text-white/40" />}
              </div>
            )}
          </div>
        </div>

        {/* Quick action button on bottom right */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Alterar foto de perfil"
          className="absolute bottom-1 right-1 size-9 rounded-full bg-[#E53935] text-white shadow-lg flex items-center justify-center hover:bg-[#E53935]/90 hover:scale-105 transition-all focus:outline-none focus:ring-2 focus:ring-[#E53935] focus:ring-offset-2"
        >
          <Camera className="size-4.5" />
        </button>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="rounded-full text-xs font-semibold gap-1.5 h-8 px-3.5 border-border hover:border-primary/40 hover:bg-primary/5"
        >
          <Upload className="size-3.5" />
          {currentAvatarUrl ? "Substituir foto" : "Adicionar foto"}
        </Button>

        {currentAvatarUrl && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleRemoveAvatar}
            disabled={isUploading}
            className="rounded-full text-xs text-destructive hover:bg-destructive/10 hover:text-destructive h-8 px-2.5"
            title="Remover foto"
          >
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>

      {/* Interactive Crop & Preview Modal */}
      <Dialog open={modalOpen} onOpenChange={(open) => !isUploading && setModalOpen(open)}>
        <DialogContent className="max-w-md p-6 bg-card border-border rounded-3xl space-y-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Ajustar foto de perfil</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Arraste para reposicionar e ajuste o zoom para enquadrar seu rosto perfeitamente.
            </DialogDescription>
          </DialogHeader>

          {/* Interactive Canvas Viewport */}
          <div className="flex flex-col items-center justify-center py-2">
            <div
              className="relative size-60 rounded-2xl overflow-hidden bg-stone-950 border border-border shadow-inner cursor-grab active:cursor-grabbing select-none"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {/* Image element (invisible ref + transformed view) */}
              {selectedImageSrc && (
                <div
                  className="size-full flex items-center justify-center pointer-events-none"
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                    transformOrigin: "center center",
                    transition: isDragging ? "none" : "transform 0.1s ease-out"
                  }}
                >
                  <img
                    ref={imageRef}
                    src={selectedImageSrc}
                    alt="Preview"
                    className="max-w-none min-w-full min-h-full object-cover"
                    draggable={false}
                  />
                </div>
              )}

              {/* Circular framing guide overlay */}
              <div className="absolute inset-0 pointer-events-none rounded-full border-2 border-white/70 shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]" />
              
              {/* Subtle crosshair lines */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-30">
                <div className="w-full h-px bg-white" />
                <div className="h-full w-px bg-white absolute" />
              </div>
            </div>

            {/* Zoom Slider */}
            <div className="w-full max-w-xs flex items-center gap-3 mt-5 px-2">
              <ZoomOut className="size-4 text-muted-foreground" />
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
              />
              <ZoomIn className="size-4 text-muted-foreground" />
            </div>
          </div>

          <DialogFooter className="flex flex-row justify-end gap-2 pt-2 border-t border-border">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
              disabled={isUploading}
              className="rounded-full text-xs font-semibold px-4"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleSaveCroppedImage}
              disabled={isUploading}
              className="rounded-full text-xs font-bold bg-[#E53935] hover:bg-[#E53935]/90 text-white px-5 gap-1.5"
            >
              {isUploading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" /> Salvando...
                </>
              ) : (
                <>
                  <Check className="size-3.5" /> Salvar Foto
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
