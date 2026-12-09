import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  // M3 common button: full-round shape, label-large type, state layer, 38% disabled
  "group/button md-state inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-medium tracking-[0.007em] whitespace-nowrap transition-[box-shadow,background-color,color,border-color] duration-200 ease-[cubic-bezier(0.2,0,0,1)] outline-none select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-md-secondary disabled:pointer-events-none disabled:opacity-[0.38] aria-invalid:border-md-error [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        /* Filled */
        default: "bg-md-primary text-md-on-primary hover:shadow-xs",
        /* Outlined */
        outline:
          "border-md-outline-variant bg-transparent text-md-on-surface-variant aria-expanded:bg-md-secondary-container aria-expanded:text-md-on-secondary-container",
        /* Filled tonal */
        secondary:
          "bg-md-secondary-container text-md-on-secondary-container hover:shadow-xs aria-expanded:bg-md-secondary-container",
        tonal:
          "bg-md-secondary-container text-md-on-secondary-container hover:shadow-xs",
        /* Elevated */
        elevated:
          "bg-md-surface-container-low text-md-primary shadow-xs hover:shadow-md",
        /* Text */
        ghost:
          "bg-transparent text-md-primary aria-expanded:bg-md-secondary-container aria-expanded:text-md-on-secondary-container",
        destructive:
          "bg-md-error-container text-md-on-error-container hover:shadow-xs",
        link: "text-md-primary underline-offset-4 hover:underline",
      },
      size: {
        /* M3 Expressive small (40dp, 16dp padding) */
        default:
          "h-10 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        /* M3 Expressive extra-small (32dp, 12dp padding) */
        xs: "h-8 gap-1 px-3 text-xs [&_svg:not([class*='size-'])]:size-4",
        sm: "h-9 gap-1.5 px-3.5 text-[0.8125rem] [&_svg:not([class*='size-'])]:size-4",
        /* M3 Expressive medium (56dp) scaled for desktop density */
        lg: "h-12 gap-2 px-6 text-base [&_svg:not([class*='size-'])]:size-5",
        /* Icon buttons */
        icon: "size-10 text-md-on-surface-variant",
        "icon-xs": "size-8 text-md-on-surface-variant [&_svg:not([class*='size-'])]:size-4",
        "icon-sm": "size-9 text-md-on-surface-variant",
        "icon-lg": "size-12 text-md-on-surface-variant [&_svg:not([class*='size-'])]:size-6",
      },
    },
    compoundVariants: [
      { variant: "default", size: ["icon", "icon-xs", "icon-sm", "icon-lg"], class: "text-md-on-primary" },
      { variant: ["secondary", "tonal"], size: ["icon", "icon-xs", "icon-sm", "icon-lg"], class: "text-md-on-secondary-container" },
      { variant: "outline", size: ["icon", "icon-xs", "icon-sm", "icon-lg"], class: "border-md-outline" },
      { variant: "ghost", size: ["icon", "icon-xs", "icon-sm", "icon-lg"], class: "text-md-on-surface-variant" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
