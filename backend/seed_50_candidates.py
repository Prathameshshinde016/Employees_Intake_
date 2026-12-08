import secrets
from datetime import datetime, date, timedelta
from app.core.database import SessionLocal
from app.models.application_link import ApplicationLink
from app.models.candidate_application import CandidateApplication
from app.models.candidate_personal import CandidatePersonal
from app.models.candidate_address import CandidateAddress
from app.models.candidate_document_readiness import CandidateDocumentReadiness
from app.models.candidate_job_preference import CandidateJobPreference
from app.models.campaign import RegistrationToken, CampaignQRCode

def get_or_create_drives(db):
    """Ensure regional recruitment drives exist for each major hub."""
    drive_definitions = [
        {"id": 1, "title": "Tech Mahindra - Hinjewadi IT Park Security & Facility Drive"},
        {"id": 2, "title": "Amazon Fulfillment Center - Bhiwandi Logistics Hub"},
        {"id": 3, "title": "Tata Consultancy Services - Sahyadri Park Facility Team"},
        {"id": 4, "title": "Flipkart Logistics - Bangalore Delivery & Fleet Operations"},
        {"id": 5, "title": "Apollo Hospitals Chennai - Healthcare Support & Sanitation"},
        {"id": 6, "title": "Zomato & Blinkit Fleet - Hyderabad Quick Commerce Operations"},
        {"id": 7, "title": "Delhi Metro Rail Facilities - Maintenance & Support Staff"},
        {"id": 8, "title": "Reliance Retail - Ahmedabad & Gujarat Mart Operations"},
        {"id": 9, "title": "Mahindra Logistics - Nashik Auto Component Hub"},
        {"id": 10, "title": "Tata Steel & Logistics - Nagpur Warehousing Hub"},
        {"id": 11, "title": "L&T Construction - Kolhapur & Western Maharashtra Hub"},
        {"id": 12, "title": "PSG Tech & Industrial Corridor - Coimbatore Operations Drive"},
    ]
    
    drives = {}
    for d in drive_definitions:
        existing = db.query(ApplicationLink).filter(ApplicationLink.title == d["title"]).first()
        if not existing:
            token = secrets.token_urlsafe(32)
            existing = ApplicationLink(
                title=d["title"],
                token=token,
                status="active",
                is_multi_use=True
            )
            db.add(existing)
            db.commit()
            db.refresh(existing)
            
            # Add token & qr
            reg_token = RegistrationToken(
                link_id=existing.id,
                token=token,
                is_used=False
            )
            db.add(reg_token)
            db.commit()
        drives[d["title"]] = existing
    return drives

