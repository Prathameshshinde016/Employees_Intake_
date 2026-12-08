-- Migration: Add mobile_number to candidate_personal with UNIQUE constraint
ALTER TABLE candidate_personal 
ADD COLUMN IF NOT EXISTS mobile_number VARCHAR(20) NULL UNIQUE AFTER full_name;
