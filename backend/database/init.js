/**
 * Database setup script.
 *   npm run db:init         -> creates the database/tables (if missing), seeds admin + categories
 *   npm run db:seed-demo    -> same, plus demo users and sample projects for presentations
 *
 * Safe to run more than once: it never drops or overwrites existing data.
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const DB_NAME = process.env.DB_NAME || 'nirmansetu';
const DEMO_PASSWORD = 'Demo@1234'; // for demo accounts only

const PROJECT_CATEGORIES = ['Residential', 'Commercial', 'Industrial', 'Infrastructure', 'Renovation', 'Interior'];
const MATERIAL_CATEGORIES = ['Cement', 'Steel', 'Bricks', 'Sand & Aggregates', 'Tiles', 'Electrical', 'Plumbing', 'Paint'];

async function main() {
  if (!/^\w+$/.test(DB_NAME)) throw new Error('DB_NAME may contain only letters, numbers and underscores');
  if (!process.env.DB_HOST || !process.env.DB_USER) throw new Error('DB_HOST / DB_USER missing in .env');

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  try {
    // 1. Schema (CREATE ... IF NOT EXISTS, so existing tables and data are untouched)
    const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8').replace(/\bnirmansetu\b/g, DB_NAME);
    await conn.query(sql);
    await conn.query(`USE \`${DB_NAME}\``);
    console.log(`[init] Database "${DB_NAME}" and tables are ready`);

    // 2. Admin account
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@nirmansetu.com').toLowerCase();
    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [adminEmail]);
    if (existing.length) {
      console.log(`[init] Admin already exists: ${adminEmail}`);
    } else {
      const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@12345', 10);
      await conn.query("INSERT INTO users (name, email, password_hash, role, is_verified) VALUES (?,?,?,'admin',1)", [
        process.env.ADMIN_NAME || 'Platform Admin',
        adminEmail,
        hash,
      ]);
      console.log(`[init] Admin created: ${adminEmail} (password from ADMIN_PASSWORD in .env)`);
    }

    // 3. Categories
    for (const name of PROJECT_CATEGORIES) await conn.query("INSERT IGNORE INTO categories (name, type) VALUES (?, 'project')", [name]);
    for (const name of MATERIAL_CATEGORIES) await conn.query("INSERT IGNORE INTO categories (name, type) VALUES (?, 'material')", [name]);
    console.log('[init] Categories ready');

    // 4. Optional demo data
    if (process.argv.includes('--demo')) {
      await seedDemo(conn);
      await seedDemoExtras(conn);
    }

    console.log('[init] Done');
  } finally {
    await conn.end();
  }
}

async function seedDemo(conn) {
  const [already] = await conn.query("SELECT id FROM users WHERE email = 'client@demo.com'");
  if (already.length) return console.log('[demo] Demo data already present, skipping');

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const mk = async (role, name, city, state) => {
    const [r] = await conn.query(
      'INSERT INTO users (name, email, password_hash, role, phone, city, state, is_verified) VALUES (?,?,?,?,?,?,?,1)',
      [name, `${role}@demo.com`, hash, role, '9876543210', city, state]
    );
    return r.insertId;
  };

  const client = await mk('client', 'Rohan Mehta', 'Ahmedabad', 'Gujarat');
  const contractor = await mk('contractor', 'Vikram Sharma', 'Ahmedabad', 'Gujarat');
  const architect = await mk('architect', 'Aarav Desai', 'Surat', 'Gujarat');
  const worker = await mk('worker', 'Ramesh Patel', 'Vadodara', 'Gujarat');
  const supplier = await mk('supplier', 'Kiran Shah', 'Rajkot', 'Gujarat');
  const officer = await mk('government', 'Neha Joshi', 'Gandhinagar', 'Gujarat');

  await conn.query('INSERT INTO client_profiles (user_id, organization, address) VALUES (?,?,?)', [client, 'Mehta Infra Pvt Ltd', 'SG Highway, Ahmedabad']);
  await conn.query(
    'INSERT INTO contractor_profiles (user_id, company_name, specialization, experience_years, license_no, bio) VALUES (?,?,?,?,?,?)',
    [contractor, 'Sharma Constructions', 'Residential & Commercial', 12, 'GJ-CON-1042', 'Delivering quality buildings on time for over a decade.']
  );
  await conn.query(
    'INSERT INTO architect_profiles (user_id, firm_name, specialization, experience_years, registration_no, bio) VALUES (?,?,?,?,?,?)',
    [architect, 'Studio Aarav', 'Sustainable Design', 8, 'CA/2015/1234', 'Modern, eco-friendly residential and commercial design.']
  );
  await conn.query(
    'INSERT INTO worker_profiles (user_id, skill, skills_detail, experience_years, daily_wage) VALUES (?,?,?,?,?)',
    [worker, 'Mason', 'Brickwork, plastering, tiling', 6, 900]
  );
  await conn.query('INSERT INTO supplier_profiles (user_id, business_name, gst_no, address, description) VALUES (?,?,?,?,?)', [
    supplier, 'Shree Cement & Steel', '24ABCDE1234F1Z5', 'GIDC Rajkot', 'Cement, steel and bricks at wholesale prices.',
  ]);
  await conn.query('INSERT INTO government_profiles (user_id, department, designation, employee_id) VALUES (?,?,?,?)', [
    officer, 'Urban Development Department', 'Assistant Engineer', 'UDD-2041',
  ]);

  const addProject = async (title, type, location, budget, desc, start, end, status = 'Pending', extra = {}) => {
    const [r] = await conn.query(
      `INSERT INTO projects (client_id, title, project_type, location, budget, description, start_date, expected_end_date,
                             status, progress, contractor_id, agreed_budget) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [client, title, type, location, budget, desc, start, end, status, extra.progress || 0, extra.contractor || null, extra.agreed || null]
    );
    return r.insertId;
  };

  await addProject('Green Valley Apartments', 'Residential', 'Satellite, Ahmedabad', 12000000,
    'Construction of a 4-floor apartment building with 16 flats and parking.', '2027-01-10', '2027-12-20');

  const bridge = await addProject('Riverfront Bridge Repair', 'Infrastructure', 'Vadodara', 25000000,
    'Structural repair and strengthening of a 120m river bridge.', '2027-01-05', '2027-09-30', 'Proposal Received');
  await conn.query(
    "INSERT INTO proposals (project_id, contractor_id, proposed_budget, duration_days, work_description, additional_details) VALUES (?,?,?,?,?,?)",
    [bridge, contractor, 24200000, 240, 'Complete structural repair using certified materials and a 12-member crew.', 'One-year defect warranty included.']
  );

  const mall = await addProject('City Mall Renovation', 'Commercial', 'Surat', 8500000,
    'Interior renovation and facade upgrade of a 3-storey shopping mall.', '2026-10-01', '2027-03-31', 'In Progress',
    { progress: 40, contractor, agreed: 8200000 });
  await conn.query(
    "INSERT INTO proposals (project_id, contractor_id, proposed_budget, duration_days, work_description, status) VALUES (?,?,?,?,?, 'accepted')",
    [mall, contractor, 8200000, 180, 'Facade, flooring, electrical and interior finishing.']
  );
  await conn.query("INSERT INTO project_assignments (project_id, user_id, role) VALUES (?, ?, 'contractor')", [mall, contractor]);
  await conn.query('INSERT INTO project_progress (project_id, updated_by, progress_percent, note) VALUES (?,?,?,?)', [mall, contractor, 20, 'Demolition and site preparation complete']);
  await conn.query('INSERT INTO project_progress (project_id, updated_by, progress_percent, note) VALUES (?,?,?,?)', [mall, contractor, 40, 'Facade work and electrical wiring done']);
  await conn.query(
    "INSERT INTO inspection_records (project_id, officer_id, inspection_date, result, remarks) VALUES (?,?,'2026-11-20','passed','Safety norms followed; site is well managed.')",
    [mall, officer]
  );

  const mat = [
    ['OPC 53 Grade Cement', 'Cement', 'bag (50 kg)', 380, 1500],
    ['TMT Steel Bar Fe500', 'Steel', 'kg', 62, 20000],
    ['Red Clay Bricks', 'Bricks', '1000 pcs', 7500, 80],
  ];
  for (const [name, cat, unit, price, stock] of mat) {
    await conn.query('INSERT INTO materials (supplier_id, name, category, unit, price, stock) VALUES (?,?,?,?,?,?)', [supplier, name, cat, unit, price, stock]);
  }

  console.log('[demo] Demo accounts created: client@demo.com, contractor@demo.com, architect@demo.com,');
  console.log('[demo]   worker@demo.com, supplier@demo.com, government@demo.com');
  console.log('[demo] Sample projects: 3 (Pending, Proposal Received, In Progress)');
}

/**
 * Sample data for the architect, worker and supplier modules.
 * Safe to run on a database that already has the base demo data: every block checks first and only adds what is missing.
 */
