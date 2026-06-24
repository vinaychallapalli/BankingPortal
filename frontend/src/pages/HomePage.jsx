import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="container">
      <div className="auth-card">
        <h1>Banking Portal</h1>
        <p className="subtitle">Welcome. Please login or create a new account.</p>
        <div className="auth-actions">
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn btn-primary btn-block">Go to Dashboard</Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-primary btn-block">Login</Link>
              <Link to="/register" className="btn btn-secondary btn-block">Create Account</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
