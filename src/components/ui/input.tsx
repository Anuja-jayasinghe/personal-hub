import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"
import { DateInput } from "@/components/ui/date-input"
import { numberTextAllowed } from "@/components/ui/number-input"

function Input({ className, type, onBeforeInput, onPaste, ...props }: React.ComponentProps<"input">) {
  // A date opens the hub's own calendar, not the browser's (C416).
  if (type === "date") return <DateInput {...(props as React.ComponentProps<typeof DateInput>)} className={className} onPaste={onPaste} />
  const negative = props.min === undefined || Number(props.min) < 0
  const refuse = (e: React.SyntheticEvent, text: string | null | undefined) => {
    if (type === "number" && text && !numberTextAllowed(text.trim(), negative)) e.preventDefault()
  }
  return (
    <InputPrimitive
      type={type}
      // None of the hub's own fields is a login: no password or contact suggestions over the phone keyboard.
      autoComplete="off"
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
      onBeforeInput={(e) => {
        onBeforeInput?.(e)
        refuse(e, (e as unknown as { data?: string }).data)
      }}
      onPaste={(e) => {
        onPaste?.(e)
        refuse(e, e.clipboardData.getData("text"))
      }}
    />
  )
}

export { Input }
