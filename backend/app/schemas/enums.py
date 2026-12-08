from enum import Enum


class LanguageEnum(str, Enum):
    EN = "en"
    HI = "hi"
    TA = "ta"
    TE = "te"
    BN = "bn"
    MR = "mr"
    GU = "gu"
    KN = "kn"


class ApplicationStatusEnum(str, Enum):
    DRAFT = "draft"
    SUBMITTED = "submitted"


class LinkStatusEnum(str, Enum):
    ACTIVE = "active"
    USED = "used"
    EXPIRED = "expired"


class GenderEnum(str, Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"


class JobRoleEnum(str, Enum):
    SECURITY_GUARD = "SECURITY_GUARD"
    CLEANING_HOUSEKEEPING = "CLEANING_HOUSEKEEPING"
    DRIVER = "DRIVER"
    WAREHOUSE_GENERAL_HELPER = "WAREHOUSE_GENERAL_HELPER"
    SANITARY_WORKER = "SANITARY_WORKER"
    OTHER = "OTHER"


class SelfieVerificationStatusEnum(str, Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    FAILED = "failed"
