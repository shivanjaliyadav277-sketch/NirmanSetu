import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, BadgeCheck, Building2, ClipboardList, Compass, FileCheck2, Handshake, HardHat, Landmark, LineChart, MessageSquare,
  Ruler, ShieldCheck, Truck, Users,
} from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { ProCard } from '../shared/Professionals';
import ProjectCard from '../../components/ProjectCard';
import { Empty, Loader } from '../../components/UI';

function HeroArt() {
  // Illustration drawn in code: city skyline with a tower crane (works offline, no image files needed)
  const windows = [];
  const blocks = [[40, 210, 90, 190], [140, 150, 100, 250], [250, 230, 80, 170], [340, 110, 110, 290], [460, 190, 90, 210]];
  blocks.forEach(([x, y, w, h], b) => {
    for (let r = 0; r < Math.floor((h - 20) / 30); r += 1)
      for (let c = 0; c < Math.floor((w - 10) / 24); c += 1)
        windows.push(<rect key={`${b}-${r}-${c}`} x={x + 10 + c * 24} y={y + 14 + r * 30} width="11" height="16" rx="2" fill={(r * 3 + c * 5 + b) % 4 === 0 ? '#f28c28' : '#2b5489'} opacity={(r + c + b) % 4 === 0 ? 1 : 0.75} />);
  });
  return (
    <svg className="hero-art" viewBox="0 0 600 440" role="img" aria-label="City skyline with a construction crane">
      <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c4478" /><stop offset="1" stopColor="#13315c" /></linearGradient></defs>
      <circle cx="470" cy="80" r="46" fill="#f28c28" opacity="0.18" />
      {blocks.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="4" fill="url(#g1)" stroke="#2b5489" strokeWidth="1.5" />)}
      {windows}
      {/* crane */}
      <g stroke="#f28c28" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M520 400V60" /><path d="M500 400V60M540 400V60" strokeWidth="2" />
        {[100, 150, 200, 250, 300, 350].map((y) => <path key={y} d={`M500 ${y}L540 ${y + 25}M540 ${y}L500 ${y + 25}`} strokeWidth="1.5" />)}
        <path d="M300 60H590" strokeWidth="6" /><path d="M520 60L420 34M520 60L560 34" strokeWidth="2.5" />
        <path d="M340 62V150" strokeWidth="2" /><rect x="326" y="150" width="28" height="18" fill="#f28c28" stroke="none" />
      </g>
      <rect x="0" y="400" width="600" height="8" fill="#f28c28" opacity="0.9" />
      <rect x="0" y="408" width="600" height="32" fill="#07172c" />
    </svg>
  );
}

const STEPS = [
  [ClipboardList, 'Post your project', 'Describe your construction project, budget and timeline in minutes.'],
  [FileCheck2, 'Receive proposals', 'Verified contractors send their budget, duration and work plan.'],
  [Handshake, 'Choose & assign', 'Compare proposals, accept the best one and assign the contractor.'],
  [LineChart, 'Track progress', 'Watch live progress updates, messages and inspections until completion.'],
];
const SERVICES = [
  [Building2, 'Project Posting', 'Publish projects online and reach verified contractors instantly.'],
  [HardHat, 'Contractor Discovery', 'Find and compare experienced, admin-verified contractors.'],
  [Ruler, 'Architecture & Design', 'Connect with architects for plans, designs and approvals.'],
  [LineChart, 'Progress Monitoring', 'Percentage-based progress tracking visible to every stakeholder.'],
  [Truck, 'Materials & Suppliers', 'Source construction materials from registered suppliers.'],
  [Landmark, 'Government Monitoring', 'Officers monitor project status, budget and inspections.'],
];
const WHY = [
  [ShieldCheck, 'Verified professionals', 'Every contractor, architect and supplier is verified by the platform admin.'],
  [Compass, 'Complete transparency', 'Budgets, proposals and progress are visible to the people who matter.'],
  [MessageSquare, 'Built-in communication', 'Message clients and professionals directly on the platform.'],
  [Users, 'One platform for all', 'Clients, contractors, workers, suppliers and officers work together.'],
];
const QUOTES = [
  ['NirmanSetu helped me compare three contractors in one afternoon. The progress bar gave me real peace of mind.', 'Rohan M.', 'Homeowner, Ahmedabad'],
  ['Finding genuine projects used to be hard. Now proposals, approvals and updates all happen in one place.', 'Vikram S.', 'Contractor, Surat'],
  ['Monitoring registered projects and recording inspections is far simpler than paper registers.', 'Neha J.', 'Government officer'],
];

