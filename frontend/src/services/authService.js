// Auth service layer: isolates API calls so the real backend can be wired in later
// without touching UI components. Currently simulates POST /api/auth/login.

const LOGIN_ENDPOINT = '/api/auth/login';

// Simulated network delay so the UI loading state is visible during manual testing.
const MOCK_DELAY_MS = 800;

/**
 * Attempts to log the user in.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ success: boolean, message: string, token?: string }>}
 */
export async function loginUser({ email, password }) {
  // --- Real implementation (uncomment when backend is ready) ---
  // const response = await fetch(LOGIN_ENDPOINT, {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({ email, password }),
  // });
  // const data = await response.json();
  // if (!response.ok) {
  //   throw new Error(data.message || 'Login failed. Please try again.');
  // }
  // return data;

  // --- Temporary simulated response until the backend endpoint exists ---
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));

  if (email.toLowerCase() === 'student@example.com' && password === 'password') {
    return {
      success: true,
      message: 'Login successful! Redirecting to your dashboard...',
      token: 'simulated-jwt-token',
    };
  }

  return {
    success: false,
    message: 'Invalid email or password. Please try again.',
  };
}

export { LOGIN_ENDPOINT };
