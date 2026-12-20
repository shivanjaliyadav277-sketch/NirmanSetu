import { Link } from 'react-router-dom';
import { Eye, Flag, HardHat, Landmark, Ruler, ShoppingBag, Users, Wrench } from 'lucide-react';

const ROLES = [
  [Users, 'Clients', 'Post projects, compare proposals, assign contractors and follow progress.'],
  [HardHat, 'Contractors', 'Find projects, send proposals and update progress for clients.'],
  [Ruler, 'Architects', 'Showcase design work and collaborate with clients on projects.'],
  [Wrench, 'Workers', 'Build a skills profile and get discovered for site work.'],
  [ShoppingBag, 'Suppliers', 'List construction materials and reach buyers on the platform.'],
  [Landmark, 'Government officers', 'Monitor registered projects, budgets and inspections.'],
];

export default function About() {
  return (
    <>
      <div className="page-banner"><div className="container"><h1>About NirmanSetu</h1><p>“Nirman” means construction and “Setu” means bridge — we bridge everyone involved in building.</p></div></div>
      <section className="section container">
        <div className="grid grid-2">
          <div className="card"><div className="service-icon"><Flag size={26} /></div><h3>Our mission</h3><p className="muted">
            To make construction projects easier to manage by bringing clients, professionals and regulators onto one transparent platform — from posting a project to tracking its completion.</p></div>
          <div className="card"><div className="service-icon"><Eye size={26} /></div><h3>Our vision</h3><p className="muted">
            A construction industry where every budget is clear, every professional is verified and every project can be monitored with trust.</p></div>
        </div>
      </section>
      <section className="section section-alt">
        <div className="container">
          <div className="section-head"><span className="eyebrow">Who it is for</span><h2>One platform, seven roles</h2><p>Each role gets its own dashboard and permissions.</p></div>
          <div className="grid grid-3">
            {ROLES.map(([Icon, t, d]) => <div className="service-card" key={t}><div className="service-icon"><Icon size={26} /></div><h4>{t}</h4><p>{d}</p></div>)}
          </div>
        </div>
      </section>
      <section className="cta"><div className="container"><h2>Join the platform</h2><p>Create your account and start in minutes.</p><Link to="/register" className="btn btn-primary btn-lg">Register now</Link></div></section>
    </>
  );
}
