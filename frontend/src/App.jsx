import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import PublicLayout from './components/PublicLayout';
import DashboardLayout from './components/DashboardLayout';

import Home from './pages/public/Home';
import About from './pages/public/About';
import Services from './pages/public/Services';
import PublicProjects from './pages/public/PublicProjects';
import Contact from './pages/public/Contact';
import Login from './pages/public/Login';
import Register from './pages/public/Register';
import Professionals from './pages/shared/Professionals';

import Messages from './pages/shared/Messages';
import Notifications from './pages/shared/Notifications';
import Profile from './pages/shared/Profile';

import ClientOverview from './pages/client/ClientOverview';
import PostProject from './pages/client/PostProject';
import MyProjects from './pages/client/MyProjects';

import ContractorOverview from './pages/contractor/ContractorOverview';
import BrowseProjects from './pages/contractor/BrowseProjects';
import MyProposals from './pages/contractor/MyProposals';
import ContractorProjects from './pages/contractor/ContractorProjects';
import ContractorWorkforce from './pages/contractor/ContractorWorkforce';
import Materials from './pages/shared/Materials';

import ArchitectOverview from './pages/architect/ArchitectOverview';
import ArchitectFiles from './pages/architect/ArchitectFiles';
import ArchitectProposals from './pages/architect/ArchitectProposals';
import ArchitectClients from './pages/architect/ArchitectClients';
import WorkerOverview from './pages/worker/WorkerOverview';
import BrowseWork from './pages/worker/BrowseWork';
import MyApplications from './pages/worker/MyApplications';
import WorkerSkills from './pages/worker/WorkerSkills';
import SupplierOverview from './pages/supplier/SupplierOverview';
import SupplierProducts from './pages/supplier/SupplierProducts';
import SupplierPrices from './pages/supplier/SupplierPrices';
import SupplierOrders from './pages/supplier/SupplierOrders';

import ProjectsList from './pages/generic/ProjectsList';

import GovOverview from './pages/government/GovOverview';
import GovInspections from './pages/government/GovInspections';
import GovReports from './pages/government/GovReports';

import AdminOverview from './pages/admin/AdminOverview';
import AdminUsers from './pages/admin/AdminUsers';
import AdminProjects from './pages/admin/AdminProjects';
import AdminComplaints from './pages/admin/AdminComplaints';
import AdminCategories from './pages/admin/AdminCategories';
import AdminInbox from './pages/admin/AdminInbox';

// Wrong URL inside a dashboard -> back to that user's dashboard home
function ToHome() {
  const { user } = useAuth();
  return <Navigate to={`/${user.role}`} replace />;
}

function NotFound() {
  return (
    <div className="container section center">
      <h2>Page not found</h2>
      <p className="muted">The page you are looking for does not exist.</p>
      <Link to="/" className="btn btn-primary">Go home</Link>
    </div>
  );
}

const dash = (role) => (
  <ProtectedRoute role={role}>
    <DashboardLayout />
  </ProtectedRoute>
);

// Pages every role has
const shared = (
  <>
    <Route path="messages" element={<Messages />} />
    <Route path="notifications" element={<Notifications />} />
    <Route path="profile" element={<Profile />} />
    <Route path="*" element={<ToHome />} />
  </>
);

export default function App() {
  return (
    <Routes>
      {/* Public website */}
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="services" element={<Services />} />
        <Route path="professionals" element={<Professionals />} />
        <Route path="projects" element={<PublicProjects />} />
        <Route path="contact" element={<Contact />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
      </Route>

      {/* Client */}
      <Route path="/client" element={dash('client')}>
        <Route index element={<ClientOverview />} />
        <Route path="post" element={<PostProject />} />
        <Route path="projects" element={<MyProjects />} />
        <Route path="contractors" element={<Professionals fixedRole="contractor" inDashboard />} />
        <Route path="architects" element={<Professionals fixedRole="architect" inDashboard />} />
        <Route path="materials" element={<Materials />} />
        {shared}
      </Route>

      {/* Contractor */}
      <Route path="/contractor" element={dash('contractor')}>
        <Route index element={<ContractorOverview />} />
        <Route path="browse" element={<BrowseProjects />} />
        <Route path="proposals" element={<MyProposals />} />
        <Route path="projects" element={<ContractorProjects />} />
        <Route path="workforce" element={<ContractorWorkforce />} />
        <Route path="materials" element={<Materials />} />
        {shared}
      </Route>

      {/* Architect */}
      <Route path="/architect" element={dash('architect')}>
        <Route index element={<ArchitectOverview />} />
        <Route path="projects" element={<ProjectsList title="Browse Projects" subtitle="Open projects where you can send a design proposal." />} />
        <Route path="assigned" element={<ProjectsList scope="assigned" title="My Assigned Projects" subtitle="Projects where a client accepted your design proposal." />} />
        <Route path="proposals" element={<ArchitectProposals />} />
        <Route path="portfolio" element={<ArchitectFiles kind="portfolio" />} />
        <Route path="documents" element={<ArchitectFiles kind="document" />} />
        <Route path="clients" element={<ArchitectClients />} />
        {shared}
      </Route>

      {/* Worker */}
      <Route path="/worker" element={dash('worker')}>
        <Route index element={<WorkerOverview />} />
        <Route path="browse" element={<BrowseWork />} />
        <Route path="applications" element={<MyApplications />} />
        <Route path="assigned" element={<MyApplications mode="assigned" />} />
        <Route path="skills" element={<WorkerSkills />} />
        <Route path="projects" element={<ProjectsList title="Ongoing Projects" subtitle="Approved and running construction projects." />} />
        {shared}
      </Route>

      {/* Supplier */}
      <Route path="/supplier" element={dash('supplier')}>
        <Route index element={<SupplierOverview />} />
        <Route path="products" element={<SupplierProducts />} />
        <Route path="prices" element={<SupplierPrices />} />
        <Route path="orders" element={<SupplierOrders />} />
        <Route path="projects" element={<ProjectsList title="Ongoing Projects" subtitle="Approved and running projects that may need materials." />} />
        {shared}
      </Route>

      {/* Government officer */}
      <Route path="/government" element={dash('government')}>
        <Route index element={<GovOverview />} />
        <Route path="projects" element={<AdminProjects monitor />} />
        <Route path="inspections" element={<GovInspections />} />
        <Route path="reports" element={<GovReports />} />
        {shared}
      </Route>

      {/* Admin */}
      <Route path="/admin" element={dash('admin')}>
        <Route index element={<AdminOverview />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="projects" element={<AdminProjects />} />
        <Route path="complaints" element={<AdminComplaints />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="inbox" element={<AdminInbox />} />
        {shared}
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
