from collections import Counter
from app.core.database import SessionLocal
from app.models.candidate_application import CandidateApplication

db = SessionLocal()
apps = db.query(CandidateApplication).all()
print(f"Total candidate records: {len(apps)}")

statuses = Counter([a.status for a in apps])
print("\n--- Status Distribution ---")
for s, count in statuses.items():
    print(f"  {s}: {count}")

cities = Counter([a.address.city for a in apps if a.address])
print("\n--- City Distribution ---")
for c, count in sorted(cities.items()):
    print(f"  {c}: {count}")

roles = Counter()
for a in apps:
    for p in a.job_preferences:
        roles[p.job_role] += 1
print("\n--- Job Roles Distribution ---")
for r, count in sorted(roles.items()):
    print(f"  {r}: {count}")

doc_combos = Counter()
for a in apps:
    if a.document_readiness:
        pan = "Verified" if a.document_readiness.has_pan_card else "Pending"
        bank = "Verified" if a.document_readiness.has_active_bank_account else "Pending"
        doc_combos[f"PAN {pan} / Bank {bank}"] += 1
print("\n--- PAN & Bank Combinations ---")
for combo, count in sorted(doc_combos.items()):
    print(f"  {combo}: {count}")

# Check uniqueness of mobile numbers and reference numbers
mobiles = [a.personal.mobile_number for a in apps if a.personal]
refs = [a.reference_number for a in apps if a.reference_number]
print(f"\nUnique Mobiles: {len(set(mobiles))} / {len(mobiles)}")
print(f"Unique Reference Numbers: {len(set(refs))} / {len(refs)}")
