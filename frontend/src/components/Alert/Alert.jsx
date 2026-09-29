import './Alert.css';

/**
 * Inline success/error banner for form-level feedback (e.g. login result).
 */
function Alert({ type = 'error', message }) {
  if (!message) return null;

  return (
    <div className={`alert alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      {message}
    </div>
  );
}

export default Alert;
