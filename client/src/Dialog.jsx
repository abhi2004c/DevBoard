import React, { useEffect, useRef, useState } from 'react';

// In-app replacement for window.prompt() (which does not exist in the Electron desktop app).
// fields: [{ name, label, placeholder, maxLength, upper }]
export default function Dialog({ title, fields, submitLabel = 'Create', onSubmit, onClose }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, ''])));
  const first = useRef(null);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (f) => (e) => setValues({ ...values, [f.name]: f.upper ? e.target.value.toUpperCase() : e.target.value });
  const valid = fields.every((f) => values[f.name].trim());

  return (
    <div className="overlay" onMouseDown={onClose}>
      <form className="modal card" onMouseDown={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); if (valid) onSubmit(values); }}>
        <h2>{title}</h2>
        {fields.map((f, i) => (
          <label key={f.name}>{f.label}
            <input ref={i === 0 ? first : undefined} value={values[f.name]} onChange={set(f)}
              placeholder={f.placeholder} maxLength={f.maxLength} />
          </label>
        ))}
        <div className="row end">
          <button type="button" className="ghost" onClick={onClose}>Cancel</button>
          <button className="primary" disabled={!valid}>{submitLabel}</button>
        </div>
      </form>
    </div>
  );
}
