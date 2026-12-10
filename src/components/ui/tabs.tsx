"use client"

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-horizontal:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit max-w-full items-center justify-start gap-1 overflow-x-auto rounded-full border border-[#ECEEF1] bg-white p-1 text-[#475467] shadow-[0_1px_2px_rgb(16_24_40/0.04)] group-data-horizontal/tabs:h-11 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        line: "gap-1 bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function TabsList({
  className,
  variant = "default",
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-full flex-none items-center justify-center gap-2 rounded-full border-0 px-4 py-0 text-[13px] font-medium whitespace-nowrap text-[#475467] hover:text-[#101828] transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:bg-md-on-surface/[0.1] disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent",
        "data-active:bg-[image:var(--grad-brand)] data-active:text-white data-active:hover:text-white data-active:shadow-[0_6px_14px_-8px_rgb(29_53_87/0.7)] group-data-[variant=line]/tabs-list:data-active:bg-none group-data-[variant=line]/tabs-list:data-active:text-[#101828] group-data-[variant=line]/tabs-list:data-active:hover:text-[#101828] dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground",
        "before:absolute before:bg-md-primary before:opacity-0 before:transition-opacity before:rounded-t-[3px] group-data-horizontal/tabs:before:inset-x-3 group-data-horizontal/tabs:before:bottom-0 group-data-horizontal/tabs:before:h-[3px] data-active:before:opacity-0 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("flex-1 text-sm outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
