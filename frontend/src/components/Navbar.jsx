import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';

const studentLinks = [
  ['Dashboard', '/dashboard'],
  ['Aptitude', '/aptitude'],
  ['Coding', '/coding'],
  ['Resume AI', '/resume'],
  ['Interview AI', '/interview'],
  ['Question Bank', '/question-bank'],
  ['Profile', '/profile'],
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="navbar">
      <h1>AI Placement Preparation Portal</h1>
      <nav>
        {user &&
          studentLinks.map(([label, href]) => (
            <Link key={href} to={href}>
              {label}
            </Link>
          ))}
        {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
      </nav>
      {user && (
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          Logout
        </button>
      )}
    </header>
  );
}
