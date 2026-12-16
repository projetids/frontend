import { useId } from "react"
import { AtomInput, AtomLabel } from "@/components/atoms"
import type { AtomInputProps } from "@/components/atoms"

export type MFieldProps = AtomInputProps & {
  label: string
  description?: string
  error?: string
}

export function MField({
  label,
  description,
  error,
  required,
  id,
  ...inputProps
}: MFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const descriptionId = error ? `${inputId}-error` : undefined
  void description

  return (
    <div className="grid gap-1.5">
      <AtomLabel htmlFor={inputId}>
        {label}
        {required ? (
          <span className="text-destructive" aria-hidden>
            {" "}
            *
          </span>
        ) : null}
      </AtomLabel>
      <AtomInput
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={descriptionId}
        {...inputProps}
      />
      {error ? (
        <p id={descriptionId} className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
