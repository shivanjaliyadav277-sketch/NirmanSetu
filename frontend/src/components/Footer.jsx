import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from './Navbar';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo light />
          <p className="footer-text">
            NirmanSetu connects clients, contractors, architects, workers, suppliers and government officers on a single
            platform for transparent construction management.
          </p>
        </div>
        <div>
          <h5>Quick Links</h5>
          <Link to="/about">About Us</Link>
          <Link to="/services">Services</Link>
          <Link to="/professionals">Find Professionals</Link>
          <Link to="/projects">Projects</Link>
        </div>
        <div>
          <h5>Get Started</h5>
          <Link to="/register">Create an account</Link>
          <Link to="/login">Login</Link>
          <Link to="/contact">Contact Us</Link>
        </div>
        <div>
          <h5>Contact</h5>
          <p className="footer-line"><MapPin size={16} /> Ahmedabad, Gujarat, India</p>
          <p className="footer-line"><Phone size={16} /> +91 98765 43210</p>
          <p className="footer-line"><Mail size={16} /> support@nirmansetu.com</p>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container">© {new Date().getFullYear()} NirmanSetu. A BCA final-year project.</div>
      </div>
    </footer>
  );
}
