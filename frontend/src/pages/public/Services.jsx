import { Link } from 'react-router-dom';
import { Building2, ClipboardCheck, HardHat, LineChart, MessageSquare, Ruler, ShieldCheck, Truck } from 'lucide-react';

const SERVICES = [
  [Building2, 'Online project posting', 'Clients publish projects with budget, location, timeline and images.'],
  [HardHat, 'Contractor proposals', 'Contractors submit budgets, durations and work plans for open projects.'],
  [ShieldCheck, 'Professional verification', 'Admins verify contractors, architects, workers and suppliers.'],
  [LineChart, 'Progress tracking', 'Progress is updated as a percentage and visible to the client instantly.'],
  [MessageSquare, 'Messaging & notifications', 'Talk to professionals and get alerts for proposals and updates.'],
  [Ruler, 'Architect collaboration', 'Discover architects and discuss design requirements.'],
  [Truck, 'Material suppliers', 'Suppliers list materials and prices for construction needs.'],
  [ClipboardCheck, 'Government monitoring', 'Officers review project status, budgets and record inspections.'],
];

export default function Services() {
  return (
    <>
      <div className="page-banner"><div className="container"><h1>Our Services</h1><p>Everything you need to plan, build and monitor a construction project.</p></div></div>
      <section className="section container">
        <div className="grid grid-4">
          {SERVICES.map(([Icon, t, d]) => <div className="service-card" key={t}><div className="service-icon"><Icon size={26} /></div><h4>{t}</h4><p>{d}</p></div>)}
        </div>
      </section>
      <section className="cta"><div className="container"><h2>Start your project today</h2><p>Post a project and receive proposals from verified contractors.</p><Link to="/register" className="btn btn-primary btn-lg">Get started</Link></div></section>
    </>
  );
}
