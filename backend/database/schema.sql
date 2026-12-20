-- =====================================================================
-- NirmanSetu - Construction Management & Monitoring Platform
-- MySQL 8.x schema (idempotent: safe to run more than once)
-- Run:  mysql -u root -p < database/schema.sql      (or: npm run db:init)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS nirmansetu
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE nirmansetu;

-- ---------------------------------------------------------------------
-- Users & role profiles
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('client','contractor','architect','worker','supplier','government','admin') NOT NULL,
  phone         VARCHAR(20)  NULL,
  city          VARCHAR(80)  NULL,
  state         VARCHAR(80)  NULL,
  is_verified   TINYINT(1)   NOT NULL DEFAULT 0,
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role),
  KEY idx_users_city (city)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS client_profiles (
  user_id      INT UNSIGNED NOT NULL,
  organization VARCHAR(150) NULL,
  address      VARCHAR(255) NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_client_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contractor_profiles (
  user_id          INT UNSIGNED NOT NULL,
  company_name     VARCHAR(150) NULL,
  specialization   VARCHAR(150) NULL,
  experience_years TINYINT UNSIGNED NOT NULL DEFAULT 0,
  license_no       VARCHAR(80)  NULL,
  bio              TEXT NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_contractor_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS architect_profiles (
  user_id          INT UNSIGNED NOT NULL,
  firm_name        VARCHAR(150) NULL,
  specialization   VARCHAR(150) NULL,
  experience_years TINYINT UNSIGNED NOT NULL DEFAULT 0,
  registration_no  VARCHAR(80)  NULL,
  bio              TEXT NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_architect_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS worker_profiles (
  user_id          INT UNSIGNED NOT NULL,
  skill            VARCHAR(120) NULL,
  skills_detail    TEXT NULL,
  experience_years TINYINT UNSIGNED NOT NULL DEFAULT 0,
  daily_wage       DECIMAL(10,2) NULL,
  availability     ENUM('available','busy') NOT NULL DEFAULT 'available',
  PRIMARY KEY (user_id),
  CONSTRAINT fk_worker_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS supplier_profiles (
  user_id       INT UNSIGNED NOT NULL,
  business_name VARCHAR(150) NULL,
  gst_no        VARCHAR(30)  NULL,
  address       VARCHAR(255) NULL,
  description   TEXT NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_supplier_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS government_profiles (
  user_id     INT UNSIGNED NOT NULL,
  department  VARCHAR(150) NULL,
  designation VARCHAR(100) NULL,
  employee_id VARCHAR(50)  NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_government_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Categories (managed by admin)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(100) NOT NULL,
  type       ENUM('project','material') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_category (type, name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS projects (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  client_id           INT UNSIGNED NOT NULL,
  title               VARCHAR(180) NOT NULL,
  project_type        VARCHAR(100) NOT NULL,
  location            VARCHAR(180) NOT NULL,
  budget              DECIMAL(14,2) NOT NULL,
  description         TEXT NOT NULL,
  start_date          DATE NOT NULL,
  expected_end_date   DATE NOT NULL,
  status              ENUM('Pending','Proposal Received','Approved','In Progress','Completed','Cancelled')
                      NOT NULL DEFAULT 'Pending',
  progress            TINYINT UNSIGNED NOT NULL DEFAULT 0,
  contractor_id       INT UNSIGNED NULL,
  architect_id        INT UNSIGNED NULL,
  agreed_budget       DECIMAL(14,2) NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_projects_client (client_id),
  KEY idx_projects_contractor (contractor_id),
  KEY idx_projects_architect (architect_id),
  KEY idx_projects_status (status),
  CONSTRAINT chk_projects_progress CHECK (progress <= 100),
  CONSTRAINT chk_projects_dates CHECK (expected_end_date >= start_date),
  CONSTRAINT fk_projects_client FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_projects_contractor FOREIGN KEY (contractor_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_projects_architect FOREIGN KEY (architect_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS project_images (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id INT UNSIGNED NOT NULL,
  image_path VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pimg_project (project_id),
  CONSTRAINT fk_pimg_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Contractor proposals
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS proposals (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id       INT UNSIGNED NOT NULL,
  contractor_id    INT UNSIGNED NOT NULL,
  proposed_budget  DECIMAL(14,2) NOT NULL,
  duration_days    INT UNSIGNED NOT NULL,
  work_description TEXT NOT NULL,
  additional_details TEXT NULL,
  status           ENUM('pending','accepted','rejected','withdrawn') NOT NULL DEFAULT 'pending',
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_proposal_once (project_id, contractor_id),
  KEY idx_proposals_contractor (contractor_id),
  CONSTRAINT fk_proposals_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_proposals_contractor FOREIGN KEY (contractor_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Design proposals submitted by architects
CREATE TABLE IF NOT EXISTS design_proposals (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id    INT UNSIGNED NOT NULL,
  architect_id  INT UNSIGNED NOT NULL,
  title         VARCHAR(180) NOT NULL,
  description   TEXT NOT NULL,
  proposed_fee  DECIMAL(14,2) NOT NULL,
  duration_days INT UNSIGNED NOT NULL,
  status        ENUM('pending','accepted','rejected','withdrawn') NOT NULL DEFAULT 'pending',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_design_proposal_once (project_id, architect_id),
  KEY idx_dp_architect (architect_id),
  CONSTRAINT fk_dp_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_dp_architect FOREIGN KEY (architect_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Assignments & progress tracking
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS project_assignments (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id  INT UNSIGNED NOT NULL,
  user_id     INT UNSIGNED NOT NULL,
  role        ENUM('contractor','architect') NOT NULL,
  assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_assignment (project_id, role),
  KEY idx_assign_user (user_id),
  CONSTRAINT fk_assign_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_assign_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS project_progress (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id       INT UNSIGNED NOT NULL,
  updated_by       INT UNSIGNED NOT NULL,
  progress_percent TINYINT UNSIGNED NOT NULL,
  note             VARCHAR(500) NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_progress_project (project_id),
  CONSTRAINT chk_progress_percent CHECK (progress_percent <= 100),
  CONSTRAINT fk_progress_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_progress_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Architect portfolio & design documents
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS design_documents (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  architect_id INT UNSIGNED NOT NULL,
  project_id  INT UNSIGNED NULL,
  kind        ENUM('portfolio','document') NOT NULL DEFAULT 'document',
  title       VARCHAR(180) NOT NULL,
  description VARCHAR(500) NULL,
  file_path   VARCHAR(255) NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_dd_architect (architect_id),
  CONSTRAINT fk_dd_architect FOREIGN KEY (architect_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_dd_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Workforce: openings posted by contractors, applications by workers
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS work_openings (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id     INT UNSIGNED NOT NULL,
  contractor_id  INT UNSIGNED NOT NULL,
  title          VARCHAR(150) NOT NULL,
  skill_required VARCHAR(120) NOT NULL,
  workers_needed SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  daily_wage     DECIMAL(10,2) NOT NULL,
  description    TEXT NULL,
  status         ENUM('open','closed') NOT NULL DEFAULT 'open',
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_wo_project (project_id),
  KEY idx_wo_contractor (contractor_id),
  CONSTRAINT fk_wo_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_wo_contractor FOREIGN KEY (contractor_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS work_applications (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  opening_id INT UNSIGNED NOT NULL,
  worker_id  INT UNSIGNED NOT NULL,
  message    VARCHAR(500) NULL,
  status     ENUM('pending','accepted','rejected','in_progress','completed','withdrawn') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_application_once (opening_id, worker_id),
  KEY idx_wa_worker (worker_id),
  CONSTRAINT fk_wa_opening FOREIGN KEY (opening_id) REFERENCES work_openings(id) ON DELETE CASCADE,
  CONSTRAINT fk_wa_worker FOREIGN KEY (worker_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Suppliers: materials & orders
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS materials (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  supplier_id INT UNSIGNED NOT NULL,
  name        VARCHAR(150) NOT NULL,
  category    VARCHAR(100) NOT NULL,
  unit        VARCHAR(30)  NOT NULL,
  price       DECIMAL(12,2) NOT NULL,
  stock       INT UNSIGNED NOT NULL DEFAULT 0,
  description VARCHAR(500) NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_materials_supplier (supplier_id),
  KEY idx_materials_category (category),
  CONSTRAINT fk_materials_supplier FOREIGN KEY (supplier_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  material_id      INT UNSIGNED NOT NULL,
  supplier_id      INT UNSIGNED NOT NULL,
  buyer_id         INT UNSIGNED NOT NULL,
  project_id       INT UNSIGNED NULL,
  quantity         INT UNSIGNED NOT NULL,
  unit_price       DECIMAL(12,2) NOT NULL,
  total_price      DECIMAL(14,2) NOT NULL,
  delivery_address VARCHAR(255) NOT NULL,
  note             VARCHAR(500) NULL,
  status           ENUM('requested','confirmed','shipped','delivered','rejected','cancelled') NOT NULL DEFAULT 'requested',
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_orders_supplier (supplier_id),
  KEY idx_orders_buyer (buyer_id),
  CONSTRAINT fk_orders_material FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE,
  CONSTRAINT fk_orders_supplier FOREIGN KEY (supplier_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_orders_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_orders_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Communication
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS messages (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  sender_id   INT UNSIGNED NOT NULL,
  receiver_id INT UNSIGNED NOT NULL,
  content     TEXT NOT NULL,
  is_read     TINYINT(1) NOT NULL DEFAULT 0,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_msg_pair (sender_id, receiver_id),
  KEY idx_msg_receiver (receiver_id, is_read),
  CONSTRAINT fk_msg_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_msg_receiver FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  title      VARCHAR(160) NOT NULL,
  message    VARCHAR(500) NOT NULL,
  type       VARCHAR(40)  NOT NULL DEFAULT 'info',
  link       VARCHAR(160) NULL,
  is_read    TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_user (user_id, is_read),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contact_messages (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(120) NOT NULL,
  email      VARCHAR(160) NOT NULL,
  subject    VARCHAR(160) NOT NULL,
  message    TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Complaints & government inspections
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS complaints (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       INT UNSIGNED NOT NULL,
  project_id    INT UNSIGNED NULL,
  subject       VARCHAR(160) NOT NULL,
  description   TEXT NOT NULL,
  status        ENUM('open','in_review','resolved','rejected') NOT NULL DEFAULT 'open',
  admin_response VARCHAR(500) NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_complaints_user (user_id),
  KEY idx_complaints_status (status),
  CONSTRAINT fk_complaints_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_complaints_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inspection_records (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id      INT UNSIGNED NOT NULL,
  officer_id      INT UNSIGNED NOT NULL,
  inspection_date DATE NOT NULL,
  result          ENUM('passed','needs_attention','failed') NOT NULL,
  remarks         TEXT NOT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_insp_project (project_id),
  KEY idx_insp_officer (officer_id),
  CONSTRAINT fk_insp_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_insp_officer FOREIGN KEY (officer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
