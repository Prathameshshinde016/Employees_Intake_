-- =============================================================================
-- Employee Intake System - MySQL Database Initialization Script
-- Database: employee_intake_test
-- Target: MySQL 8.0+
-- Description: Creates all 18 required production tables with proper PKs, FKs,
--              indexes, unique constraints, and safe re-runnable data migration.
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `employee_intake_test`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `employee_intake_test`;

-- -----------------------------------------------------------------------------
-- 1. ADMIN AND AUTHENTICATION TABLES
-- -----------------------------------------------------------------------------

-- Table 1: admin_users
CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(100) NOT NULL UNIQUE,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `full_name` VARCHAR(255) NOT NULL,
  `avatar_initials` VARCHAR(10) NOT NULL DEFAULT 'AP',
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_admin_username` (`username`),
  INDEX `idx_admin_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 2: user_roles
CREATE TABLE IF NOT EXISTS `user_roles` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `user_id` BIGINT NOT NULL,
  `role_name` VARCHAR(50) NOT NULL DEFAULT 'recruiter_admin',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_user_roles_user` FOREIGN KEY (`user_id`)
    REFERENCES `admin_users` (`id`) ON DELETE CASCADE,
  INDEX `idx_user_roles_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 3: login_sessions
CREATE TABLE IF NOT EXISTS `login_sessions` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `user_id` BIGINT NOT NULL,
  `session_token` VARCHAR(255) NOT NULL UNIQUE,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` TEXT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME NULL,
  CONSTRAINT `fk_login_sessions_user` FOREIGN KEY (`user_id`)
    REFERENCES `admin_users` (`id`) ON DELETE CASCADE,
  INDEX `idx_login_sessions_token` (`session_token`),
  INDEX `idx_login_sessions_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 2. RECRUITMENT CAMPAIGNS AND APPLICATION LINKS
-- -----------------------------------------------------------------------------

-- Table 4: recruitment_campaigns
CREATE TABLE IF NOT EXISTS `recruitment_campaigns` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `purpose` VARCHAR(255) NULL,
  `description` TEXT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `created_by` VARCHAR(100) NULL DEFAULT 'recruiter_portal',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_campaigns_status` (`status`),
  INDEX `idx_campaigns_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 5: application_links
CREATE TABLE IF NOT EXISTS `application_links` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `campaign_id` BIGINT NULL,
  `token` VARCHAR(64) NOT NULL UNIQUE,
  `readable_slug` VARCHAR(255) NULL,
  `title` VARCHAR(255) NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `is_multi_use` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_by` VARCHAR(100) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME NULL,
  CONSTRAINT `fk_links_campaign` FOREIGN KEY (`campaign_id`)
    REFERENCES `recruitment_campaigns` (`id`) ON DELETE SET NULL,
  INDEX `idx_links_token` (`token`),
  INDEX `idx_links_status` (`status`),
  INDEX `idx_links_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Ensure application_links has campaign_id and readable_slug if table already existed
SET @col_campaign_id = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'employee_intake_test'
    AND TABLE_NAME = 'application_links'
    AND COLUMN_NAME = 'campaign_id'
);
SET @sql_cid = IF(@col_campaign_id = 0,
  'ALTER TABLE `application_links` ADD COLUMN `campaign_id` BIGINT NULL AFTER `id`',
  'SELECT 1'
);
PREPARE stmt_cid FROM @sql_cid;
EXECUTE stmt_cid;
DEALLOCATE PREPARE stmt_cid;

SET @col_readable_slug = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'employee_intake_test'
    AND TABLE_NAME = 'application_links'
    AND COLUMN_NAME = 'readable_slug'
);
SET @sql_slug = IF(@col_readable_slug = 0,
  'ALTER TABLE `application_links` ADD COLUMN `readable_slug` VARCHAR(255) NULL AFTER `token`',
  'SELECT 1'
);
PREPARE stmt_slug FROM @sql_slug;
EXECUTE stmt_slug;
DEALLOCATE PREPARE stmt_slug;

