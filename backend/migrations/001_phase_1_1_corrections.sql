-- Phase 1.1: Database Foundation Corrections for Draft/Autosave Support
-- Active Database: employee_intake_test

-- 1. candidate_personal.full_name -> VARCHAR(255) NULL
ALTER TABLE candidate_personal
    MODIFY COLUMN full_name VARCHAR(255) NULL DEFAULT NULL;

-- 2. candidate_document_readiness.has_pan_card -> BOOLEAN NULL DEFAULT NULL
ALTER TABLE candidate_document_readiness
    MODIFY COLUMN has_pan_card BOOLEAN NULL DEFAULT NULL;

-- 3. candidate_document_readiness.has_active_bank_account -> BOOLEAN NULL DEFAULT NULL
ALTER TABLE candidate_document_readiness
    MODIFY COLUMN has_active_bank_account BOOLEAN NULL DEFAULT NULL;
