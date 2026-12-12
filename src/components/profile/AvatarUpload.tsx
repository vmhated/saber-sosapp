import React, { useState, useRef } from "react";
import { Camera, Trash2, Upload, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvatarCropper } from "@/components/profile/AvatarCropper";
import { supabase } from "@/integrations/supabase/client";
import { saveProfile } from "@/lib/queries";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { initialsOf } from "@/lib/utils";

interface AvatarUploadProps {
  userId: string;
  currentAvatarUrl?: string | null;
  userName?: string | null;
  onAvatarUpdated?: (newUrl: string | null) => void;
}

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** Phone photos often pass 5 MB. Only the cropped copy is uploaded, so the original can be large. */
const MAX_FILE_SIZE = 25 * 1024 * 1024;

export function AvatarUpload({
  userId,
  currentAvatarUrl,
  userName,
  onAvatarUpdated,
}: AvatarUploadProps) {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [photo, setPhoto] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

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
      toast.error("Arquivo muito grande. O limite é de 25 MB.");
      return;
    }

    setPhoto(file);
  };

  const handleSaveCroppedImage = async (blob: Blob) => {
    if (!userId) return;
    setIsUploading(true);

    try {
      const extension = blob.type === "image/webp" ? "webp" : "jpg";
      const fileName = `${userId}/avatar-${Date.now()}.${extension}`;

      let publicUrl: string | null = null;

      // 1. Attempt upload to 'avatars' bucket
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, blob, {
          contentType: blob.type,
          upsert: true,
        });

      if (!uploadError && uploadData) {
        const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(uploadData.path);
        publicUrl = urlData.publicUrl;
      } else {
        // 2. Fallback to 'illustrations' bucket if avatars bucket is not created
        const { data: illusData, error: illusError } = await supabase.storage
          .from("illustrations")
          .upload(`avatars/${fileName}`, blob, {
            contentType: blob.type,
            upsert: true,
          });

        if (!illusError && illusData) {
          const { data: urlData } = supabase.storage
            .from("illustrations")
            .getPublicUrl(illusData.path);
          publicUrl = urlData.publicUrl;
        } else {
          // 3. Resilient fallback: Convert the compact 512x512 image to a data URI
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
      setPhoto(null);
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
  const initials = initialsOf(userName || "Aluno");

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
          aria-label="Alterar foto de perfil"
          className="absolute bottom-0 right-0 size-11 sm:bottom-1 sm:right-1 sm:size-9 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/90 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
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
          className="gap-1.5"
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
            className="min-w-11 text-destructive hover:bg-destructive/10 hover:text-destructive sm:min-w-9"
            title="Remover foto"
            aria-label="Remover foto"
          >
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>

      <AvatarCropper
        file={photo}
        saving={isUploading}
        onCancel={() => setPhoto(null)}
        onSave={handleSaveCroppedImage}
      />
    </div>
  );
}
