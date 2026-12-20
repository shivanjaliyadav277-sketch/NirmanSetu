/**
 * Role -> profile table + editable columns.
 * Column names are whitelisted here, so they are safe to interpolate into SQL.
 */
const ROLE_PROFILES = {
  client: { table: 'client_profiles', fields: ['organization', 'address'] },
  contractor: {
    table: 'contractor_profiles',
    fields: ['company_name', 'specialization', 'experience_years', 'license_no', 'bio'],
  },
  architect: {
    table: 'architect_profiles',
    fields: ['firm_name', 'specialization', 'experience_years', 'registration_no', 'bio'],
  },
  worker: {
    table: 'worker_profiles',
    fields: ['skill', 'skills_detail', 'experience_years', 'daily_wage', 'availability'],
  },
  supplier: { table: 'supplier_profiles', fields: ['business_name', 'gst_no', 'address', 'description'] },
  government: { table: 'government_profiles', fields: ['department', 'designation', 'employee_id'] },
  admin: null,
};

const REGISTERABLE_ROLES = ['client', 'contractor', 'architect', 'worker', 'supplier', 'government'];
// Roles that must be verified by an admin. Clients are trusted on sign-up.
const NEEDS_VERIFICATION = ['contractor', 'architect', 'worker', 'supplier', 'government'];
const PROFESSIONAL_ROLES = ['contractor', 'architect', 'worker', 'supplier'];

module.exports = { ROLE_PROFILES, REGISTERABLE_ROLES, NEEDS_VERIFICATION, PROFESSIONAL_ROLES };
