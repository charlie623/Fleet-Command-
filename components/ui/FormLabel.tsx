import * as React from "react"
import { cn } from "@/lib/utils"

interface FormLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean
}

function FormLabel({ className, children, required, ...props }: FormLabelProps) {
  return (
    <label
      className={cn("block text-xs text-muted-foreground mb-1", className)}
      {...props}
    >
      {children}
      {required && <span className="text-required ml-0.5">*</span>}
    </label>
  )
}

export { FormLabel }
