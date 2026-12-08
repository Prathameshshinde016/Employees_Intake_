import sys
sys.path.insert(0, r"c:\Users\Prathamesh\Downloads\Projects\Employee_Intake\backend")

from app.core.database import engine
from sqlalchemy import text

def run_migration():
    print("=== STARTING CONSOLIDATION & SCHEMA MIGRATION ===")
    with engine.begin() as conn:
        # 1. Add session_token column to candidate_applications if not exists
        cols = [r[0] for r in conn.execute(text("DESCRIBE candidate_applications")).fetchall()]
        if "session_token" not in cols:
            print("[1] Adding session_token column to candidate_applications...")
            conn.execute(text("ALTER TABLE candidate_applications ADD COLUMN session_token VARCHAR(64) UNIQUE NULL AFTER parent_link_id"))
            conn.execute(text("CREATE INDEX idx_ca_session_token ON candidate_applications (session_token)"))
            print("    session_token column added.")
        else:
            print("[1] session_token column already exists.")

        # 2. Populate session_token from existing single-use application_links
        print("[2] Populating session_token for existing candidate_applications...")
        res_pop = conn.execute(text("""
            UPDATE candidate_applications ca
            JOIN application_links al ON al.id = ca.application_link_id
            SET ca.session_token = al.token
            WHERE ca.session_token IS NULL
        """))
        print(f"    Populated session_token for {res_pop.rowcount} applications.")

        # 3. Ensure all session tokens exist in registration_tokens pointing to the parent/canonical link
        print("[3] Syncing tokens into registration_tokens...")
        res_reg = conn.execute(text("""
            INSERT IGNORE INTO registration_tokens (link_id, token, token_type, is_used)
            SELECT COALESCE(ca.parent_link_id, ca.application_link_id), al.token, 'single_use', 
                   IF(ca.status = 'submitted', 1, 0)
            FROM candidate_applications ca
            JOIN application_links al ON al.id = ca.application_link_id
            WHERE al.is_multi_use = 0
        """))
        print(f"    Inserted {res_reg.rowcount} tokens into registration_tokens.")

        # 4. Check if UNIQUE KEY application_link_id exists on candidate_applications and drop it
        print("[4] Checking UNIQUE KEY on candidate_applications.application_link_id...")
        indexes = conn.execute(text("SHOW INDEX FROM candidate_applications WHERE Key_name = 'application_link_id' AND Non_unique = 0")).fetchall()
        if indexes:
            print("    Dropping UNIQUE constraint application_link_id from candidate_applications...")
            # Make sure regular index exists first
            has_reg_idx = conn.execute(text("SHOW INDEX FROM candidate_applications WHERE Key_name = 'idx_candidate_applications_link'")).fetchall()
            if not has_reg_idx:
                conn.execute(text("CREATE INDEX idx_candidate_applications_link ON candidate_applications (application_link_id)"))
            conn.execute(text("ALTER TABLE candidate_applications DROP INDEX application_link_id"))
            print("    Dropped UNIQUE KEY application_link_id.")
        else:
            print("    UNIQUE KEY application_link_id is already absent.")

        # 5. Consolidate candidate_applications: update application_link_id to parent_link_id
        print("[5] Updating candidate_applications to point to canonical parent_link_id...")
        res_ca = conn.execute(text("""
            UPDATE candidate_applications
            SET application_link_id = parent_link_id
            WHERE parent_link_id IS NOT NULL AND application_link_id != parent_link_id
        """))
        print(f"    Updated {res_ca.rowcount} candidate applications to canonical parent_link_id.")

        # 6. Update candidates table: update link_id to parent_link_id if pointing to single-use link
        print("[6] Updating candidates table link_id to canonical drive link...")
        res_cand = conn.execute(text("""
            UPDATE candidates c
            JOIN application_links al ON al.id = c.link_id
            JOIN candidate_applications ca ON ca.session_token = c.registration_token
            SET c.link_id = ca.application_link_id
            WHERE al.is_multi_use = 0 AND ca.application_link_id IS NOT NULL
        """))
        print(f"    Updated {res_cand.rowcount} candidates to canonical link_id.")

        # 7. Safe consolidation of duplicate session links in application_links
        print("[7] Safely removing consolidated session links from application_links...")
        res_del = conn.execute(text("""
            DELETE FROM application_links
            WHERE is_multi_use = 0
              AND id NOT IN (SELECT application_link_id FROM candidate_applications)
        """))
        print(f"    Consolidated and removed {res_del.rowcount} dummy session links.")

        # 8. For any remaining single-use links in application_links, set campaign_id = NULL
        print("[8] Setting campaign_id = NULL for any remaining is_multi_use=0 links...")
        res_null = conn.execute(text("""
            UPDATE application_links
            SET campaign_id = NULL
            WHERE is_multi_use = 0 AND campaign_id IS NOT NULL
        """))
        print(f"    Cleared campaign_id for {res_null.rowcount} single-use links.")

        # 9. Check for duplicate campaign_id in application_links
        print("[9] Checking for duplicate campaign_id in application_links...")
        dups = conn.execute(text("""
            SELECT campaign_id, COUNT(*) as cnt
            FROM application_links
            WHERE campaign_id IS NOT NULL
            GROUP BY campaign_id
            HAVING COUNT(*) > 1
        """)).fetchall()
        if dups:
            print(f"    WARNING: Found {len(dups)} duplicate campaign_ids:")
            for d in dups:
                print("   ", dict(d._mapping))
            raise RuntimeError("Cannot add UNIQUE constraint due to duplicate campaign_ids!")
        else:
            print("    Verified ZERO duplicate campaign_ids in application_links.")

        # 10. Add database-level uniqueness constraint on application_links.campaign_id
        print("[10] Adding UNIQUE constraint uq_application_links_campaign on application_links(campaign_id)...")
        existing_uq = conn.execute(text("SHOW INDEX FROM application_links WHERE Key_name = 'uq_application_links_campaign'")).fetchall()
        if not existing_uq:
            conn.execute(text("ALTER TABLE application_links ADD CONSTRAINT uq_application_links_campaign UNIQUE (campaign_id)"))
            print("    UNIQUE constraint uq_application_links_campaign added successfully.")
        else:
            print("    UNIQUE constraint uq_application_links_campaign already exists.")

    print("\n=== MIGRATION COMPLETED SUCCESSFULLY ===")

if __name__ == "__main__":
    run_migration()
