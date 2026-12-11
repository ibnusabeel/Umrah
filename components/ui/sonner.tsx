"use client";

export { Toaster, toast } from "sonner";

/**
 * shadcn/ui Sonner wrapper. The styled host lives in components/system/Toast.tsx (C-24): this
 * module exists so feature code imports `toast` from the UI kit, matching the shadcn convention.
 */
