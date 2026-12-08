import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useContext(AuthContext);

  return (
    <nav className="navbar">
      <div className="navbar-brand">SwiftParcel</div>
      <div className="navbar-links">
        {!token ? (
          <Link to="/">Login</Link>
        ) : (
          <>
            <Link to="/book">Book Parcel</Link>
            <Link to="/my-parcels">My Parcels</Link>
            {role === 'agent' && <Link to="/agent">Agent Panel</Link>}
            <span className="navbar-user">
              {customer?.name} ({role})
            </span>
            <button type="button" className="btn-logout" onClick={logout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
