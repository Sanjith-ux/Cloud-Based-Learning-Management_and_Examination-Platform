import { useState } from 'react';
import { Link } from 'react-router-dom';
import FormField from '../../components/FormField/FormField.jsx';
import PasswordField from '../../components/PasswordField/PasswordField.jsx';
import Checkbox from '../../components/Checkbox/Checkbox.jsx';
import Button from '../../components/Button/Button.jsx';
import Alert from '../../components/Alert/Alert.jsx';
import { validateEmail, validatePassword } from '../../utils/validators.js';
import { loginUser } from '../../services/authService.js';
import './LoginPage.css';

const INITIAL_FORM = { email: '', password: '' };
const INITIAL_ERRORS = { email: '', password: '' };

function LoginPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState(INITIAL_ERRORS);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleBlur(event) {
    const { name, value } = event.target;
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  }

  function validateField(name, value) {
    if (name === 'email') return validateEmail(value);
    if (name === 'password') return validatePassword(value);
    return '';
  }

  function validateForm() {
    const nextErrors = {
      email: validateEmail(form.email),
      password: validatePassword(form.password),
    };
    setErrors(nextErrors);
    return Object.values(nextErrors).every((error) => !error);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginUser({ email: form.email.trim(), password: form.password });
      setFeedback({
        type: result.success ? 'success' : 'error',
        message: result.message,
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'Something went wrong while logging in. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__header">
          <h1 className="login-card__title">EduCloud LMS</h1>
          <p className="login-card__subtitle">Sign in to access your courses and exams</p>
        </div>

        <Alert type={feedback.type || 'error'} message={feedback.message} />

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <FormField
            id="email"
            label="Email"
            type="email"
            value={form.email}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.email}
            placeholder="student@example.com"
            autoComplete="email"
            required
          />

          <PasswordField
            id="password"
            label="Password"
            value={form.password}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.password}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />

          <div className="login-form__options">
            <Checkbox
              id="rememberMe"
              label="Remember me"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
            />
            <Link to="/forgot-password" className="login-form__link">
              Forgot password?
            </Link>
          </div>

          <Button type="submit" isLoading={isSubmitting}>
            Log In
          </Button>
        </form>

        <p className="login-card__footer">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="login-form__link">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
