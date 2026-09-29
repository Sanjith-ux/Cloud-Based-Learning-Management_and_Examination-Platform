import { useState } from 'react';
import FormField from '../FormField/FormField.jsx';
import './PasswordField.css';

/**
 * Password input with a show/hide visibility toggle, built on FormField.
 */
function PasswordField({ id, label, value, onChange, onBlur, error, placeholder, autoComplete, required }) {
  const [visible, setVisible] = useState(false);

  return (
    <FormField
      id={id}
      label={label}
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      error={error}
      placeholder={placeholder}
      autoComplete={autoComplete}
      required={required}
    >
      <button
        type="button"
        className="password-field__toggle"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </FormField>
  );
}

export default PasswordField;
