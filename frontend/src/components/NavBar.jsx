import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, user, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to={token ? (role === 'doctor' ? '/doctor' : '/book') : '/'}>
          MediSlot
        </Link>
      </div>

      <div className="nav-links">
        {!token && <Link to="/">Login</Link>}
        {token && (
          <>
            {role !== 'doctor' && (
              <>
                <Link to="/book">Book Appointment</Link>
                <Link to="/my-appointments">My Appointments</Link>
              </>
            )}
            {role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
            <span className="nav-user">{user?.name}</span>
            <button type="button" className="btn btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
