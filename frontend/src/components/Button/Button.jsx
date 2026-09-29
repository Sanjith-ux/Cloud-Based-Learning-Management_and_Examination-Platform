import './Button.css';

/**
 * Reusable primary/secondary button with a loading state.
 */
function Button({ type = 'button', variant = 'primary', isLoading = false, disabled, children, ...rest }) {
  return (
    <button
      type={type}
      className={`btn btn--${variant}${isLoading ? ' btn--loading' : ''}`}
      disabled={disabled || isLoading}
      {...rest}
    >
      {isLoading ? 'Please wait...' : children}
    </button>
  );
}

export default Button;
