"use client";

import { useMemo, useRef, useState } from "react";
import { Download, FileText, Loader2, Paperclip, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUserId } from "@/components/providers/profile-provider";
import { useToast } from "@/components/ui/Toast";
import type { ClientTaskFile } from "@/types/database";

export const CLIENT_FILES_BUCKET = "client-files";
const MAX_BYTES = 25 * 1024 * 1024;

export function formatBytes(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("es-AR", { maximumFractionDigits: 1 })} MB`;
}

/** Nombre seguro para la ruta en Storage (sin tildes, espacios ni barras). */
function safeName(name: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^A-Za-z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .slice(-120) || "archivo"
  );
}

/** Borra del almacenamiento los archivos indicados (al borrar una tarea o un cliente). */
export async function removeStoredFiles(paths: string[]) {
  if (paths.length === 0) return;
  await createClient().storage.from(CLIENT_FILES_BUCKET).remove(paths);
}

/** Adjuntos de una tarea: listar, subir, descargar y borrar. */
export function TaskFiles({
  taskId,
  clientId,
  files,
  onCreate,
  onRemove,
}: {
  taskId: string;
  clientId: string;
  files: ClientTaskFile[];
  onCreate: (values: {
    client_id: string;
    task_id: string;
    name: string;
    path: string;
    size: number;
    mime_type: string | null;
  }) => Promise<unknown>;
  onRemove: (id: string) => Promise<unknown>;
}) {
  const supabase = useMemo(() => createClient(), []);
  const userId = useUserId();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);

  async function upload(list: FileList | null) {
    if (!list || !userId) return;
    for (const file of Array.from(list)) {
      if (file.size > MAX_BYTES) {
        toast(`"${file.name}" pesa más de 25 MB`, "error");
        continue;
      }
      setUploading((n) => n + 1);
      const path = `${userId}/${taskId}/${Date.now()}-${safeName(file.name)}`;
      try {
        const { error } = await supabase.storage
          .from(CLIENT_FILES_BUCKET)
          .upload(path, file, {
            contentType: file.type || undefined,
            upsert: false,
          });
        if (error) throw error;
        try {
          await onCreate({
            client_id: clientId,
            task_id: taskId,
            name: file.name,
            path,
            size: file.size,
            mime_type: file.type || null,
          });
        } catch (rowError) {
          await supabase.storage.from(CLIENT_FILES_BUCKET).remove([path]);
          throw rowError;
        }
        toast(`"${file.name}" adjuntado`);
      } catch (error) {
        toast(
          error instanceof Error
            ? error.message
            : `No se pudo subir "${file.name}"`,
          "error",
        );
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  async function open(file: ClientTaskFile) {
    const { data, error } = await supabase.storage
      .from(CLIENT_FILES_BUCKET)
      .createSignedUrl(file.path, 60, { download: file.name });
    if (error || !data) {
      toast("No se pudo abrir el archivo", "error");
      return;
    }
    // La URL firmada fuerza la descarga, así que la página no se va.
    window.location.assign(data.signedUrl);
  }

  async function remove(file: ClientTaskFile) {
    if (!window.confirm(`¿Borrar el adjunto "${file.name}"?`)) return;
    try {
      const { error } = await supabase.storage
        .from(CLIENT_FILES_BUCKET)
        .remove([file.path]);
      if (error) throw error;
      await onRemove(file.id);
      toast("Adjunto borrado");
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "No se pudo borrar",
        "error",
      );
    }
  }

  return (
    <div className="space-y-2 rounded-2xl bg-sand-50 p-3 dark:bg-sand-800/50">
      {files.length > 0 ? (
        <ul className="space-y-1">
          {files.map((file) => (
            <li key={file.id} className="flex items-center gap-2 text-sm">
              <FileText
                className="h-4 w-4 shrink-0 text-sand-400"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => void open(file)}
                className="min-w-0 flex-1 truncate text-left font-semibold hover:underline"
              >
                {file.name}
              </button>
              <span className="tabular shrink-0 text-xs text-sand-500">
                {formatBytes(file.size)}
              </span>
              <button
                type="button"
                onClick={() => void open(file)}
                aria-label={`Descargar "${file.name}"`}
                className="rounded-full p-1.5 text-sand-400 hover:bg-white hover:text-sand-900 dark:hover:bg-sand-700"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => void remove(file)}
                aria-label={`Borrar "${file.name}"`}
                className="rounded-full p-1.5 text-sand-400 hover:bg-white hover:text-clay-600 dark:hover:bg-sand-700"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-sand-500">Sin adjuntos todavía.</p>
      )}
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-sand-700 shadow-card transition hover:bg-sand-100 focus-within:ring-4 focus-within:ring-brand-500/30 dark:bg-sand-900 dark:text-sand-200">
        {uploading > 0 ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {uploading > 0 ? "Subiendo…" : "Adjuntar archivo"}
        <input
          ref={inputRef}
          type="file"
          multiple
          className="sr-only"
          disabled={uploading > 0}
          onChange={(event) => void upload(event.target.files)}
        />
      </label>
      <span className="ml-2 text-[11px] text-sand-400">
        Hasta 25 MB por archivo
      </span>
    </div>
  );
}
