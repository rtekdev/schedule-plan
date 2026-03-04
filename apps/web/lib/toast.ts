"use client";

export type ToastVariant = "success" | "error" | "info";

export type ToastPayload = {
  message: string;
  variant?: ToastVariant;
  durationMs?: number;
};

export const toastEventName = "schedule:toast";

export function showToast(payload: ToastPayload) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new CustomEvent<ToastPayload>(toastEventName, { detail: payload }));
}

export function toastSuccess(message: string, durationMs?: number) {
  showToast({ message, durationMs, variant: "success" });
}

export function toastError(message: string, durationMs?: number) {
  showToast({ message, durationMs, variant: "error" });
}

export function toastInfo(message: string, durationMs?: number) {
  showToast({ message, durationMs, variant: "info" });
}
