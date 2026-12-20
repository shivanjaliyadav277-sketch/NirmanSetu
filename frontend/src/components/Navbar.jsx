import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Logo = ({ light }) => (
  <Link to="/" className={`logo ${light ? 'logo-light' : ''}`}>
    <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#f28c28" />
      <path d="M12 46h40M18 46V30l14-12 14 12v16" fill="none" stroke="#0b1f3a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 46V36h10v10" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
    </svg>
    <span>Nirman<b>Setu</b></span>
  </Link>
);

const links = [
  ['/', 'Home'],
  ['/about', 'About Us'],
  ['/services', 'Services'],
  ['/professionals', 'Find Professionals'],
  ['/projects', 'Projects'],
  ['/contact', 'Contact Us'],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Logo />
        <button className="nav-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
        <nav className={`nav-links ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
              {label}
            </NavLink>
          ))}
          <div className="nav-actions">
            {user ? (
              <>
                <Link className="btn btn-primary btn-sm" to={`/${user.role}`}>Dashboard</Link>
                <button className="btn btn-outline-light btn-sm" onClick={() => { logout(); navigate('/'); }}>Logout</button>
              </>
            ) : (
              <>
                <Link className="btn btn-outline-light btn-sm" to="/login">Login</Link>
                <Link className="btn btn-primary btn-sm" to="/register">Register</Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