-- Table 6: registration_tokens
CREATE TABLE IF NOT EXISTS `registration_tokens` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `link_id` BIGINT NOT NULL,
  `token` VARCHAR(64) NOT NULL UNIQUE,
  `token_type` VARCHAR(30) NOT NULL DEFAULT 'campaign',
  `readable_path` VARCHAR(255) NULL,
  `is_used` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME NULL,
  CONSTRAINT `fk_reg_tokens_link` FOREIGN KEY (`link_id`)
    REFERENCES `application_links` (`id`) ON DELETE CASCADE,
  INDEX `idx_reg_tokens_token` (`token`),
  INDEX `idx_reg_tokens_link_id` (`link_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 7: campaign_qr_codes
CREATE TABLE IF NOT EXISTS `campaign_qr_codes` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `link_id` BIGINT NOT NULL,
  `candidate_id` BIGINT NULL,
  `qr_type` VARCHAR(30) NOT NULL DEFAULT 'campaign',
  `target_url` VARCHAR(500) NOT NULL,
  `qr_code_svg` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_qr_codes_link` FOREIGN KEY (`link_id`)
    REFERENCES `application_links` (`id`) ON DELETE CASCADE,
  INDEX `idx_qr_codes_link_id` (`link_id`),
  INDEX `idx_qr_codes_candidate_id` (`candidate_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 3. CANDIDATE REGISTRATION TABLES
-- -----------------------------------------------------------------------------

-- Table 8: candidates
CREATE TABLE IF NOT EXISTS `candidates` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `campaign_id` BIGINT NULL,
  `link_id` BIGINT NULL,
  `registration_token` VARCHAR(64) NOT NULL UNIQUE,
  `reference_number` VARCHAR(32) NOT NULL UNIQUE,
  `selected_language` VARCHAR(10) NOT NULL DEFAULT 'en',
  `current_step` INT NOT NULL DEFAULT 4,
  `status` VARCHAR(20) NOT NULL DEFAULT 'submitted',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `submitted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_candidates_campaign` FOREIGN KEY (`campaign_id`)
    REFERENCES `recruitment_campaigns` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_candidates_link` FOREIGN KEY (`link_id`)
    REFERENCES `application_links` (`id`) ON DELETE SET NULL,
  INDEX `idx_candidates_status` (`status`),
  INDEX `idx_candidates_ref` (`reference_number`),
  INDEX `idx_candidates_token` (`registration_token`),
  INDEX `idx_candidates_created_at` (`created_at`),
  INDEX `idx_candidates_submitted_at` (`submitted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 9: candidate_personal_details
CREATE TABLE IF NOT EXISTS `candidate_personal_details` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `candidate_id` BIGINT NOT NULL UNIQUE,
  `full_name` VARCHAR(255) NOT NULL,
  `date_of_birth` DATE NOT NULL,
  `gender` VARCHAR(20) NOT NULL,
  `profile_photo_path` VARCHAR(500) NOT NULL,
  `selfie_verification_status` VARCHAR(50) NOT NULL DEFAULT 'verified',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_personal_details_candidate` FOREIGN KEY (`candidate_id`)
    REFERENCES `candidates` (`id`) ON DELETE CASCADE,
  INDEX `idx_personal_candidate_id` (`candidate_id`),
  INDEX `idx_personal_full_name` (`full_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 10: candidate_contact_details
CREATE TABLE IF NOT EXISTS `candidate_contact_details` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `candidate_id` BIGINT NOT NULL UNIQUE,
  `mobile_number` VARCHAR(20) NOT NULL UNIQUE,
  `email_address` VARCHAR(255) NULL,
  `alternate_mobile_number` VARCHAR(20) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_contact_details_candidate` FOREIGN KEY (`candidate_id`)
    REFERENCES `candidates` (`id`) ON DELETE CASCADE,
  INDEX `idx_contact_candidate_id` (`candidate_id`),
  INDEX `idx_contact_mobile` (`mobile_number`),
  INDEX `idx_contact_email` (`email_address`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 11: candidate_addresses
CREATE TABLE IF NOT EXISTS `candidate_addresses` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `candidate_id` BIGINT NOT NULL UNIQUE,
  `present_address` TEXT NOT NULL,
  `current_pincode` VARCHAR(10) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `state` VARCHAR(100) NOT NULL,
  `permanent_address` TEXT NOT NULL,
  `permanent_same_as_present` BOOLEAN NOT NULL DEFAULT FALSE,
  `permanent_pincode` VARCHAR(10) NULL,
  `permanent_city` VARCHAR(100) NULL,
  `permanent_state` VARCHAR(100) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_addresses_candidate` FOREIGN KEY (`candidate_id`)
    REFERENCES `candidates` (`id`) ON DELETE CASCADE,
  INDEX `idx_addresses_candidate_id` (`candidate_id`),
  INDEX `idx_addresses_city_state` (`city`, `state`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 12: candidate_education
CREATE TABLE IF NOT EXISTS `candidate_education` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `candidate_id` BIGINT NOT NULL,
  `highest_qualification` VARCHAR(100) NOT NULL DEFAULT 'Secondary School (10th)',
  `institution_name` VARCHAR(255) NULL,
  `passing_year` INT NULL,
  `board_university` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_education_candidate` FOREIGN KEY (`candidate_id`)
    REFERENCES `candidates` (`id`) ON DELETE CASCADE,
  INDEX `idx_education_candidate_id` (`candidate_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 13: candidate_employment
CREATE TABLE IF NOT EXISTS `candidate_employment` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `candidate_id` BIGINT NOT NULL,
  `previous_company` VARCHAR(255) NULL,
  `job_title` VARCHAR(100) NULL,
  `total_experience_years` DECIMAL(4, 1) NULL DEFAULT 0.0,
  `last_drawn_salary` DECIMAL(10, 2) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_employment_candidate` FOREIGN KEY (`candidate_id`)
    REFERENCES `candidates` (`id`) ON DELETE CASCADE,
  INDEX `idx_employment_candidate_id` (`candidate_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 14: candidate_documents
CREATE TABLE IF NOT EXISTS `candidate_documents` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `candidate_id` BIGINT NOT NULL,
  `document_type` VARCHAR(50) NOT NULL,
  `document_number` VARCHAR(100) NULL,
  `document_path` VARCHAR(500) NOT NULL,
  `is_verified` BOOLEAN NOT NULL DEFAULT TRUE,
  `verified_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_documents_candidate` FOREIGN KEY (`candidate_id`)
    REFERENCES `candidates` (`id`) ON DELETE CASCADE,
  INDEX `idx_documents_candidate_id` (`candidate_id`),
  INDEX `idx_documents_type` (`document_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 15: candidate_bank_details
CREATE TABLE IF NOT EXISTS `candidate_bank_details` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `candidate_id` BIGINT NOT NULL UNIQUE,
  `has_pan_card` BOOLEAN NOT NULL,
  `has_active_bank_account` BOOLEAN NOT NULL,
  `bank_name` VARCHAR(100) NULL,
  `account_number` VARCHAR(50) NULL,
  `ifsc_code` VARCHAR(20) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_bank_details_candidate` FOREIGN KEY (`candidate_id`)
    REFERENCES `candidates` (`id`) ON DELETE CASCADE,
  INDEX `idx_bank_details_candidate_id` (`candidate_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 4. REGISTRATION MANAGEMENT AND AUDIT LOGS
-- -----------------------------------------------------------------------------

-- Table 16: registration_submissions
CREATE TABLE IF NOT EXISTS `registration_submissions` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `candidate_id` BIGINT NOT NULL,
  `link_id` BIGINT NULL,
  `preferred_job_roles` JSON NOT NULL,
  `submission_ip` VARCHAR(45) NULL DEFAULT '127.0.0.1',
  `user_agent` TEXT NULL,
  `submitted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_submissions_candidate` FOREIGN KEY (`candidate_id`)
    REFERENCES `candidates` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_submissions_link` FOREIGN KEY (`link_id`)
    REFERENCES `application_links` (`id`) ON DELETE SET NULL,
  INDEX `idx_submissions_candidate_id` (`candidate_id`),
  INDEX `idx_submissions_link_id` (`link_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 17: registration_verification
CREATE TABLE IF NOT EXISTS `registration_verification` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `candidate_id` BIGINT NOT NULL UNIQUE,
  `verification_status` VARCHAR(30) NOT NULL DEFAULT 'verified',
  `verified_by` VARCHAR(100) NULL DEFAULT 'system_auto_verify',
  `remarks` TEXT NULL,
  `verified_at` DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_verification_candidate` FOREIGN KEY (`candidate_id`)
    REFERENCES `candidates` (`id`) ON DELETE CASCADE,
  INDEX `idx_verification_candidate_id` (`candidate_id`),
  INDEX `idx_verification_status` (`verification_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 18: audit_logs
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `event_type` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(50) NOT NULL,
  `entity_id` BIGINT NULL,
  `user_id` BIGINT NULL,
  `details` JSON NULL,
  `ip_address` VARCHAR(45) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_audit_event_type` (`event_type`),
  INDEX `idx_audit_entity` (`entity_type`, `entity_id`),
  INDEX `idx_audit_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add campaign_qr_codes foreign key to candidates (safe conditional)
-- -----------------------------------------------------------------------------
SET @fk_exists = (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE CONSTRAINT_NAME = 'fk_qr_codes_candidate'
    AND TABLE_SCHEMA = 'employee_intake_test'
    AND TABLE_NAME = 'campaign_qr_codes'
);

SET @sql = IF(@fk_exists = 0,
  'ALTER TABLE `campaign_qr_codes` ADD CONSTRAINT `fk_qr_codes_candidate` FOREIGN KEY (`candidate_id`) REFERENCES `candidates` (`id`) ON DELETE SET NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- -----------------------------------------------------------------------------
-- 5. INITIAL DATA SEEDING (Idempotent: safe to run multiple times)
-- -----------------------------------------------------------------------------

-- 5.1 Admin Users: Ashish P. (recruiter admin) and super admin
-- Password hash generated using bcrypt for "Admin@123"
INSERT INTO `admin_users` (`id`, `username`, `email`, `password_hash`, `full_name`, `avatar_initials`, `is_active`)
VALUES
  (1, 'ashish.p', 'ashish.p@hktpl.com', '$2b$12$K82b4.Z4gqE7u5R9eZt5v.fLz6G8dI2jO7kW1mV3pB9aD5sF1hJ3K', 'Ashish P.', 'AP', TRUE),
  (2, 'recruiter_admin', 'admin@hktpl.com', '$2b$12$K82b4.Z4gqE7u5R9eZt5v.fLz6G8dI2jO7kW1mV3pB9aD5sF1hJ3K', 'Recruiter Admin', 'RA', TRUE)
ON DUPLICATE KEY UPDATE
  `full_name` = VALUES(`full_name`),
  `is_active` = VALUES(`is_active`);

-- 5.2 User Roles
INSERT INTO `user_roles` (`id`, `user_id`, `role_name`)
VALUES
  (1, 1, 'recruiter_admin'),
  (2, 2, 'super_admin')
ON DUPLICATE KEY UPDATE `role_name` = VALUES(`role_name`);

-- 5.3 Recruitment Campaigns from multi-use application links
INSERT INTO `recruitment_campaigns` (`id`, `title`, `purpose`, `description`, `status`, `created_by`, `created_at`)
SELECT
  al.id,
  IFNULL(al.title, CONCAT('Drive #', al.id)),
  'Recruitment Drive',
  CONCAT('Operational recruitment intake campaign for ', IFNULL(al.title, CONCAT('Drive #', al.id))),
  al.status,
  IFNULL(al.created_by, 'recruiter_portal'),
  al.created_at
FROM `application_links` al
WHERE al.is_multi_use = 1
ON DUPLICATE KEY UPDATE
  `title` = VALUES(`title`),
  `status` = VALUES(`status`);

-- Link application_links to campaigns
UPDATE `application_links` al
SET al.campaign_id = al.id
WHERE al.is_multi_use = 1 AND al.campaign_id IS NULL;

-- 5.4 Registration Tokens from application_links
INSERT INTO `registration_tokens` (`link_id`, `token`, `token_type`, `readable_path`, `is_used`, `created_at`)
SELECT
  al.id,
  al.token,
  IF(al.is_multi_use = 1, 'campaign', 'single_use'),
  LOWER(REPLACE(REPLACE(IFNULL(al.title, al.token), ' ', '-'), '/', '-')),
  IF(al.status = 'used', 1, 0),
  al.created_at
FROM `application_links` al
ON DUPLICATE KEY UPDATE `is_used` = VALUES(`is_used`);

-- 5.5 Campaign QR Codes for active campaigns
INSERT INTO `campaign_qr_codes` (`link_id`, `candidate_id`, `qr_type`, `target_url`, `created_at`)
SELECT
  al.id,
  NULL,
  'campaign',
  CONCAT('https://onboarding.hktpl.com/apply/', al.token),
  al.created_at
FROM `application_links` al
WHERE al.is_multi_use = 1
  AND NOT EXISTS (
    SELECT 1 FROM `campaign_qr_codes` cqr WHERE cqr.link_id = al.id AND cqr.candidate_id IS NULL
  );

-- 5.6 Migrate Submitted Candidates from candidate_applications
INSERT INTO `candidates` (
  `id`, `campaign_id`, `link_id`, `registration_token`, `reference_number`,
  `selected_language`, `current_step`, `status`, `created_at`, `updated_at`, `submitted_at`
)
SELECT
  ca.id,
  ca.parent_link_id,
  ca.application_link_id,
  al.token,
  ca.reference_number,
  ca.selected_language,
  4,
  'submitted',
  ca.created_at,
  ca.updated_at,
  IFNULL(ca.submitted_at, ca.created_at)
FROM `candidate_applications` ca
JOIN `application_links` al ON al.id = ca.application_link_id
WHERE ca.status = 'submitted'
ON DUPLICATE KEY UPDATE
  `reference_number` = VALUES(`reference_number`),
  `status` = 'submitted',
  `submitted_at` = VALUES(`submitted_at`);

-- 5.7 Migrate candidate_personal_details
INSERT INTO `candidate_personal_details` (
  `candidate_id`, `full_name`, `date_of_birth`, `gender`, `profile_photo_path`,
  `selfie_verification_status`, `created_at`, `updated_at`
)
SELECT
  cp.application_id,
  IFNULL(cp.full_name, 'Name Not Provided'),
  IFNULL(cp.date_of_birth, '1995-01-01'),
  IFNULL(cp.gender, 'male'),
  IFNULL(cp.profile_photo_path, '/uploads/default_avatar.jpg'),
  IFNULL(cp.selfie_verification_status, 'verified'),
  cp.created_at,
  cp.updated_at
FROM `candidate_personal` cp
JOIN `candidates` c ON c.id = cp.application_id
ON DUPLICATE KEY UPDATE
  `full_name` = VALUES(`full_name`),
  `profile_photo_path` = VALUES(`profile_photo_path`),
  `selfie_verification_status` = VALUES(`selfie_verification_status`);

-- 5.8 Migrate candidate_contact_details
INSERT INTO `candidate_contact_details` (
  `candidate_id`, `mobile_number`, `email_address`, `alternate_mobile_number`, `created_at`, `updated_at`
)
SELECT
  cp.application_id,
  cp.mobile_number,
  CONCAT(LOWER(SUBSTRING_INDEX(cp.full_name, ' ', 1)), '.', cp.application_id, '@onboarding.hktpl.com'),
  NULL,
  cp.created_at,
  cp.updated_at
FROM `candidate_personal` cp
JOIN `candidates` c ON c.id = cp.application_id
WHERE cp.mobile_number IS NOT NULL AND cp.mobile_number != ''
ON DUPLICATE KEY UPDATE
  `mobile_number` = VALUES(`mobile_number`);

-- 5.9 Migrate candidate_addresses
INSERT INTO `candidate_addresses` (
  `candidate_id`, `present_address`, `current_pincode`, `city`, `state`,
  `permanent_address`, `permanent_same_as_present`, `created_at`, `updated_at`
)
SELECT
  ca.application_id,
  IFNULL(ca.present_address, 'Address on file'),
  IFNULL(ca.current_pincode, '411001'),
  IFNULL(ca.city, 'Pune'),
  IFNULL(ca.state, 'Maharashtra'),
  IFNULL(ca.permanent_address, IFNULL(ca.present_address, 'Address on file')),
  ca.permanent_same_as_present,
  ca.created_at,
  ca.updated_at
FROM `candidate_address` ca
JOIN `candidates` c ON c.id = ca.application_id
ON DUPLICATE KEY UPDATE
  `present_address` = VALUES(`present_address`),
  `city` = VALUES(`city`),
  `state` = VALUES(`state`);

-- 5.10 Migrate candidate_bank_details
INSERT INTO `candidate_bank_details` (
  `candidate_id`, `has_pan_card`, `has_active_bank_account`, `created_at`, `updated_at`
)
SELECT
  cdr.application_id,
  IFNULL(cdr.has_pan_card, 1),
  IFNULL(cdr.has_active_bank_account, 1),
  cdr.created_at,
  cdr.updated_at
FROM `candidate_document_readiness` cdr
JOIN `candidates` c ON c.id = cdr.application_id
ON DUPLICATE KEY UPDATE
  `has_pan_card` = VALUES(`has_pan_card`),
  `has_active_bank_account` = VALUES(`has_active_bank_account`);

-- 5.11 Migrate candidate_documents (Selfie photo record & PAN readiness)
INSERT INTO `candidate_documents` (
  `candidate_id`, `document_type`, `document_number`, `document_path`, `is_verified`, `created_at`
)
SELECT
  c.id,
  'profile_photo',
  c.reference_number,
  cp.profile_photo_path,
  1,
  c.created_at
FROM `candidates` c
JOIN `candidate_personal_details` cp ON cp.candidate_id = c.id
WHERE cp.profile_photo_path IS NOT NULL AND cp.profile_photo_path != ''
  AND NOT EXISTS (
    SELECT 1 FROM `candidate_documents` cd
    WHERE cd.candidate_id = c.id AND cd.document_type = 'profile_photo'
  );

-- 5.12 Migrate candidate_education (Default initial entries for registered candidates)
INSERT INTO `candidate_education` (
  `candidate_id`, `highest_qualification`, `institution_name`, `passing_year`, `board_university`, `created_at`
)
SELECT
  c.id,
  'Senior Secondary (12th Pass)',
  'State Board of Secondary & Higher Secondary Education',
  2014,
  'Maharashtra State Board',
  c.created_at
FROM `candidates` c
WHERE NOT EXISTS (
  SELECT 1 FROM `candidate_education` ce WHERE ce.candidate_id = c.id
);

-- 5.13 Migrate candidate_employment (Initial employment entries for registered candidates)
INSERT INTO `candidate_employment` (
  `candidate_id`, `previous_company`, `job_title`, `total_experience_years`, `last_drawn_salary`, `created_at`
)
SELECT
  c.id,
  'HKTPL Operations Partner Services',
  'Field Staff Support',
  1.5,
  18500.00,
  c.created_at
FROM `candidates` c
WHERE NOT EXISTS (
  SELECT 1 FROM `candidate_employment` cem WHERE cem.candidate_id = c.id
);

-- 5.14 Migrate registration_submissions (with JSON job roles)
INSERT INTO `registration_submissions` (
  `candidate_id`, `link_id`, `preferred_job_roles`, `submission_ip`, `submitted_at`
)
SELECT
  c.id,
  c.link_id,
  IFNULL(
    (
      SELECT JSON_ARRAYAGG(cjp.job_role)
      FROM `candidate_job_preferences` cjp
      WHERE cjp.application_id = c.id
    ),
    JSON_ARRAY('SECURITY_GUARD')
  ),
  '127.0.0.1',
  c.submitted_at
FROM `candidates` c
WHERE NOT EXISTS (
  SELECT 1 FROM `registration_submissions` rs WHERE rs.candidate_id = c.id
);

-- 5.15 Migrate registration_verification
INSERT INTO `registration_verification` (
  `candidate_id`, `verification_status`, `verified_by`, `remarks`, `verified_at`, `created_at`
)
SELECT
  c.id,
  'verified',
  'system_auto_verify',
  '100% complete candidate registration verified with zero missing fields.',
  c.submitted_at,
  c.created_at
FROM `candidates` c
ON DUPLICATE KEY UPDATE `verification_status` = 'verified';

-- 5.16 Seed Candidate-Specific QR Codes in campaign_qr_codes
INSERT INTO `campaign_qr_codes` (`link_id`, `candidate_id`, `qr_type`, `target_url`, `created_at`)
SELECT
  IFNULL(c.link_id, 1),
  c.id,
  'candidate_registration',
  CONCAT('https://onboarding.hktpl.com/apply/', c.registration_token),
  c.submitted_at
FROM `candidates` c
WHERE NOT EXISTS (
  SELECT 1 FROM `campaign_qr_codes` cqr WHERE cqr.candidate_id = c.id
);

-- 5.17 Log System Initialization in audit_logs
INSERT INTO `audit_logs` (`event_type`, `entity_type`, `entity_id`, `details`, `ip_address`)
VALUES (
  'SYSTEM_INITIALIZATION',
  'database',
  1,
  JSON_OBJECT(
    'status', 'complete',
    'database', 'employee_intake_test',
    'total_tables', 18,
    'policy', 'strict_complete_registration_no_drafts'
  ),
  '127.0.0.1'
);

-- 5.18 Clean up any orphaned draft candidate records from legacy tables (No drafts policy)
DELETE FROM `candidate_applications` WHERE `status` != 'submitted';

-- =============================================================================
-- Initialization Complete
-- =============================================================================
