const express = require('express');
const { authenticate, authorize, requireVerifiedOfficer } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { imageUpload, documentUpload } = require('../middleware/upload');
const { REGISTERABLE_ROLES } = require('../utils/roles');
const { PROJECT_STATUSES } = require('../utils/helpers');

const auth = require('../controllers/auth.controller');
const profile = require('../controllers/profile.controller');
const project = require('../controllers/project.controller');
const proposal = require('../controllers/proposal.controller');
const progress = require('../controllers/progress.controller');
const notification = require('../controllers/notification.controller');
const message = require('../controllers/message.controller');
const publicCtl = require('../controllers/public.controller');
const dashboard = require('../controllers/dashboard.controller');
const admin = require('../controllers/admin.controller');
const complaint = require('../controllers/complaint.controller');
const inspection = require('../controllers/inspection.controller');
const material = require('../controllers/material.controller');
const order = require('../controllers/order.controller');
const work = require('../controllers/work.controller');
const design = require('../controllers/design.controller');

const router = express.Router();

// ---------------------------------------------------------------------
// Validation rules
// ---------------------------------------------------------------------
const registerRules = {
  name: { label: 'Name', required: true, minLen: 2, maxLen: 120 },
  email: { label: 'Email', required: true, type: 'email', maxLen: 160 },
  password: { label: 'Password', required: true, minLen: 8, maxLen: 72 },
  role: { label: 'Role', required: true, in: REGISTERABLE_ROLES },
  phone: { label: 'Phone', type: 'phone' },
  city: { label: 'City', maxLen: 80 },
  state: { label: 'State', maxLen: 80 },
  // Optional role-specific fields (stored in the role's profile table)
  organization: { label: 'Organization', maxLen: 150 },
  company_name: { label: 'Company name', maxLen: 150 },
  firm_name: { label: 'Firm name', maxLen: 150 },
  business_name: { label: 'Business name', maxLen: 150 },
  specialization: { label: 'Specialization', maxLen: 150 },
  skill: { label: 'Skill', maxLen: 120 },
  department: { label: 'Department', maxLen: 150 },
  designation: { label: 'Designation', maxLen: 100 },
  experience_years: { label: 'Experience', type: 'int', min: 0, max: 80 },
};

const loginRules = {
  email: { label: 'Email', required: true, type: 'email' },
  password: { label: 'Password', required: true },
};

const profileRules = {
  name: { label: 'Name', required: true, minLen: 2, maxLen: 120 },
  phone: { label: 'Phone', type: 'phone' },
  city: { label: 'City', maxLen: 80 },
  state: { label: 'State', maxLen: 80 },
};

const passwordRules = {
  current_password: { label: 'Current password', required: true },
  new_password: { label: 'New password', required: true, minLen: 8, maxLen: 72 },
};

const projectRules = {
  title: { label: 'Project name', required: true, minLen: 3, maxLen: 180 },
  project_type: { label: 'Project type', required: true, maxLen: 100 },
  location: { label: 'Location', required: true, maxLen: 180 },
  budget: { label: 'Budget', required: true, type: 'number', min: 1, max: 99999999999 },
  description: { label: 'Description', required: true, minLen: 10, maxLen: 5000 },
  start_date: { label: 'Start date', required: true, type: 'date' },
  expected_end_date: { label: 'Expected completion date', required: true, type: 'date' },
};

const statusRules = {
  status: { label: 'Status', required: true, in: PROJECT_STATUSES },
};

const proposalRules = {
  proposed_budget: { label: 'Proposed budget', required: true, type: 'number', min: 1, max: 99999999999 },
  duration_days: { label: 'Estimated duration (days)', required: true, type: 'int', min: 1, max: 3650 },
  work_description: { label: 'Work description', required: true, minLen: 10, maxLen: 3000 },
  additional_details: { label: 'Additional details', maxLen: 3000 },
};

const progressRules = {
  progress_percent: { label: 'Progress', required: true, type: 'int', min: 0, max: 100 },
  note: { label: 'Note', maxLen: 500 },
};

const messageRules = {
  receiver_id: { label: 'Recipient', required: true, type: 'int', min: 1 },
  content: { label: 'Message', required: true, maxLen: 2000 },
};

