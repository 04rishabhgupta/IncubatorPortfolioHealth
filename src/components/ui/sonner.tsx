"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

/** Tinted icon well, coloured by tone (works in light and dark via --tint-* tokens). */
function ToastIcon({ tone, children }: { tone: "emerald" | "ocean" | "amber" | "rose"; children: React.ReactNode }) {
  return (
    <span
      className="flex size-7 items-center justify-center rounded-full"
      style={{ background: `var(--tint-${tone}-bg)`, color: `var(--tint-${tone}-fg)` }}
    >
      {children}
    </span>
  )
}

/**
 * The one toast style: surface card, ink text, tone-coloured icon, pill action button.
 * Use `toast.success(msg, { action: { label: 'Undo', onClick } })` for reversible actions.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme = "light" } = useTheme()

  return (
    <Sonner
      theme={resolvedTheme as ToasterProps["theme"]}
      position="bottom-right"
      className="toaster group"
      icons={{
        success: (
          <ToastIcon tone="emerald">
            <CircleCheckIcon className="size-4" />
          </ToastIcon>
        ),
        info: (
          <ToastIcon tone="ocean">
            <InfoIcon className="size-4" />
          </ToastIcon>
        ),
        warning: (
          <ToastIcon tone="amber">
            <TriangleAlertIcon className="size-4" />
          </ToastIcon>
        ),
        error: (
          <ToastIcon tone="rose">
            <OctagonXIcon className="size-4" />
          </ToastIcon>
        ),
        loading: (
          <ToastIcon tone="ocean">
            <Loader2Icon className="size-4 animate-spin" />
          </ToastIcon>
        ),
      }}
      style={
        {
          "--normal-bg": "var(--color-surface)",
          "--normal-text": "var(--color-ink-900)",
          "--normal-border": "var(--color-ink-200)",
          "--border-radius": "16px",
          "--width": "380px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "cn-toast !items-center !gap-3 !py-3 !pl-3 !pr-4 font-sans !shadow-[0_18px_40px_-18px_rgb(16_24_40/0.35)]",
          icon: "!m-0 !size-7",
          title: "!text-[13.5px] !font-semibold !text-ink-900",
          description: "!text-[12.5px] !text-ink-500",
          actionButton:
            "!ml-auto !h-8 !rounded-full !bg-[image:var(--grad-brand)] !px-3.5 !text-[12.5px] !font-semibold !text-white",
          cancelButton: "!h-8 !rounded-full !bg-ink-50 !px-3 !text-[12.5px] !font-medium !text-ink-700",
          closeButton: "!border-ink-200 !bg-surface !text-ink-500",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