CANDIDATES_DATA = [
    # 1. Pune - Forklift Operator - pending
    {
        "full_name": "Sachin Ashok Jadhav",
        "mobile_number": "9822101001",
        "gender": "male",
        "dob": date(1993, 4, 15),
        "city": "Pune",
        "state": "Maharashtra",
        "pincode": "411019",
        "present_address": "Flat 302, Sai Residency, Chinchwad Station",
        "permanent_address": "At Post Shirur, Taluka Haveli, Pune (PIN 412210)",
        "role": "FORKLIFT_OPERATOR",
        "status": "pending",
        "has_pan": True,
        "has_bank": True,
        "language": "mr",
        "drive_title": "Tech Mahindra - Hinjewadi IT Park Security & Facility Drive"
    },
    # 2. Pune - Supervisor - submitted
    {
        "full_name": "Anand Mahadev More",
        "mobile_number": "9822101002",
        "gender": "male",
        "dob": date(1988, 8, 22),
        "city": "Pune",
        "state": "Maharashtra",
        "pincode": "411028",
        "present_address": "B-14, Magarpatta City Gate 2, Hadapsar",
        "permanent_address": "At Post Saswad, Taluka Purandar, Pune (PIN 412301)",
        "role": "SUPERVISOR",
        "status": "submitted",
        "has_pan": True,
        "has_bank": True,
        "language": "en",
        "drive_title": "Tech Mahindra - Hinjewadi IT Park Security & Facility Drive"
    },
    # 3. Pune - Office Assistant - callback
    {
        "full_name": "Sneha Arvind Sawant",
        "mobile_number": "9822101003",
        "gender": "female",
        "dob": date(1998, 11, 10),
        "city": "Pune",
        "state": "Maharashtra",
        "pincode": "411038",
        "present_address": "Plot 45, Ideal Colony, Kothrud",
        "permanent_address": "At Post Wai, District Satara (PIN 412803)",
        "role": "OFFICE_ASSISTANT",
        "status": "callback",
        "has_pan": True,
        "has_bank": False,
        "language": "mr",
        "drive_title": "Tata Consultancy Services - Sahyadri Park Facility Team"
    },
    # 4. Mumbai - Machine Operator - pending
    {
        "full_name": "Ganesh Dattatray Shinde",
        "mobile_number": "9820202004",
        "gender": "male",
        "dob": date(1995, 3, 5),
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400072",
        "present_address": "Room 204, Shiv Kripa Chawl, Saki Naka, Andheri East",
        "permanent_address": "Village Khed, District Ratnagiri (PIN 415709)",
        "role": "MACHINE_OPERATOR",
        "status": "pending",
        "has_pan": False,
        "has_bank": True,
        "language": "mr",
        "drive_title": "Amazon Fulfillment Center - Bhiwandi Logistics Hub"
    },
    # 5. Mumbai - Delivery Executive - submitted
    {
        "full_name": "Rahul Balasaheb Pawar",
        "mobile_number": "9820202005",
        "gender": "male",
        "dob": date(1999, 7, 18),
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400093",
        "present_address": "Flat 12, Mahakali Caves Road, Andheri East",
        "permanent_address": "At Post Pen, District Raigad (PIN 402107)",
        "role": "DELIVERY_EXECUTIVE",
        "status": "submitted",
        "has_pan": True,
        "has_bank": True,
        "language": "hi",
        "drive_title": "Amazon Fulfillment Center - Bhiwandi Logistics Hub"
    },
    # 6. Mumbai - Housekeeping Staff - accepted
    {
        "full_name": "Pooja Sanjay Bhosale",
        "mobile_number": "9820202006",
        "gender": "female",
        "dob": date(1994, 9, 30),
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400083",
        "present_address": "Chawl 6, Kannamwar Nagar 1, Vikhroli East",
        "permanent_address": "At Post Roha, District Raigad (PIN 402109)",
        "role": "HOUSEKEEPING_STAFF",
        "status": "accepted",
        "has_pan": True,
        "has_bank": True,
        "language": "mr",
        "drive_title": "Amazon Fulfillment Center - Bhiwandi Logistics Hub"
    },
    # 7. Mumbai - Warehouse General Helper - rejected
    {
        "full_name": "Vishal Chandrakant Kadam",
        "mobile_number": "9820202007",
        "gender": "male",
        "dob": date(1996, 12, 14),
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "421302",
        "present_address": "Gala 8, Sonale Village, Bhiwandi Bypass",
        "permanent_address": "At Post Mahad, District Raigad (PIN 402301)",
        "role": "WAREHOUSE_GENERAL_HELPER",
        "status": "rejected",
        "has_pan": False,
        "has_bank": False,
        "language": "hi",
        "drive_title": "Amazon Fulfillment Center - Bhiwandi Logistics Hub"
    },
    # 8. Nashik - Driver - pending
    {
        "full_name": "Nilesh Namdeo Sonawane",
        "mobile_number": "9823303008",
        "gender": "male",
        "dob": date(1991, 6, 25),
        "city": "Nashik",
        "state": "Maharashtra",
        "pincode": "422010",
        "present_address": "Plot 18, MIDC Ambad, Near XLO Point",
        "permanent_address": "At Post Sinnar, District Nashik (PIN 422103)",
        "role": "DRIVER",
        "status": "pending",
        "has_pan": True,
        "has_bank": True,
        "language": "mr",
        "drive_title": "Mahindra Logistics - Nashik Auto Component Hub"
    },
    # 9. Nashik - Machine Operator - submitted
    {
        "full_name": "Rupesh Prakash Bagul",
        "mobile_number": "9823303009",
        "gender": "male",
        "dob": date(1997, 2, 8),
        "city": "Nashik",
        "state": "Maharashtra",
        "pincode": "422007",
        "present_address": "Flat 101, Datta Nagar, Satpur MIDC",
        "permanent_address": "At Post Ozar, Taluka Niphad, Nashik (PIN 422206)",
        "role": "MACHINE_OPERATOR",
        "status": "submitted",
        "has_pan": True,
        "has_bank": False,
        "language": "mr",
        "drive_title": "Mahindra Logistics - Nashik Auto Component Hub"
    },
    # 10. Nashik - Security Guard - callback
    {
        "full_name": "Yogesh Ashok Wagh",
        "mobile_number": "9823303010",
        "gender": "male",
        "dob": date(1992, 10, 19),
        "city": "Nashik",
        "state": "Maharashtra",
        "pincode": "422003",
        "present_address": "Shree Ram Nagar, Panchavati, Nashik",
        "permanent_address": "At Post Yeola, District Nashik (PIN 423401)",
        "role": "SECURITY_GUARD",
        "status": "callback",
        "has_pan": False,
        "has_bank": True,
        "language": "mr",
        "drive_title": "Mahindra Logistics - Nashik Auto Component Hub"
    },
    # 11. Nagpur - Warehouse General Helper - pending
    {
        "full_name": "Prashant Madhukar Tijare",
        "mobile_number": "9823404011",
        "gender": "male",
        "dob": date(1994, 5, 12),
        "city": "Nagpur",
        "state": "Maharashtra",
        "pincode": "441108",
        "present_address": "Plot 72, Butibori Industrial Estate, Phase 2",
        "permanent_address": "At Post Umred, District Nagpur (PIN 441203)",
        "role": "WAREHOUSE_GENERAL_HELPER",
        "status": "pending",
        "has_pan": True,
        "has_bank": True,
        "language": "hi",
        "drive_title": "Tata Steel & Logistics - Nagpur Warehousing Hub"
    },
    # 12. Nagpur - Forklift Operator - submitted
    {
        "full_name": "Hemant Gangadhar Meshram",
        "mobile_number": "9823404012",
        "gender": "male",
        "dob": date(1990, 8, 3),
        "city": "Nagpur",
        "state": "Maharashtra",
        "pincode": "440026",
        "present_address": "Quarter 42, Wadi Industrial Zone, Nagpur",
        "permanent_address": "At Post Wardha, District Wardha (PIN 442001)",
        "role": "FORKLIFT_OPERATOR",
        "status": "submitted",
        "has_pan": True,
        "has_bank": True,
        "language": "hi",
        "drive_title": "Tata Steel & Logistics - Nagpur Warehousing Hub"
    },
    # 13. Nagpur - Facility Staff - accepted
    {
        "full_name": "Shubham Vilasrao Bobade",
        "mobile_number": "9823404013",
        "gender": "male",
        "dob": date(1996, 1, 27),
        "city": "Nagpur",
        "state": "Maharashtra",
        "pincode": "440016",
        "present_address": "Near Hingna T-Point, MIDC Hingna Road",
        "permanent_address": "At Post Katol, District Nagpur (PIN 441302)",
        "role": "FACILITY_STAFF",
        "status": "accepted",
        "has_pan": True,
        "has_bank": True,
        "language": "mr",
        "drive_title": "Tata Steel & Logistics - Nagpur Warehousing Hub"
    },
    # 14. Ahmedabad - Security Guard - pending
    {
        "full_name": "Chetan Jagdish Solanki",
        "mobile_number": "9825505014",
        "gender": "male",
        "dob": date(1993, 11, 4),
        "city": "Ahmedabad",
        "state": "Gujarat",
        "pincode": "382213",
        "present_address": "Row House 15, Changodar GIDC, Sarkhej-Bavla Road",
        "permanent_address": "At Post Sanand, District Ahmedabad (PIN 382110)",
        "role": "SECURITY_GUARD",
        "status": "pending",
        "has_pan": True,
        "has_bank": False,
        "language": "gu",
        "drive_title": "Reliance Retail - Ahmedabad & Gujarat Mart Operations"
    },
    # 15. Ahmedabad - Office Assistant - submitted
    {
        "full_name": "Dhaval Manubhai Prajapati",
        "mobile_number": "9825505015",
        "gender": "male",
        "dob": date(1998, 4, 17),
        "city": "Ahmedabad",
        "state": "Gujarat",
        "pincode": "380015",
        "present_address": "Flat 304, Shivalik Complex, Satellite, Ahmedabad",
        "permanent_address": "At Post Mehsana, District Mehsana (PIN 384001)",
        "role": "OFFICE_ASSISTANT",
        "status": "submitted",
        "has_pan": True,
        "has_bank": True,
        "language": "gu",
        "drive_title": "Reliance Retail - Ahmedabad & Gujarat Mart Operations"
    },
    # 16. Ahmedabad - Delivery Executive - callback
    {
        "full_name": "Jignesh Kanti Vaghela",
        "mobile_number": "9825505016",
        "gender": "male",
        "dob": date(1995, 7, 29),
        "city": "Ahmedabad",
        "state": "Gujarat",
        "pincode": "380054",
        "present_address": "Shop 4, Thaltej Crossroads, SG Highway",
        "permanent_address": "At Post Viramgam, Ahmedabad (PIN 382150)",
        "role": "DELIVERY_EXECUTIVE",
        "status": "callback",
        "has_pan": False,
        "has_bank": True,
        "language": "gu",
        "drive_title": "Reliance Retail - Ahmedabad & Gujarat Mart Operations"
    },
    # 17. Ahmedabad - Supervisor - accepted
    {
        "full_name": "Hardik Jayesh Trivedi",
        "mobile_number": "9825505017",
        "gender": "male",
        "dob": date(1989, 2, 14),
        "city": "Ahmedabad",
        "state": "Gujarat",
        "pincode": "382443",
        "present_address": "A-52, Vatva GIDC Phase 3, Ahmedabad",
        "permanent_address": "At Post Nadiad, District Kheda (PIN 387001)",
        "role": "SUPERVISOR",
        "status": "accepted",
        "has_pan": True,
        "has_bank": True,
        "language": "en",
        "drive_title": "Reliance Retail - Ahmedabad & Gujarat Mart Operations"
    },
    # 18. Hyderabad - Driver - pending
    {
        "full_name": "Syed Altaf Hussain",
        "mobile_number": "9849606018",
        "gender": "male",
        "dob": date(1991, 8, 11),
        "city": "Hyderabad",
        "state": "Telangana",
        "pincode": "500081",
        "present_address": "Plot 19, Telecom Nagar, Gachibowli",
        "permanent_address": "At Post Sangareddy, Telangana (PIN 502001)",
        "role": "DRIVER",
        "status": "pending",
        "has_pan": True,
        "has_bank": True,
        "language": "te",
        "drive_title": "Zomato & Blinkit Fleet - Hyderabad Quick Commerce Operations"
    },
    # 19. Hyderabad - Delivery Executive - submitted
    {
        "full_name": "Venkatesh Krishna Murthy",
        "mobile_number": "9849606019",
        "gender": "male",
        "dob": date(1997, 6, 23),
        "city": "Hyderabad",
        "state": "Telangana",
        "pincode": "500034",
        "present_address": "House 8-2-293, Road No 14, Banjara Hills",
        "permanent_address": "At Post Mahabubnagar, Telangana (PIN 509001)",
        "role": "DELIVERY_EXECUTIVE",
        "status": "submitted",
        "has_pan": True,
        "has_bank": False,
        "language": "te",
        "drive_title": "Zomato & Blinkit Fleet - Hyderabad Quick Commerce Operations"
    },
    # 20. Bengaluru - Forklift Operator - submitted
    {
        "full_name": "Raghavendra Srinivas",
        "mobile_number": "9845707020",
        "gender": "male",
        "dob": date(1992, 12, 1),
        "city": "Bengaluru",
        "state": "Karnataka",
        "pincode": "560058",
        "present_address": "Shed 12, 4th Phase, Peenya Industrial Area",
        "permanent_address": "At Post Mandya, District Mandya (PIN 571401)",
        "role": "FORKLIFT_OPERATOR",
        "status": "submitted",
        "has_pan": True,
        "has_bank": True,
        "language": "kn",
        "drive_title": "Flipkart Logistics - Bangalore Delivery & Fleet Operations"
    },
    # 21. Bengaluru - Facility Staff - callback
    {
        "full_name": "Manjunath Shivappa",
        "mobile_number": "9845707021",
        "gender": "male",
        "dob": date(1994, 3, 16),
        "city": "Bengaluru",
        "state": "Karnataka",
        "pincode": "560100",
        "present_address": "Room 8, Electronic City Phase 1, Near Toll Gate",
        "permanent_address": "At Post Tumakuru, Karnataka (PIN 572101)",
        "role": "FACILITY_STAFF",
        "status": "callback",
        "has_pan": False,
        "has_bank": True,
        "language": "kn",
        "drive_title": "Flipkart Logistics - Bangalore Delivery & Fleet Operations"
    },
    # 22. Bengaluru - Supervisor - rejected
    {
        "full_name": "Naveen Kumar Gowda",
        "mobile_number": "9845707022",
        "gender": "male",
        "dob": date(1987, 5, 20),
        "city": "Bengaluru",
        "state": "Karnataka",
        "pincode": "560066",
        "present_address": "Site 22, ITPL Main Road, Whitefield",
        "permanent_address": "At Post Hassan, District Hassan (PIN 573201)",
        "role": "SUPERVISOR",
        "status": "rejected",
        "has_pan": True,
        "has_bank": False,
        "language": "en",
        "drive_title": "Flipkart Logistics - Bangalore Delivery & Fleet Operations"
    },
    # 23. Chennai - Housekeeping Staff - submitted
    {
        "full_name": "Karthik Ramanathan",
        "mobile_number": "9841808023",
        "gender": "male",
        "dob": date(1995, 10, 8),
        "city": "Chennai",
        "state": "Tamil Nadu",
        "pincode": "600032",
        "present_address": "14 SIDCO Industrial Estate, Guindy, Chennai",
        "permanent_address": "At Post Chengalpattu, Tamil Nadu (PIN 603001)",
        "role": "HOUSEKEEPING_STAFF",
        "status": "submitted",
        "has_pan": True,
        "has_bank": True,
        "language": "ta",
        "drive_title": "Apollo Hospitals Chennai - Healthcare Support & Sanitation"
    },
    # 24. Chennai - Security Guard - callback
    {
        "full_name": "Murugan Palanisamy",
        "mobile_number": "9841808024",
        "gender": "male",
        "dob": date(1990, 7, 14),
        "city": "Chennai",
        "state": "Tamil Nadu",
        "pincode": "600096",
        "present_address": "Plot 89, OMR IT Express Way, Perungudi",
        "permanent_address": "At Post Villupuram, Tamil Nadu (PIN 605602)",
        "role": "SECURITY_GUARD",
        "status": "callback",
        "has_pan": True,
        "has_bank": True,
        "language": "ta",
        "drive_title": "Apollo Hospitals Chennai - Healthcare Support & Sanitation"
    },
    # 25. Coimbatore - Machine Operator - pending
    {
        "full_name": "Saravanan Govindaraj",
        "mobile_number": "9842909025",
        "gender": "male",
        "dob": date(1993, 2, 28),
        "city": "Coimbatore",
        "state": "Tamil Nadu",
        "pincode": "641004",
        "present_address": "52 Avinashi Road, Peelamedu, Coimbatore",
        "permanent_address": "At Post Pollachi, Coimbatore (PIN 642001)",
        "role": "MACHINE_OPERATOR",
        "status": "pending",
        "has_pan": True,
        "has_bank": True,
        "language": "ta",
        "drive_title": "PSG Tech & Industrial Corridor - Coimbatore Operations Drive"
    },
    # 26. Coimbatore - Warehouse General Helper - submitted
    {
        "full_name": "Meenakshi Sundaram",
        "mobile_number": "9842909026",
        "gender": "male",
        "dob": date(1996, 9, 15),
        "city": "Coimbatore",
        "state": "Tamil Nadu",
        "pincode": "641018",
        "present_address": "Quarter 16, SIDCO Industrial Estate, Kurichi",
        "permanent_address": "At Post Tiruppur, Tamil Nadu (PIN 641601)",
        "role": "WAREHOUSE_GENERAL_HELPER",
        "status": "submitted",
        "has_pan": False,
        "has_bank": True,
        "language": "ta",
        "drive_title": "PSG Tech & Industrial Corridor - Coimbatore Operations Drive"
    },
    # 27. Kolhapur - Driver - submitted
    {
        "full_name": "Shrikant Bapurao Patil",
        "mobile_number": "9822010027",
        "gender": "male",
        "dob": date(1991, 1, 20),
        "city": "Kolhapur",
        "state": "Maharashtra",
        "pincode": "416122",
        "present_address": "Plot 24, Shiroli MIDC, Kolhapur",
        "permanent_address": "At Post Hatkanangale, Kolhapur (PIN 416109)",
        "role": "DRIVER",
        "status": "submitted",
        "has_pan": True,
        "has_bank": True,
        "language": "mr",
        "drive_title": "L&T Construction - Kolhapur & Western Maharashtra Hub"
    },
    # 28. Kolhapur - Security Guard - accepted
    {
        "full_name": "Suhas Vinayak Chougule",
        "mobile_number": "9822010028",
        "gender": "male",
        "dob": date(1992, 8, 12),
        "city": "Kolhapur",
        "state": "Maharashtra",
        "pincode": "416003",
        "present_address": "Shahu Mill Road, Shahupuri, Kolhapur",
        "permanent_address": "At Post Radhanagari, District Kolhapur (PIN 416211)",
        "role": "SECURITY_GUARD",
        "status": "accepted",
        "has_pan": True,
        "has_bank": True,
        "language": "mr",
        "drive_title": "L&T Construction - Kolhapur & Western Maharashtra Hub"
    },
    # 29. Kolhapur - Facility Staff - callback
    {
        "full_name": "Swapnil Dinkar Mane",
        "mobile_number": "9822010029",
        "gender": "male",
        "dob": date(1997, 11, 23),
        "city": "Kolhapur",
        "state": "Maharashtra",
        "pincode": "416012",
        "present_address": "Line 4, Rajarampuri, Kolhapur",
        "permanent_address": "At Post Panhala, District Kolhapur (PIN 416201)",
        "role": "FACILITY_STAFF",
        "status": "callback",
        "has_pan": False,
        "has_bank": False,
        "language": "mr",
        "drive_title": "L&T Construction - Kolhapur & Western Maharashtra Hub"
    },
    # 30. Kolhapur - Forklift Operator - rejected
    {
        "full_name": "Tanaji Vithal Kamble",
        "mobile_number": "9822010030",
        "gender": "male",
        "dob": date(1989, 4, 18),
        "city": "Kolhapur",
        "state": "Maharashtra",
        "pincode": "416115",
        "present_address": "Near Railway Station, Gokul Shirgaon MIDC",
        "permanent_address": "At Post Kagal, District Kolhapur (PIN 416216)",
        "role": "FORKLIFT_OPERATOR",
        "status": "rejected",
        "has_pan": True,
        "has_bank": False,
        "language": "mr",
        "drive_title": "L&T Construction - Kolhapur & Western Maharashtra Hub"
    }
]