const contactRules = {
  name: { label: 'Name', required: true, minLen: 2, maxLen: 120 },
  email: { label: 'Email', required: true, type: 'email', maxLen: 160 },
  subject: { label: 'Subject', required: true, maxLen: 160 },
  message: { label: 'Message', required: true, minLen: 10, maxLen: 3000 },
};

const complaintRules = {
  subject: { label: 'Subject', required: true, minLen: 3, maxLen: 160 },
  description: { label: 'Description', required: true, minLen: 10, maxLen: 3000 },
  project_id: { label: 'Project', type: 'int', min: 1 },
};

const complaintResponseRules = {
  status: { label: 'Status', required: true, in: ['open', 'in_review', 'resolved', 'rejected'] },
  admin_response: { label: 'Response', maxLen: 500 },
};

const inspectionRules = {
  inspection_date: { label: 'Inspection date', required: true, type: 'date' },
  result: { label: 'Result', required: true, in: ['passed', 'needs_attention', 'failed'] },
  remarks: { label: 'Remarks', required: true, minLen: 5, maxLen: 3000 },
};

const materialRules = {
  name: { label: 'Material name', required: true, minLen: 2, maxLen: 150 },
  category: { label: 'Category', required: true, maxLen: 100 },
  unit: { label: 'Unit', required: true, maxLen: 30 },
  price: { label: 'Price', required: true, type: 'number', min: 1, max: 999999999 },
  stock: { label: 'Stock', type: 'int', min: 0, max: 100000000 },
  description: { label: 'Description', maxLen: 500 },
  is_active: { label: 'Active flag', type: 'int', min: 0, max: 1 },
};

const priceRules = {
  price: { label: 'Price', required: true, type: 'number', min: 1, max: 999999999 },
  stock: { label: 'Stock', type: 'int', min: 0, max: 100000000 },
};

const orderRules = {
  material_id: { label: 'Material', required: true, type: 'int', min: 1 },
  quantity: { label: 'Quantity', required: true, type: 'int', min: 1, max: 100000000 },
  delivery_address: { label: 'Delivery address', required: true, minLen: 5, maxLen: 255 },
  note: { label: 'Note', maxLen: 500 },
  project_id: { label: 'Project', type: 'int', min: 1 },
};

const orderStatusRules = { status: { label: 'Status', required: true, in: order.ORDER_STATUSES } };

const openingRules = {
  project_id: { label: 'Project', required: true, type: 'int', min: 1 },
  title: { label: 'Title', required: true, minLen: 3, maxLen: 150 },
  skill_required: { label: 'Skill required', required: true, maxLen: 120 },
  workers_needed: { label: 'Workers needed', required: true, type: 'int', min: 1, max: 500 },
  daily_wage: { label: 'Daily wage', required: true, type: 'number', min: 1, max: 1000000 },
  description: { label: 'Description', maxLen: 1000 },
};

const openingStatusRules = { status: { label: 'Status', required: true, in: ['open', 'closed'] } };
const applyRules = { message: { label: 'Message', maxLen: 500 } };
const decisionRules = { status: { label: 'Decision', required: true, in: ['accepted', 'rejected'] } };
const workStatusRules = { status: { label: 'Work status', required: true, in: ['in_progress', 'completed'] } };

const designFileRules = {
  title: { label: 'Title', required: true, minLen: 2, maxLen: 180 },
  description: { label: 'Description', maxLen: 500 },
  kind: { label: 'Type', in: ['portfolio', 'document'] },
  project_id: { label: 'Project', type: 'int', min: 1 },
};

const designProposalRules = {
  title: { label: 'Title', required: true, minLen: 3, maxLen: 180 },
  description: { label: 'Design description', required: true, minLen: 10, maxLen: 3000 },
  proposed_fee: { label: 'Proposed fee', required: true, type: 'number', min: 1, max: 99999999999 },
  duration_days: { label: 'Duration (days)', required: true, type: 'int', min: 1, max: 3650 },
};

