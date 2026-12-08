import { Field, Select } from '@/components/ui/form'

/** One choice list in a GET filter form (D-104). An empty value means "any". */
export function FilterSelect({
  id,
  label,
  value,
  options,
  anyLabel,
}: {
  id: string
  label: string
  value?: string
  options: readonly { value: string; label: string }[]
  anyLabel?: string
}) {
  return (
    <Field id={`filter-${id}`} label={label}>
      {({ id: controlId }) => (
        <Select id={controlId} name={id} defaultValue={value ?? ''}>
          {anyLabel ? <option value="">{anyLabel}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  )
}
