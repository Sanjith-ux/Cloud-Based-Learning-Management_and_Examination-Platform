import './Checkbox.css';

/**
 * Simple labeled checkbox used for "Remember me" style toggles.
 */
function Checkbox({ id, label, checked, onChange }) {
  return (
    <label htmlFor={id} className="checkbox">
      <input id={id} name={id} type="checkbox" checked={checked} onChange={onChange} className="checkbox__input" />
      <span className="checkbox__label">{label}</span>
    </label>
  );
}

export default Checkbox;