const verifyRules = { is_verified: { label: 'Verification', required: true, type: 'int', min: 0, max: 1 } };
const activeRules = { is_active: { label: 'Active flag', required: true, type: 'int', min: 0, max: 1 } };
const categoryRules = {
  name: { label: 'Category name', required: true, minLen: 2, maxLen: 100 },
  type: { label: 'Category type', required: true, in: ['project', 'material'] },
};

// ---------------------------------------------------------------------
// Auth (public)
// ---------------------------------------------------------------------
router.post('/auth/register', validate(registerRules), auth.register);
router.post('/auth/login', validate(loginRules), auth.login);
router.get('/auth/me', authenticate, auth.me);

// ---------------------------------------------------------------------
// Profile (any logged-in user)
// ---------------------------------------------------------------------
router.get('/profile', authenticate, profile.getProfile);
router.put('/profile', authenticate, validate(profileRules), profile.updateProfile);
router.put('/profile/password', authenticate, validate(passwordRules), profile.changePassword);

// ---------------------------------------------------------------------
// Projects
// Multer runs before validate() so multipart text fields are available in req.body.
// ---------------------------------------------------------------------
const images = imageUpload.array('images', 5);

router.get('/projects', authenticate, project.list);
router.get('/projects/:id', authenticate, project.get);
router.post('/projects', authenticate, authorize('client'), images, validate(projectRules), project.create);
router.put('/projects/:id', authenticate, authorize('client'), images, validate(projectRules), project.update);
router.patch('/projects/:id/status', authenticate, authorize('client', 'admin'), validate(statusRules), project.updateStatus);
router.delete('/projects/:id', authenticate, authorize('client', 'admin'), project.remove);
router.delete('/projects/:id/images/:imageId', authenticate, authorize('client'), project.removeImage);

// ---------------------------------------------------------------------
// Proposals
// ---------------------------------------------------------------------
router.post('/projects/:id/proposals', authenticate, authorize('contractor'), validate(proposalRules), proposal.submit);
router.get('/projects/:id/proposals', authenticate, authorize('client', 'admin'), proposal.listForProject);
router.get('/proposals/mine', authenticate, authorize('contractor'), proposal.listMine);
router.patch('/proposals/:id/accept', authenticate, authorize('client'), proposal.accept);
router.patch('/proposals/:id/reject', authenticate, authorize('client'), proposal.reject);
router.patch('/proposals/:id/withdraw', authenticate, authorize('contractor'), proposal.withdraw);

// ---------------------------------------------------------------------
// Progress (assigned contractor)
// ---------------------------------------------------------------------
router.post('/projects/:id/progress', authenticate, authorize('contractor'), validate(progressRules), progress.update);

// ---------------------------------------------------------------------
// Public pages (no login)
// ---------------------------------------------------------------------
router.get('/public/professionals', publicCtl.professionals);
router.get('/public/projects', publicCtl.projects);
router.get('/public/stats', publicCtl.stats);
router.get('/public/categories', publicCtl.categories);
router.post('/public/contact', validate(contactRules), publicCtl.contact);

// ---------------------------------------------------------------------
// Dashboard numbers, notifications, messages (any logged-in user)
// ---------------------------------------------------------------------
router.get('/dashboard', authenticate, dashboard.get);

router.get('/notifications', authenticate, notification.list);
router.patch('/notifications/read-all', authenticate, notification.markAllRead);
router.patch('/notifications/:id/read', authenticate, notification.markRead);

router.get('/messages/conversations', authenticate, message.conversations);
router.get('/messages/:userId', authenticate, message.thread);
router.post('/messages', authenticate, validate(messageRules), message.send);

// ---------------------------------------------------------------------
// Complaints
// ---------------------------------------------------------------------
router.post('/complaints', authenticate, authorize('client', 'contractor', 'architect', 'worker', 'supplier', 'government'), validate(complaintRules), complaint.create);
router.get('/complaints/mine', authenticate, complaint.mine);
router.get('/complaints', authenticate, authorize('admin'), complaint.list);
router.patch('/complaints/:id', authenticate, authorize('admin'), validate(complaintResponseRules), complaint.respond);

