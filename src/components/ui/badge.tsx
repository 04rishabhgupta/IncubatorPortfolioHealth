import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-[var(--tint-ocean-bg)] text-[var(--tint-ocean-fg)]",
        secondary:
          "bg-[var(--tint-neutral-bg)] text-[var(--tint-neutral-fg)]",
        /* Tone variants: meanings in src/lib/tones.tsx */
        success: "bg-[var(--tint-emerald-bg)] text-[var(--tint-emerald-fg)] ring-1 ring-inset ring-[var(--tint-emerald-ring)]",
        warning: "bg-[var(--tint-amber-bg)] text-[var(--tint-amber-fg)] ring-1 ring-inset ring-[var(--tint-amber-ring)]",
        danger: "bg-[var(--tint-rose-bg)] text-[var(--tint-rose-fg)] ring-1 ring-inset ring-[var(--tint-rose-ring)]",
        info: "bg-[var(--tint-ocean-bg)] text-[var(--tint-ocean-fg)] ring-1 ring-inset ring-[var(--tint-ocean-ring)]",
        ai: "bg-[var(--tint-violet-bg)] text-[var(--tint-violet-fg)] ring-1 ring-inset ring-[var(--tint-violet-ring)]",
        solid: "bg-[image:var(--grad-brand)] text-white",
        destructive:
          "bg-[var(--tint-rose-bg)] text-[var(--tint-rose-fg)] focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
        outline:
          "border-[#E4E7EC] bg-white text-[#344054]",
        ghost:
          "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
