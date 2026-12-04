import React, { useEffect, useRef, useState } from 'react';
import { ACCENTS, loadAccent, applyAccent } from './theme.js';
import Icon from './Icon.jsx';

export default function ThemePicker({ label = true }) {
  const [open, setOpen] = useState(false);
  const [accent, setAccent] = useState(loadAccent);
  const box = useRef(null);

  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const pick = (id) => { setAccent(id); applyAccent(id); };

  return (
    <div className="theme" ref={box}>
      <button className="ghost sm" onClick={() => setOpen(!open)} title="Change accent color">
        <Icon name="palette" size={14} />{label && ' Theme'}
      </button>
      {open && (
        <div className="theme-pop">
          <h4>Accent color</h4>
          <div className="swatches">
            {ACCENTS.map(([id, name, color]) => (
              <button key={id} title={name} aria-label={name} className={`swatch ${accent === id ? 'on' : ''}`}
                style={{ '--sw': color }} onClick={() => pick(id)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
