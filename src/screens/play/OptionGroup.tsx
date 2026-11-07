export function OptionGroup({
  label,
  hint,
  options,
  selected,
  disabled,
  onPick,
  display
}: {
  label: string
  hint?: string
  options: string[]
  selected: string | null
  disabled: boolean
  onPick: (value: string) => void
  display?: (value: string) => string
}) {
  return (
    <div className="option-group">
      <div className="option-group-head">
        <span>{label}</span>
        {hint && <span>{hint}</span>}
      </div>
      <div className="option-row">
        {options.map((value) => (
          <button
            key={value || 'zero'}
            className={`option-btn ${selected === value ? 'is-selected' : ''} ${value === '' ? 'is-zero' : ''}`}
            onClick={() => onPick(value)}
            disabled={disabled}
          >
            {display ? display(value) : value || '零'}
          </button>
        ))}
      </div>
    </div>
  )
}
