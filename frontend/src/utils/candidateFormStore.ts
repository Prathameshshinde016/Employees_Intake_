import type { Language } from '@/types';

export interface CandidatePersonalData {
  full_name: string;
  mobile_number: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other' | '';
  profile_photo_path: string | null;
}

export interface CandidateAddressData {
  present_address: string;
  current_pincode: string;
  city: string;
  state: string;
  permanent_address: string;
  permanent_same_as_present: boolean;
}

export interface CandidateDocsData {
  has_pan_card: boolean | null;
  has_active_bank_account: boolean | null;
}

export interface CandidateFormData {
  selected_language: Language;
  personal: CandidatePersonalData;
  address: CandidateAddressData;
  document_readiness: CandidateDocsData;
  job_preferences: string[];
}

const STORAGE_PREFIX = 'cand_intake_';

export const getCandidateFormData = (token: string): CandidateFormData => {
  const fallback: CandidateFormData = {
    selected_language: 'en',
    personal: {
      full_name: '',
      mobile_number: '',
      date_of_birth: '',
      gender: '',
      profile_photo_path: null,
    },
    address: {
      present_address: '',
      current_pincode: '',
      city: '',
      state: '',
      permanent_address: '',
      permanent_same_as_present: true,
    },
    document_readiness: {
      has_pan_card: null,
      has_active_bank_account: null,
    },
    job_preferences: [],
  };

  if (!token) return fallback;

  try {
    const raw = sessionStorage.getItem(`${STORAGE_PREFIX}${token}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      selected_language: parsed.selected_language || 'en',
      personal: { ...fallback.personal, ...(parsed.personal || {}) },
      address: { ...fallback.address, ...(parsed.address || {}) },
      document_readiness: { ...fallback.document_readiness, ...(parsed.document_readiness || {}) },
      job_preferences: Array.isArray(parsed.job_preferences) ? parsed.job_preferences : [],
    };
  } catch {
    return fallback;
  }
};

export const saveCandidateFormData = (
  token: string,
  partial: Partial<CandidateFormData>
): CandidateFormData => {
  if (!token) return getCandidateFormData('');
  const current = getCandidateFormData(token);
  const updated: CandidateFormData = {
    ...current,
    ...partial,
    personal: { ...current.personal, ...(partial.personal || {}) },
    address: { ...current.address, ...(partial.address || {}) },
    document_readiness: { ...current.document_readiness, ...(partial.document_readiness || {}) },
    job_preferences: partial.job_preferences !== undefined ? partial.job_preferences : current.job_preferences,
  };
  try {
    sessionStorage.setItem(`${STORAGE_PREFIX}${token}`, JSON.stringify(updated));
  } catch {
    // sessionStorage quota or disabled
  }
  return updated;
};

export const clearCandidateFormData = (token: string): void => {
  if (!token) return;
  try {
    sessionStorage.removeItem(`${STORAGE_PREFIX}${token}`);
  } catch {
    // ignored
  }
};

export const clearAllCandidateFormData = (): void => {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // ignored
  }
};

export const validateStep1 = (personal: CandidatePersonalData): { isValid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};
  const trimmedName = (personal.full_name || '').trim();

  if (!trimmedName) {
    errors.fullName = 'Full name is required.';
  } else if (trimmedName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (!/^[a-zA-Z\s.'-]+$/.test(trimmedName)) {
    errors.fullName = 'Full name should only contain letters and spaces.';
  }

  const digits = (personal.mobile_number || '').replace(/\D/g, '').slice(0, 10);
  if (!digits) {
    errors.mobileNumber = 'Mobile number is required.';
  } else if (digits.length !== 10) {
    errors.mobileNumber = 'Mobile number must be exactly 10 digits.';
  } else if (!/^[6-9]\d{9}$/.test(digits)) {
    errors.mobileNumber = 'Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.';
  }

  if (!personal.date_of_birth) {
    errors.dateOfBirth = 'Date of birth is required.';
  } else {
    const todayStr = new Date().toISOString().split('T')[0];
    if (personal.date_of_birth > todayStr) {
      errors.dateOfBirth = 'Date of birth cannot be in the future.';
    } else {
      const dob = new Date(personal.date_of_birth);
      const diffMs = Date.now() - dob.getTime();
      const ageDate = new Date(diffMs);
      const age = Math.abs(ageDate.getUTCFullYear() - 1970);
      if (isNaN(age) || age < 18) {
        errors.dateOfBirth = 'Candidate must be 18 years or older.';
      } else if (age > 65) {
        errors.dateOfBirth = 'Candidate must be 65 years or younger.';
      }
    }
  }

  if (!personal.gender) {
    errors.gender = 'Gender selection is required.';
  }

  if (!personal.profile_photo_path) {
    errors.profilePhoto = 'Profile photo / live selfie is required. Please capture or upload your photo.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateStep2 = (address: CandidateAddressData): { isValid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};
  const present = (address.present_address || '').trim();
  const pin = (address.current_pincode || '').replace(/\D/g, '');
  const city = (address.city || '').trim();
  const state = (address.state || '').trim();

  if (!present) {
    errors.presentAddress = 'Present street address is required.';
  } else if (present.length < 3) {
    errors.presentAddress = 'Present street address is too short.';
  }

  if (!pin) {
    errors.currentPincode = 'Current PIN code is required.';
  } else if (pin.length !== 6) {
    errors.currentPincode = 'Current PIN code must be exactly 6 digits.';
  }

  if (!city) {
    errors.city = 'City is required.';
  }

  if (!state) {
    errors.state = 'State is required.';
  }

  if (!address.permanent_same_as_present) {
    const perm = (address.permanent_address || '').trim();
    if (!perm) {
      errors.permanentAddress = 'Permanent address is required when different from present.';
    } else if (perm.length < 3) {
      errors.permanentAddress = 'Permanent address is too short.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateStep3 = (docs: CandidateDocsData): { isValid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};

  if (docs.has_pan_card === null || docs.has_pan_card === undefined) {
    errors.hasPanCard = 'Please specify whether you have a physical PAN card (Yes or No).';
  }

  if (docs.has_active_bank_account === null || docs.has_active_bank_account === undefined) {
    errors.hasActiveBankAccount = 'Please specify whether you have an active bank account (Yes or No).';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateStep4 = (jobPreferences: string[]): { isValid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};

  if (!jobPreferences || jobPreferences.length === 0) {
    errors.jobPreferences = 'Please select at least one preferred job role.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export interface AllValidationResult {
  isValid: boolean;
  firstIncompleteStep: number | null;
  step1: { isValid: boolean; errors: Record<string, string> };
  step2: { isValid: boolean; errors: Record<string, string> };
  step3: { isValid: boolean; errors: Record<string, string> };
  step4: { isValid: boolean; errors: Record<string, string> };
  summaryErrors: string[];
  missingFields: string[];
  errorsByStep: Record<string, string[]>;
}

export const validateAllSteps = (formData: CandidateFormData): AllValidationResult => {
  const s1 = validateStep1(formData.personal);
  const s2 = validateStep2(formData.address);
  const s3 = validateStep3(formData.document_readiness);
  const s4 = validateStep4(formData.job_preferences);

  let firstIncomplete: number | null = null;
  if (!s1.isValid) firstIncomplete = 1;
  else if (!s2.isValid) firstIncomplete = 2;
  else if (!s3.isValid) firstIncomplete = 3;
  else if (!s4.isValid) firstIncomplete = 4;

  const summary: string[] = [];
  if (!s1.isValid) summary.push(...Object.values(s1.errors));
  if (!s2.isValid) summary.push(...Object.values(s2.errors));
  if (!s3.isValid) summary.push(...Object.values(s3.errors));
  if (!s4.isValid) summary.push(...Object.values(s4.errors));

  const errorsByStep: Record<string, string[]> = {
    step_1_personal: Object.values(s1.errors),
    step_2_address: Object.values(s2.errors),
    step_3_documents: Object.values(s3.errors),
    step_4_preferences: Object.values(s4.errors),
  };

  return {
    isValid: s1.isValid && s2.isValid && s3.isValid && s4.isValid,
    firstIncompleteStep: firstIncomplete,
    step1: s1,
    step2: s2,
    step3: s3,
    step4: s4,
    summaryErrors: summary,
    missingFields: summary,
    errorsByStep,
  };
};
