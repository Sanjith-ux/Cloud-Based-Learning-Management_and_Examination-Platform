import { Link } from 'react-router-dom';

/**
 * Placeholder registration page — to be implemented in a future task.
 */
function RegisterPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
      <h1>Registration page coming soon</h1>
      <Link to="/login">Back to Login</Link>
    </div>
  );
}

export default RegisterPage;
