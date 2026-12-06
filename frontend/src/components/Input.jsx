export default function Input({ label, id, error, ...props }) {
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>{label}</label>
      <input
        className={`field__input${error ? ' field__input--error' : ''}`}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && <p className="field__error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}
