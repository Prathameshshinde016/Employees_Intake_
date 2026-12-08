"""
Database Seeding Script for Employee Intake System.
Creates/syncs the database tables and populates comprehensive, realistic production-grade
sample data across all entities:
- application_links (Campaign and single-use intake links)
- candidate_applications (Submitted & Draft candidate intake records)
- candidate_personal (Full names, unique mobile numbers, DOB, gender, profile photo paths, verification status)
- candidate_address (Present & permanent addresses, 6-digit Indian PIN codes, cities, states)
- candidate_document_readiness (PAN card & active bank account KYC flags)
- candidate_job_preferences (SECURITY_GUARD, CLEANING_HOUSEKEEPING, DRIVER, WAREHOUSE_GENERAL_HELPER, SANITARY_WORKER, OTHER)
- Profile avatar images in backend/uploads directory
"""

import os
import sys
import secrets
from datetime import datetime, date, timedelta, timezone
import numpy as np
import cv2
import pymysql
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Add current dir to sys.path so app imports work
backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.core.config import settings
from app.core.database import Base
from app.models import (
    ApplicationLink,
    CandidateApplication,
    CandidatePersonal,
    CandidateAddress,
    CandidateDocumentReadiness,
    CandidateJobPreference,
)

UPLOAD_DIR = os.path.join(backend_dir, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Predefined avatar color schemes (BGR for OpenCV)
AVATAR_PALETTES = [
    ((220, 180, 140), (80, 45, 25)),    # Warm brown / navy
    ((140, 200, 240), (20, 60, 120)),   # Sky blue / dark blue
    ((170, 220, 180), (30, 90, 40)),    # Sage green / deep forest
    ((200, 180, 240), (80, 30, 110)),   # Lavender / deep purple
    ((160, 220, 230), (20, 80, 90)),    # Aqua / teal
    ((230, 190, 180), (120, 40, 30)),   # Rose coral / wine
    ((240, 220, 160), (110, 80, 20)),   # Sand yellow / amber
    ((190, 190, 210), (50, 50, 70)),    # Slate / charcoal
]


def create_avatar_image(filename: str, initials: str, palette_idx: int) -> str:
    """Generates a professional circular avatar image with initials and saves to uploads."""
    bg_color, fg_color = AVATAR_PALETTES[palette_idx % len(AVATAR_PALETTES)]
    size = 256
    img = np.full((size, size, 3), bg_color, dtype=np.uint8)

    # Draw centered filled circle
    center = (size // 2, size // 2)
    radius = (size // 2) - 16
    cv2.circle(img, center, radius, fg_color, -1, cv2.LINE_AA)

    # Text rendering
    font = cv2.FONT_HERSHEY_DUPLEX
    font_scale = 1.8
    thickness = 3
    text_size = cv2.getTextSize(initials, font, font_scale, thickness)[0]
    text_x = (size - text_size[0]) // 2
    text_y = (size + text_size[1]) // 2 - 4

    cv2.putText(img, initials, (text_x, text_y), font, font_scale, (255, 255, 255), thickness, cv2.LINE_AA)

    dest_path = os.path.join(UPLOAD_DIR, filename)
    cv2.imwrite(dest_path, img, [cv2.IMWRITE_JPEG_QUALITY, 92])
    return f"/uploads/{filename}"


CAMPAIGNS_DATA = [
    {
        "token": "w1mHncTwg6Kj5EeQcnyIxdbKpoJIbqWjPmH8xbfyUB4",
        "title": "Tech Mahindra - Hinjewadi IT Park Security & Facility Drive",
        "status": "active",
        "is_multi_use": True,
        "created_by": "recruiter_pune_techm",
        "days_ago": 30,
    },
    {
        "token": "AmzBhiwandi2026X9qLkM8vNpQrStUvWxYzAbCdEfG",
        "title": "Amazon Fulfillment Center - Bhiwandi Logistics Hub",
        "status": "active",
        "is_multi_use": True,
        "created_by": "amazon_vendor_ops",
        "days_ago": 25,
    },
    {
        "token": "TcsSahyadri2026M1kL3oP5qR7sT9uV2wX4yZ6aBcD",
        "title": "Tata Consultancy Services - Sahyadri Park Facility Team",
        "status": "active",
        "is_multi_use": True,
        "created_by": "tcs_campus_hr",
        "days_ago": 20,
    },
    {
        "token": "FkpBangalore2026B2dF4hJ6lL8nPrTvXzAbCdEfG",
        "title": "Flipkart Logistics - Bangalore Delivery & Fleet Operations",
        "status": "active",
        "is_multi_use": True,
        "created_by": "flipkart_recruitment",
        "days_ago": 18,
    },
    {
        "token": "AplChennai2026C3eG5iK7mO9qSuWvYzA1b2c3d4E",
        "title": "Apollo Hospitals Chennai - Healthcare Support & Sanitation",
        "status": "active",
        "is_multi_use": True,
        "created_by": "apollo_facilities_hr",
        "days_ago": 15,
    },
    {
        "token": "ZmtHyderabad2026D4fH6jL8nP0rTvXzB2c3d4e5F",
        "title": "Zomato & Blinkit Fleet - Hyderabad Quick Commerce Operations",
        "status": "active",
        "is_multi_use": True,
        "created_by": "hyperlocal_talent",
        "days_ago": 12,
    },
    {
        "token": "DmrDelhi2026E5gI7kM9oQ1sUwYzA3b4c5d6e7G8h",
        "title": "Delhi Metro Rail Facilities - Maintenance & Support Staff",
        "status": "active",
        "is_multi_use": True,
        "created_by": "dmrc_contractor_hr",
        "days_ago": 10,
    },
    {
        "token": "RelRetailSingle2026F6hJ8lN0pR2tVxZb4c5d6e",
        "title": "Reliance Retail Smart Bazaar - Store Operations (Single Candidate)",
        "status": "active",
        "is_multi_use": False,
        "created_by": "reliance_retail_hr",
        "days_ago": 5,
    },
]

CANDIDATES_DATA = [
    {
        "campaign_idx": 0,
        "status": "submitted",
        "reference_number": "APP-E412A801",
        "selected_language": "mr",
        "current_step": 5,
        "days_ago": 24,
        "full_name": "Ramesh Shankar Patil",
        "initials": "RP",
        "mobile_number": "9820123456",
        "date_of_birth": date(1992, 5, 14),
        "gender": "male",
        "selfie_verification_status": "verified",
        "present_address": "Flat 302, Sai Shraddha Heights, Viman Nagar",
        "current_pincode": "411014",
        "city": "Pune",
        "state": "Maharashtra",
        "permanent_address": "Flat 302, Sai Shraddha Heights, Viman Nagar",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["SECURITY_GUARD", "WAREHOUSE_GENERAL_HELPER"],
    },
    {
        "campaign_idx": 4,
        "status": "submitted",
        "reference_number": "APP-B903C122",
        "selected_language": "ta",
        "current_step": 5,
        "days_ago": 14,
        "full_name": "Priya Sundaram",
        "initials": "PS",
        "mobile_number": "9840234567",
        "date_of_birth": date(1997, 8, 22),
        "gender": "female",
        "selfie_verification_status": "verified",
        "present_address": "No. 14, 2nd Main Road, R.A. Puram",
        "current_pincode": "600028",
        "city": "Chennai",
        "state": "Tamil Nadu",
        "permanent_address": "No. 14, 2nd Main Road, R.A. Puram",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["CLEANING_HOUSEKEEPING", "SANITARY_WORKER"],
    },
    {
        "campaign_idx": 6,
        "status": "submitted",
        "reference_number": "APP-A741D509",
        "selected_language": "hi",
        "current_step": 5,
        "days_ago": 9,
        "full_name": "Rajesh Kumar Sharma",
        "initials": "RS",
        "mobile_number": "9811345678",
        "date_of_birth": date(1988, 11, 5),
        "gender": "male",
        "selfie_verification_status": "verified",
        "present_address": "H-42, Batla House, Jamia Nagar, Okhla",
        "current_pincode": "110025",
        "city": "New Delhi",
        "state": "Delhi",
        "permanent_address": "Vill. Rampur, PO Kotdwar, Pauri Garhwal, Uttarakhand - 246149",
        "permanent_same_as_present": False,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["DRIVER"],
    },
    {
        "campaign_idx": 5,
        "status": "submitted",
        "reference_number": "APP-C284E733",
        "selected_language": "te",
        "current_step": 5,
        "days_ago": 11,
        "full_name": "Mohammed Farhan Khan",
        "initials": "FK",
        "mobile_number": "9848456789",
        "date_of_birth": date(1995, 3, 18),
        "gender": "male",
        "selfie_verification_status": "verified",
        "present_address": "House 12-2-417, Murad Nagar, Mehdipatnam",
        "current_pincode": "500008",
        "city": "Hyderabad",
        "state": "Telangana",
        "permanent_address": "House 12-2-417, Murad Nagar, Mehdipatnam",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["DRIVER", "WAREHOUSE_GENERAL_HELPER"],
    },
    {
        "campaign_idx": 2,
        "status": "submitted",
        "reference_number": "APP-F615A394",
        "selected_language": "bn",
        "current_step": 5,
        "days_ago": 19,
        "full_name": "Ananya Mukherjee",
        "initials": "AM",
        "mobile_number": "9830567890",
        "date_of_birth": date(1999, 1, 30),
        "gender": "female",
        "selfie_verification_status": "verified",
        "present_address": "Block B-4, Jadavpur University Staff Colony",
        "current_pincode": "700032",
        "city": "Kolkata",
        "state": "West Bengal",
        "permanent_address": "Block B-4, Jadavpur University Staff Colony",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["OTHER"],
    },
    {
        "campaign_idx": 3,
        "status": "submitted",
        "reference_number": "APP-D839F112",
        "selected_language": "kn",
        "current_step": 5,
        "days_ago": 17,
        "full_name": "Suresh Basavaraj Naidu",
        "initials": "SN",
        "mobile_number": "9880678901",
        "date_of_birth": date(1993, 9, 12),
        "gender": "male",
        "selfie_verification_status": "verified",
        "present_address": "34/1, 5th Cross, Whitefield Main Road",
        "current_pincode": "560066",
        "city": "Bengaluru",
        "state": "Karnataka",
        "permanent_address": "34/1, 5th Cross, Whitefield Main Road",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["WAREHOUSE_GENERAL_HELPER"],
    },
    {
        "campaign_idx": 1,
        "status": "submitted",
        "reference_number": "APP-1A58E290",
        "selected_language": "hi",
        "current_step": 5,
        "days_ago": 22,
        "full_name": "Kavita Devi Verma",
        "initials": "KV",
        "mobile_number": "9826789012",
        "date_of_birth": date(1994, 7, 8),
        "gender": "female",
        "selfie_verification_status": "verified",
        "present_address": "21, Vijay Nagar Scheme No. 54",
        "current_pincode": "452010",
        "city": "Indore",
        "state": "Madhya Pradesh",
        "permanent_address": "21, Vijay Nagar Scheme No. 54",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["CLEANING_HOUSEKEEPING"],
    },
    {
        "campaign_idx": 7,
        "status": "submitted",
        "reference_number": "APP-9B47C881",
        "selected_language": "gu",
        "current_step": 5,
        "days_ago": 4,
        "full_name": "Bhavesh Jignesh Patel",
        "initials": "BP",
        "mobile_number": "9825890123",
        "date_of_birth": date(1991, 12, 3),
        "gender": "male",
        "selfie_verification_status": "verified",
        "present_address": "B-12, Shivalik Residency, Satellite",
        "current_pincode": "380015",
        "city": "Ahmedabad",
        "state": "Gujarat",
        "permanent_address": "B-12, Shivalik Residency, Satellite",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["WAREHOUSE_GENERAL_HELPER", "OTHER"],
    },
    {
        "campaign_idx": 1,
        "status": "submitted",
        "reference_number": "APP-3D19F477",
        "selected_language": "mr",
        "current_step": 5,
        "days_ago": 21,
        "full_name": "Sunita Ganpat Gaikwad",
        "initials": "SG",
        "mobile_number": "9820901234",
        "date_of_birth": date(1996, 4, 19),
        "gender": "female",
        "selfie_verification_status": "verified",
        "present_address": "Room 10, Ramabai Ambedkar Nagar, Naupada",
        "current_pincode": "400601",
        "city": "Thane",
        "state": "Maharashtra",
        "permanent_address": "At Post Sangamner, Taluka Sangamner, Dist Ahmednagar - 422605",
        "permanent_same_as_present": False,
        "has_pan_card": True,
        "has_active_bank_account": False,
        "job_roles": ["SANITARY_WORKER"],
    },
    {
        "campaign_idx": 3,
        "status": "submitted",
        "reference_number": "APP-5E82B140",
        "selected_language": "en",
        "current_step": 5,
        "days_ago": 16,
        "full_name": "Vikramaditya Narayan Rao",
        "initials": "VR",
        "mobile_number": "9845012345",
        "date_of_birth": date(1985, 6, 25),
        "gender": "male",
        "selfie_verification_status": "verified",
        "present_address": "12, Infantry Road, Shivaji Nagar",
        "current_pincode": "560001",
        "city": "Bengaluru",
        "state": "Karnataka",
        "permanent_address": "12, Infantry Road, Shivaji Nagar",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["SECURITY_GUARD"],
    },
    {
        "campaign_idx": 6,
        "status": "submitted",
        "reference_number": "APP-7C91D328",
        "selected_language": "hi",
        "current_step": 5,
        "days_ago": 8,
        "full_name": "Deepak Chander Rawat",
        "initials": "DR",
        "mobile_number": "9810123987",
        "date_of_birth": date(1998, 10, 10),
        "gender": "male",
        "selfie_verification_status": "verified",
        "present_address": "D-58, Sector 22, Noida",
        "current_pincode": "201301",
        "city": "Noida",
        "state": "Uttar Pradesh",
        "permanent_address": "Village Kanda, Tehsil Srinagar, Pauri Garhwal - 246174",
        "permanent_same_as_present": False,
        "has_pan_card": False,
        "has_active_bank_account": True,
        "job_roles": ["SECURITY_GUARD", "DRIVER"],
    },
    {
        "campaign_idx": 4,
        "status": "submitted",
        "reference_number": "APP-2F30A915",
        "selected_language": "ta",
        "current_step": 5,
        "days_ago": 13,
        "full_name": "Lakshmi Narayanan",
        "initials": "LN",
        "mobile_number": "9841234876",
        "date_of_birth": date(1990, 2, 14),
        "gender": "female",
        "selfie_verification_status": "verified",
        "present_address": "88, Trichy Road, Ramanathapuram",
        "current_pincode": "641018",
        "city": "Coimbatore",
        "state": "Tamil Nadu",
        "permanent_address": "88, Trichy Road, Ramanathapuram",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["CLEANING_HOUSEKEEPING"],
    },
    {
        "campaign_idx": 0,
        "status": "submitted",
        "reference_number": "APP-6A74C402",
        "selected_language": "mr",
        "current_step": 5,
        "days_ago": 27,
        "full_name": "Amit Shrikant Joshi",
        "initials": "AJ",
        "mobile_number": "9822345765",
        "date_of_birth": date(2001, 8, 5),
        "gender": "male",
        "selfie_verification_status": "verified",
        "present_address": "Flat 15, Anand Complex, Kothrud",
        "current_pincode": "411038",
        "city": "Pune",
        "state": "Maharashtra",
        "permanent_address": "Flat 15, Anand Complex, Kothrud",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["WAREHOUSE_GENERAL_HELPER"],
    },
    {
        "campaign_idx": 5,
        "status": "submitted",
        "reference_number": "APP-8B23E561",
        "selected_language": "te",
        "current_step": 5,
        "days_ago": 10,
        "full_name": "Kiran Venkat Reddy",
        "initials": "KR",
        "mobile_number": "9849456654",
        "date_of_birth": date(1997, 11, 20),
        "gender": "other",
        "selfie_verification_status": "pending",
        "present_address": "House 4-3-112, Market Street",
        "current_pincode": "500003",
        "city": "Secunderabad",
        "state": "Telangana",
        "permanent_address": "House 4-3-112, Market Street",
        "permanent_same_as_present": True,
        "has_pan_card": False,
        "has_active_bank_account": False,
        "job_roles": ["OTHER"],
    },
    # 6 Draft Candidates in progress at different wizard steps
    {
        "campaign_idx": 0,
        "status": "draft",
        "reference_number": None,
        "selected_language": "mr",
        "current_step": 4,
        "days_ago": 2,
        "full_name": "Sneha Vilas Deshmukh",
        "initials": "SD",
        "mobile_number": "9823567543",
        "date_of_birth": date(2000, 3, 15),
        "gender": "female",
        "selfie_verification_status": "verified",
        "present_address": "Plot 45, Dharampeth Extension",
        "current_pincode": "440010",
        "city": "Nagpur",
        "state": "Maharashtra",
        "permanent_address": "Plot 45, Dharampeth Extension",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": ["CLEANING_HOUSEKEEPING"],
    },
    {
        "campaign_idx": 6,
        "status": "draft",
        "reference_number": None,
        "selected_language": "hi",
        "current_step": 3,
        "days_ago": 3,
        "full_name": "Manoj Lalit Yadav",
        "initials": "MY",
        "mobile_number": "9818678432",
        "date_of_birth": date(1996, 9, 9),
        "gender": "male",
        "selfie_verification_status": "verified",
        "present_address": "House 114, Jacobpura, Old Railway Road",
        "current_pincode": "122001",
        "city": "Gurugram",
        "state": "Haryana",
        "permanent_address": "House 114, Jacobpura, Old Railway Road",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": [],
    },
    {
        "campaign_idx": 4,
        "status": "draft",
        "reference_number": None,
        "selected_language": "ta",
        "current_step": 2,
        "days_ago": 1,
        "full_name": "Divya Muralidharan",
        "initials": "DM",
        "mobile_number": "9884789321",
        "date_of_birth": date(2002, 5, 18),
        "gender": "female",
        "selfie_verification_status": "pending",
        "present_address": "5, West Masi Street",
        "current_pincode": "625001",
        "city": "Madurai",
        "state": "Tamil Nadu",
        "permanent_address": "5, West Masi Street",
        "permanent_same_as_present": True,
        "has_pan_card": None,
        "has_active_bank_account": None,
        "job_roles": [],
    },
    {
        "campaign_idx": 3,
        "status": "draft",
        "reference_number": None,
        "selected_language": "kn",
        "current_step": 1,
        "days_ago": 1,
        "full_name": "Gopal Krishna Hegde",
        "initials": "GH",
        "mobile_number": "9844890210",
        "date_of_birth": date(1993, 1, 22),
        "gender": "male",
        "selfie_verification_status": "pending",
        "present_address": None,
        "current_pincode": None,
        "city": None,
        "state": None,
        "permanent_address": None,
        "permanent_same_as_present": True,
        "has_pan_card": None,
        "has_active_bank_account": None,
        "job_roles": [],
    },
    {
        "campaign_idx": 1,
        "status": "draft",
        "reference_number": None,
        "selected_language": "gu",
        "current_step": 4,
        "days_ago": 2,
        "full_name": "Pooja Chimanbhai Solanki",
        "initials": "PS",
        "mobile_number": "9898901109",
        "date_of_birth": date(1998, 6, 30),
        "gender": "female",
        "selfie_verification_status": "verified",
        "present_address": "A-304, Suryam Complex, Varachha",
        "current_pincode": "395003",
        "city": "Surat",
        "state": "Gujarat",
        "permanent_address": "A-304, Suryam Complex, Varachha",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": False,
        "job_roles": ["OTHER"],
    },
    {
        "campaign_idx": 2,
        "status": "draft",
        "reference_number": None,
        "selected_language": "bn",
        "current_step": 3,
        "days_ago": 2,
        "full_name": "Sandip Kalyan Das",
        "initials": "SD",
        "mobile_number": "9831012098",
        "date_of_birth": date(1995, 12, 14),
        "gender": "male",
        "selfie_verification_status": "pending",
        "present_address": "18/2, Dobson Road",
        "current_pincode": "711101",
        "city": "Howrah",
        "state": "West Bengal",
        "permanent_address": "18/2, Dobson Road",
        "permanent_same_as_present": True,
        "has_pan_card": True,
        "has_active_bank_account": True,
        "job_roles": [],
    },
]


def ensure_database_exists(db_name: str, host: str, port: int, user: str, password: str):
    """Creates target database if missing using pymysql."""
    conn = pymysql.connect(host=host, port=port, user=user, password=password)
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                f"CREATE DATABASE IF NOT EXISTS `{db_name}` "
                f"CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
            )
        conn.commit()
    finally:
        conn.close()


def seed_database(target_db_name: str):
    """Full idempotent schema build & data population for target database."""
    print(f"\n=======================================================")
    print(f"  Target Database: {target_db_name}")
    print(f"=======================================================")

    ensure_database_exists(
        db_name=target_db_name,
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USER,
        password=settings.DB_PASSWORD,
    )

    db_url = (
        f"mysql+pymysql://{settings.DB_USER}:{settings.DB_PASSWORD}@"
        f"{settings.DB_HOST}:{settings.DB_PORT}/{target_db_name}?charset=utf8mb4"
    )
    engine = create_engine(db_url, echo=False)

    # 1. Ensure all tables exist
    print("1. Ensuring all 6 tables and relationships exist...")
    Base.metadata.create_all(bind=engine)

    Session = sessionmaker(bind=engine)
    session = Session()

    try:
        # 2. Clear existing data safely
        print("2. Clearing existing records for clean seeding...")
        session.execute(text("SET FOREIGN_KEY_CHECKS = 0;"))
        session.execute(text("TRUNCATE TABLE candidate_job_preferences;"))
        session.execute(text("TRUNCATE TABLE candidate_document_readiness;"))
        session.execute(text("TRUNCATE TABLE candidate_address;"))
        session.execute(text("TRUNCATE TABLE candidate_personal;"))
        session.execute(text("TRUNCATE TABLE candidate_applications;"))
        session.execute(text("TRUNCATE TABLE application_links;"))
        session.execute(text("SET FOREIGN_KEY_CHECKS = 1;"))
        session.commit()

        # 3. Insert Campaign Links
        print(f"3. Inserting {len(CAMPAIGNS_DATA)} recruitment campaign links...")
        now = datetime.now(timezone.utc)
        campaign_entities = []

        for c_data in CAMPAIGNS_DATA:
            created_at = now - timedelta(days=c_data["days_ago"])
            link = ApplicationLink(
                token=c_data["token"],
                title=c_data["title"],
                status=c_data["status"],
                is_multi_use=c_data["is_multi_use"],
                created_by=c_data["created_by"],
                created_at=created_at,
                expires_at=None,
            )
            session.add(link)
            session.flush()
            campaign_entities.append(link)

        # 4. Insert Candidate Applications & Child Sessions
        print(f"4. Inserting {len(CANDIDATES_DATA)} candidate intake profiles with full details...")
        campaign_primary_assigned = set()

        for idx, cand in enumerate(CANDIDATES_DATA):
            parent_campaign = campaign_entities[cand["campaign_idx"]]
            cand_created_at = now - timedelta(days=cand["days_ago"], hours=idx * 2)

            if cand["status"] == "submitted":
                cand_submitted_at = cand_created_at + timedelta(minutes=25)
            else:
                cand_submitted_at = None

            # Generate avatar image
            avatar_filename = f"candidate_{idx + 1}_{cand['initials'].lower()}.jpg"
            photo_path = create_avatar_image(
                filename=avatar_filename,
                initials=cand["initials"],
                palette_idx=idx,
            )

            # Assign primary application link to first candidate of campaign,
            # or create child session link for subsequent candidates
            if parent_campaign.id not in campaign_primary_assigned:
                campaign_primary_assigned.add(parent_campaign.id)
                app = CandidateApplication(
                    application_link_id=parent_campaign.id,
                    parent_link_id=None,
                    selected_language=cand["selected_language"],
                    current_step=cand["current_step"],
                    status=cand["status"],
                    reference_number=cand["reference_number"],
                    created_at=cand_created_at,
                    updated_at=cand_submitted_at or cand_created_at,
                    submitted_at=cand_submitted_at,
                )
            else:
                session_token = secrets.token_urlsafe(32)
                session_link = ApplicationLink(
                    token=session_token,
                    title=f"Session for {parent_campaign.title}",
                    status="active",
                    is_multi_use=False,
                    created_by="candidate_qr_scan",
                    created_at=cand_created_at,
                    expires_at=None,
                )
                session.add(session_link)
                session.flush()

                app = CandidateApplication(
                    application_link_id=session_link.id,
                    parent_link_id=parent_campaign.id,
                    selected_language=cand["selected_language"],
                    current_step=cand["current_step"],
                    status=cand["status"],
                    reference_number=cand["reference_number"],
                    created_at=cand_created_at,
                    updated_at=cand_submitted_at or cand_created_at,
                    submitted_at=cand_submitted_at,
                )

            session.add(app)
            session.flush()

            # Personal Info
            personal = CandidatePersonal(
                application_id=app.id,
                full_name=cand["full_name"],
                mobile_number=cand["mobile_number"],
                date_of_birth=cand["date_of_birth"],
                gender=cand["gender"],
                profile_photo_path=photo_path,
                selfie_verification_status=cand["selfie_verification_status"],
                created_at=cand_created_at,
                updated_at=cand_submitted_at or cand_created_at,
            )
            session.add(personal)

            # Address Info
            if cand["current_step"] >= 2 and cand["present_address"]:
                address = CandidateAddress(
                    application_id=app.id,
                    present_address=cand["present_address"],
                    current_pincode=cand["current_pincode"],
                    city=cand["city"],
                    state=cand["state"],
                    permanent_address=cand["permanent_address"],
                    permanent_same_as_present=cand["permanent_same_as_present"],
                    created_at=cand_created_at,
                    updated_at=cand_submitted_at or cand_created_at,
                )
                session.add(address)

            # Document Readiness
            if cand["current_step"] >= 3 and cand["has_pan_card"] is not None:
                doc_readiness = CandidateDocumentReadiness(
                    application_id=app.id,
                    has_pan_card=cand["has_pan_card"],
                    has_active_bank_account=cand["has_active_bank_account"],
                    created_at=cand_created_at,
                    updated_at=cand_submitted_at or cand_created_at,
                )
                session.add(doc_readiness)

            # Job Preferences
            if cand["current_step"] >= 4 and cand["job_roles"]:
                for role in cand["job_roles"]:
                    job_pref = CandidateJobPreference(
                        application_id=app.id,
                        job_role=role,
                        created_at=cand_created_at,
                    )
                    session.add(job_pref)

        session.commit()
        print("Seeding transaction committed successfully!")

        # 5. Summary Statistics
        counts = {}
        for tbl in [
            "application_links",
            "candidate_applications",
            "candidate_personal",
            "candidate_address",
            "candidate_document_readiness",
            "candidate_job_preferences",
        ]:
            row = session.execute(text(f"SELECT COUNT(*) as cnt FROM {tbl}")).mappings().first()
            counts[tbl] = row["cnt"]

        print("\n--- Summary of Seeded Data in", target_db_name, "---")
        for tbl, count in counts.items():
            print(f"  {tbl:<30}: {count} records")

    except Exception as exc:
        session.rollback()
        print(f"Error during seeding: {exc}")
        raise
    finally:
        session.close()


def main():
    # Target databases: seed both employee_intake (production) and employee_intake_test (test)
    databases = ["employee_intake", "employee_intake_test"]
    if len(sys.argv) > 1 and sys.argv[1] in databases:
        databases = [sys.argv[1]]

    for db_name in databases:
        seed_database(db_name)

    print("\nDatabase seeding completed successfully for all targets!")


if __name__ == "__main__":
    main()