async function seedDemoExtras(conn) {
  const id = async (email) => (await conn.query('SELECT id FROM users WHERE email = ?', [email]))[0][0]?.id;
  const client = await id('client@demo.com');
  const contractor = await id('contractor@demo.com');
  const architect = await id('architect@demo.com');
  const supplier = await id('supplier@demo.com');
  if (!client || !contractor || !architect || !supplier) return;

  const [[mall]] = await conn.query("SELECT id FROM projects WHERE title = 'City Mall Renovation' AND client_id = ?", [client]);
  const [[green]] = await conn.query("SELECT id FROM projects WHERE title = 'Green Valley Apartments' AND client_id = ?", [client]);

  if (mall) {
    const [[o]] = await conn.query('SELECT COUNT(*) AS n FROM work_openings WHERE project_id = ?', [mall.id]);
    if (!o.n) {
      await conn.query(
        'INSERT INTO work_openings (project_id, contractor_id, title, skill_required, workers_needed, daily_wage, description) VALUES (?,?,?,?,?,?,?)',
        [mall.id, contractor, 'Mason for facade work', 'Mason', 4, 900, 'Brickwork and plastering for the mall facade. Work for 3 months.']
      );
      await conn.query(
        'INSERT INTO work_openings (project_id, contractor_id, title, skill_required, workers_needed, daily_wage, description) VALUES (?,?,?,?,?,?,?)',
        [mall.id, contractor, 'Electrician for wiring', 'Electrician', 2, 1100, 'Internal wiring and fitting of the ground and first floor.']
      );
      console.log('[demo] Added 2 work openings');
    }
  }

  if (green) {
    const [[d]] = await conn.query('SELECT COUNT(*) AS n FROM design_proposals WHERE project_id = ?', [green.id]);
    if (!d.n) {
      await conn.query(
        'INSERT INTO design_proposals (project_id, architect_id, title, description, proposed_fee, duration_days) VALUES (?,?,?,?,?,?)',
        [green.id, architect, 'Eco-friendly apartment design', 'Complete architectural drawings with rainwater harvesting, solar-ready roof and natural ventilation.', 450000, 45]
      );
      console.log('[demo] Added 1 design proposal');
    }
  }

  const [[ord]] = await conn.query('SELECT COUNT(*) AS n FROM orders WHERE buyer_id = ?', [client]);
  if (!ord.n) {
    const [[cement]] = await conn.query("SELECT id, price FROM materials WHERE supplier_id = ? AND name LIKE 'OPC%' LIMIT 1", [supplier]);
    if (cement) {
      await conn.query(
        'INSERT INTO orders (material_id, supplier_id, buyer_id, project_id, quantity, unit_price, total_price, delivery_address, note) VALUES (?,?,?,?,?,?,?,?,?)',
        [cement.id, supplier, client, mall ? mall.id : null, 100, cement.price, cement.price * 100, 'City Mall site, Surat', 'Please deliver before Monday']
      );
      console.log('[demo] Added 1 material order request');
    }
  }
}

main().catch((err) => {
  console.error('[init] Failed:', err.code || '', err.message);
  process.exit(1);
});
