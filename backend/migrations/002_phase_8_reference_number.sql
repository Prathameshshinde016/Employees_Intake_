-- Phase 8 Migration: Add reference_number to candidate_applications
-- Target Database: employee_intake_test

ALTER TABLE candidate_applications 
ADD COLUMN reference_number VARCHAR(32) NULL UNIQUE AFTER status;
