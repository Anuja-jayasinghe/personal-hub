"use client";

import { useState, useTransition, type FormEvent } from "react";
import { prepareUpload } from "@/features/shared/upload-actions";
import type { UploadPurpose } from "@/lib/upload-rules";

export type UploadTarget = { purpose: UploadPurpose; ownerType: string; ownerId: string };

/** Browsers sometimes send an empty type for HEIC photos; fall back to the extension (as the server does). */
export function typeOf(file: File): string {
  if (file.type) return file.type;
  return /\.heic$/i.test(file.name) ? "image/heic" : "";
}

/** Shrinks browser-decodable photos before they enter private storage. PDFs and unsupported formats remain untouched. */
export async function optimizeImageUpload(file: File): Promise<{ file: File; mimeType: string }> {
  const sourceType = typeOf(file);
  if (!sourceType.startsWith("image/") || typeof createImageBitmap === "undefined") return { file, mimeType: sourceType };
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) return { file, mimeType: sourceType };
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
      if (!blob || blob.size >= file.size * 0.92) return { file, mimeType: sourceType };
      const name = file.name.replace(/\.[^.]+$/, "") || "image";
      return { file: new File([blob], `${name}.webp`, { type: "image/webp", lastModified: file.lastModified }), mimeType: "image/webp" };
    } finally {
      bitmap.close();
    }
  } catch {
    // Unsupported/invalid images fall back to the original; the server still validates their type and size.
    return { file, mimeType: sourceType };
  }
}

/** Puts a file at a one-time upload link the server handed out (C115). */
export async function putToStorage(signedUrl: string, file: File, mimeType: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(signedUrl, { method: "PUT", body: file, headers: { "content-type": mimeType, "x-upsert": "false" } });
  } catch {
    throw new Error("The upload did not go through. Check your connection and try again.");
  }
  if (!res.ok) throw new Error("The upload did not go through. Please try again.");
}

/**
 * Sends a file straight to the private bucket (hosting prep, C115): asks the server for a one-time upload
 * link (it checks access, type and size), then puts the file there. Nothing secret reaches the browser:
 * the link works once, for one new path.
 */
export async function sendToStorage(file: File, target: UploadTarget): Promise<{ path: string; fileName: string }> {
  const optimized = await optimizeImageUpload(file);
  file = optimized.file;
  const mimeType = optimized.mimeType;
  const prep = await prepareUpload({ ...target, fileName: file.name, mimeType, size: file.size });
  if (!prep.ok) throw new Error(prep.error);
  await putToStorage(prep.signedUrl, file, mimeType);
  return { path: prep.path, fileName: file.name };
}

/**
 * For a form with a file input named "file": on submit, the file goes to storage first, then the form's
 * own action runs with `uploadedPath` and `fileName` instead of the file (C115).
 */
export function useDirectUpload(dispatch: (fd: FormData) => void, targetOf: (fd: FormData) => UploadTarget) {
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [, startTransition] = useTransition();

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setError("Choose a file to upload.");
      return;
    }
    setError(null);
    setSending(true);
    try {
      const uploaded = await sendToStorage(file, targetOf(fd));
      fd.delete("file");
      fd.set("uploadedPath", uploaded.path);
      fd.set("fileName", uploaded.fileName);
      startTransition(() => dispatch(fd));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The upload did not go through.");
    } finally {
      setSending(false);
    }
  };

  return { onSubmit, error, sending };
}