export default function Home() {
  const navigate = useNavigate();
  const pros = useFetch('/public/professionals?role=contractor&limit=4');
  const projects = useFetch('/public/projects?limit=3');
  const stats = useFetch('/public/stats');
  const s = stats.data?.stats;

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <span className="hero-tag"><BadgeCheck size={16} /> India's construction management platform</span>
            <h1>Building Trust. <span>Building Future.</span></h1>
            <p className="lead">
              NirmanSetu connects clients, contractors, architects, workers, suppliers and government officers — so every
              construction project is easier to plan, manage and monitor.
            </p>
            <div className="hero-cta">
              <Link to="/register" className="btn btn-primary btn-lg">Get Started <ArrowRight size={18} /></Link>
              <Link to="/projects" className="btn btn-outline-light btn-lg">Explore Projects</Link>
            </div>
            <div className="hero-badges">
              <span><BadgeCheck size={18} /> Verified professionals</span>
              <span><LineChart size={18} /> Live progress tracking</span>
              <span><ShieldCheck size={18} /> Secure & transparent</span>
            </div>
          </div>
          <div className="hero-art-wrap"><HeroArt /></div>
        </div>
      </section>

      <section className="section container">
        <div className="section-head"><span className="eyebrow">How it works</span><h2>From idea to completion in four steps</h2><p>A simple, transparent process for everyone involved.</p></div>
        <div className="grid grid-4">
          {STEPS.map(([Icon, t, d], i) => (
            <div className="step" key={t}>
              <div className="step-num"><Icon size={26} /><b>{i + 1}</b></div>
              <h4>{t}</h4><p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head"><span className="eyebrow">Our services</span><h2>Everything a construction project needs</h2></div>
          <div className="grid grid-3">
            {SERVICES.map(([Icon, t, d]) => (
              <div className="service-card" key={t}><div className="service-icon"><Icon size={26} /></div><h4>{t}</h4><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section-head"><span className="eyebrow">Featured professionals</span><h2>Meet trusted contractors</h2></div>
        {pros.loading && !pros.data && <Loader />}
        {pros.data?.professionals.length === 0 && <Empty title="No verified contractors yet" text="Contractors appear here once the admin verifies them." />}
        <div className="grid grid-4">{pros.data?.professionals.map((p) => <ProCard key={p.id} p={p} />)}</div>
        <div className="center" style={{ marginTop: 28 }}><Link to="/professionals" className="btn btn-outline">View all professionals</Link></div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head"><span className="eyebrow">Featured projects</span><h2>Latest projects on the platform</h2></div>
          {projects.loading && !projects.data && <Loader />}
          {projects.data?.projects.length === 0 && <Empty title="No projects yet" text="Be the first to post a project." />}
          <div className="grid grid-3">
            {projects.data?.projects.map((p) => <ProjectCard key={p.id} project={p} onClick={() => navigate('/projects')} />)}
          </div>
          <div className="center" style={{ marginTop: 28 }}><Link to="/projects" className="btn btn-outline">Explore all projects</Link></div>
        </div>
      </section>

      <section className="section section-dark">
        <div className="container">
          <div className="section-head"><span className="eyebrow">Why choose NirmanSetu</span><h2>Built for trust and transparency</h2></div>
          <div className="grid grid-2">
            {WHY.map(([Icon, t, d]) => (
              <div className="why-item" key={t}><div className="why-icon"><Icon size={24} /></div><div><h4>{t}</h4><p>{d}</p></div></div>
            ))}
          </div>
        </div>
      </section>

      <section className="stats-band">
        <div className="container grid grid-4">
          <div><b>{s ? s.projects : '—'}</b><span>Projects posted</span></div>
          <div><b>{s ? s.completed_projects : '—'}</b><span>Projects completed</span></div>
          <div><b>{s ? s.professionals : '—'}</b><span>Professionals</span></div>
          <div><b>{s ? s.clients : '—'}</b><span>Clients</span></div>
        </div>
      </section>

      <section className="section container">
        <div className="section-head"><span className="eyebrow">Testimonials</span><h2>What our users say</h2></div>
        <div className="grid grid-3">
          {QUOTES.map(([q, n, r]) => (
            <div className="card quote" key={n}>
              <p>“{q}”</p>
              <div className="quote-by"><span className="avatar">{n.charAt(0)}</span><div><b>{n}</b><small>{r}</small></div></div>
            </div>
          ))}
        </div>
      </section>

      <section className="cta">
        <div className="container">
          <h2>Ready to build something great?</h2>
          <p>Join NirmanSetu today and manage your construction project with confidence.</p>
          <Link to="/register" className="btn btn-primary btn-lg">Create free account <ArrowRight size={18} /></Link>
        </div>
      </section>
    </>
  );
}