def seed_to_target_50():
    db = SessionLocal()
    try:
        current_count = db.query(CandidateApplication).count()
        print(f"Current candidate applications count: {current_count}")
        
        drives = get_or_create_drives(db)
        
        target = 50
        added = 0
        
        for cand in CANDIDATES_DATA:
            if current_count + added >= target:
                print(f"Reached target {target} candidates. Stopping.")
                break
                
            # Check if mobile already exists in CandidatePersonal
            existing_pers = db.query(CandidatePersonal).filter_by(mobile_number=cand["mobile_number"]).first()
            if existing_pers:
                print(f"Candidate {cand['full_name']} ({cand['mobile_number']}) already exists. Skipping.")
                continue
                
            # Create session ApplicationLink for 1:1 CandidateApplication relationship
            parent_drive = drives.get(cand["drive_title"]) or list(drives.values())[0]
            session_token = secrets.token_urlsafe(32)
            session_link = ApplicationLink(
                campaign_id=parent_drive.campaign_id,
                token=session_token,
                status="active",
                title=f"Session for {parent_drive.title}",
                is_multi_use=False
            )
            db.add(session_link)
            db.flush()
            
            # Generate unique reference number APP-XXXXXXXX
            ref_number = f"APP-{secrets.token_hex(4).upper()}"
            while db.query(CandidateApplication).filter_by(reference_number=ref_number).first():
                ref_number = f"APP-{secrets.token_hex(4).upper()}"
                
            # Stagger creation timestamps over the past 14 days
            days_ago = (added % 14) + 1
            created_time = datetime.now() - timedelta(days=days_ago, hours=added % 12, minutes=(added * 7) % 60)
            submitted_time = created_time + timedelta(minutes=15) if cand["status"] != "draft" else None
            
            app = CandidateApplication(
                application_link_id=session_link.id,
                parent_link_id=parent_drive.id,
                selected_language=cand["language"],
                current_step=4,
                status=cand["status"],
                reference_number=ref_number,
                created_at=created_time,
                submitted_at=submitted_time
            )
            db.add(app)
            db.flush()
            
            # Personal details
            personal = CandidatePersonal(
                application_id=app.id,
                full_name=cand["full_name"],
                mobile_number=cand["mobile_number"],
                date_of_birth=cand["dob"],
                gender=cand["gender"],
                profile_photo_path=None,
                selfie_verification_status="verified",
                created_at=created_time
            )
            db.add(personal)
            
            # Address details
            address = CandidateAddress(
                application_id=app.id,
                present_address=cand["present_address"],
                current_pincode=cand["pincode"],
                city=cand["city"],
                state=cand["state"],
                permanent_address=cand["permanent_address"],
                permanent_same_as_present=False,
                created_at=created_time
            )
            db.add(address)
            
            # Document readiness
            doc_readiness = CandidateDocumentReadiness(
                application_id=app.id,
                has_pan_card=cand["has_pan"],
                has_active_bank_account=cand["has_bank"],
                created_at=created_time
            )
            db.add(doc_readiness)
            
            # Job preference
            pref = CandidateJobPreference(
                application_id=app.id,
                job_role=cand["role"],
                created_at=created_time
            )
            db.add(pref)
            
            db.commit()
            added += 1
            print(f"[{current_count + added}/50] Created: {cand['full_name']} | Role: {cand['role']} | City: {cand['city']} | Status: {cand['status']}")
            
        final_count = db.query(CandidateApplication).count()
        print(f"\nFinal Total CandidateApplications: {final_count}")
        
    except Exception as e:
        db.rollback()
        print(f"Error during seeding: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_to_target_50()
