import { forwardRef, useState } from 'react'
import type { InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/utils/cn'

export interface PasswordInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** Used in the toggle's accessible label, e.g. "Show password". */
  toggleLabel?: string
}

/**
 * A masked input with an eye button that shows / hides the value.
 * Works with react-hook-form's register() because the ref is forwarded.
 * Only changes how the value is displayed — never what is submitted.
 */
const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ toggleLabel = 'password', className, ...rest }, ref) => {
    const [visible, setVisible] = useState(false)

    return (
      <div className="relative">
        <input
          ref={ref}
          type={visible ? 'text' : 'password'}
          className={cn(className, 'pr-11')}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={`${visible ? 'Hide' : 'Show'} ${toggleLabel}`}
          aria-pressed={visible}
          title={`${visible ? 'Hide' : 'Show'} ${toggleLabel}`}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl
            text-slate-400 transition-colors hover:text-slate-600
            focus:outline-none focus-visible:text-indigo-600"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    )
  },
)

PasswordInput.displayName = 'PasswordInput'

export default PasswordInput