// ---------------------------------------------------------------------
// Government: inspections & monitoring report
// ---------------------------------------------------------------------
router.post('/projects/:id/inspections', authenticate, authorize('government'), requireVerifiedOfficer, validate(inspectionRules), inspection.create);
router.get('/projects/:id/inspections', authenticate, inspection.listForProject);
router.get('/inspections', authenticate, authorize('government', 'admin'), requireVerifiedOfficer, inspection.listAll);
router.get('/government/report', authenticate, authorize('government', 'admin'), requireVerifiedOfficer, inspection.report);

// ---------------------------------------------------------------------
// Supplier: materials. Clients and contractors: orders
// ---------------------------------------------------------------------
router.get('/materials', authenticate, material.list);
router.post('/materials', authenticate, authorize('supplier'), validate(materialRules), material.create);
router.put('/materials/:id', authenticate, authorize('supplier'), validate(materialRules), material.update);
router.patch('/materials/:id/price', authenticate, authorize('supplier'), validate(priceRules), material.setPrice);
router.delete('/materials/:id', authenticate, authorize('supplier'), material.remove);

router.post('/orders', authenticate, authorize('client', 'contractor'), validate(orderRules), order.create);
router.get('/orders', authenticate, authorize('supplier', 'client', 'contractor'), order.list);
router.patch('/orders/:id/status', authenticate, authorize('supplier', 'client', 'contractor'), validate(orderStatusRules), order.updateStatus);

// ---------------------------------------------------------------------
// Workforce: contractors post openings, workers apply
// ---------------------------------------------------------------------
router.post('/work-openings', authenticate, authorize('contractor'), validate(openingRules), work.createOpening);
router.get('/work-openings', authenticate, authorize('worker', 'contractor'), work.listOpenings);
router.patch('/work-openings/:id/status', authenticate, authorize('contractor'), validate(openingStatusRules), work.setOpeningStatus);
router.get('/work-openings/:id/applications', authenticate, authorize('contractor'), work.listApplicants);
router.post('/work-openings/:id/apply', authenticate, authorize('worker'), validate(applyRules), work.apply);

router.get('/work-applications/mine', authenticate, authorize('worker'), work.mine);
router.patch('/work-applications/:id/decision', authenticate, authorize('contractor'), validate(decisionRules), work.decide);
router.patch('/work-applications/:id/withdraw', authenticate, authorize('worker'), work.withdraw);
router.patch('/work-applications/:id/work-status', authenticate, authorize('worker'), validate(workStatusRules), work.workStatus);

// ---------------------------------------------------------------------
// Architect: portfolio, design documents, design proposals
// ---------------------------------------------------------------------
router.post('/designs', authenticate, authorize('architect'), documentUpload.single('file'), validate(designFileRules), design.upload);
router.get('/designs', authenticate, authorize('architect'), design.listMine);
router.delete('/designs/:id', authenticate, authorize('architect'), design.remove);
router.get('/projects/:id/designs', authenticate, design.listForProject);

router.post('/projects/:id/design-proposals', authenticate, authorize('architect'), validate(designProposalRules), design.submitProposal);
router.get('/projects/:id/design-proposals', authenticate, authorize('client', 'admin'), design.listProposalsForProject);
router.get('/design-proposals/mine', authenticate, authorize('architect'), design.mineProposals);
router.patch('/design-proposals/:id/accept', authenticate, authorize('client'), design.acceptProposal);
router.patch('/design-proposals/:id/reject', authenticate, authorize('client'), design.rejectProposal);
router.patch('/design-proposals/:id/withdraw', authenticate, authorize('architect'), design.withdrawProposal);
router.get('/architect/clients', authenticate, authorize('architect'), design.clients);

// ---------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------
router.get('/admin/users', authenticate, authorize('admin'), admin.listUsers);
router.patch('/admin/users/:id/verify', authenticate, authorize('admin'), validate(verifyRules), admin.verifyUser);
router.patch('/admin/users/:id/active', authenticate, authorize('admin'), validate(activeRules), admin.setActive);
router.post('/admin/categories', authenticate, authorize('admin'), validate(categoryRules), admin.createCategory);
router.delete('/admin/categories/:id', authenticate, authorize('admin'), admin.deleteCategory);
router.get('/admin/contact-messages', authenticate, authorize('admin'), admin.contactMessages);

module.exports = router;
