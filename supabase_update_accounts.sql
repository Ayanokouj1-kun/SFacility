-- =============================================================================
-- SMARTFACILITY: SUPABASE ACCOUNT UPDATE SCRIPT
-- Deletes old maintenance & reporter accounts and seeds a dedicated
-- maintenance account for all 8 personnel + 3 reporter accounts:
--   - maintenance   / maintenance   -> PER-001 (Juan Dela Cruz)
--   - maintenance01 / maintenance01 -> PER-002 (Pedro Santos)
--   - maintenance02 / maintenance02 -> PER-003 (Mark Reyes)
--   - maintenance03 / maintenance03 -> PER-004 (Ana Villanueva)
--   - maintenance04 / maintenance04 -> PER-005 (Carlo Mendoza)
--   - maintenance05 / maintenance05 -> PER-006 (Liza Ramos)
--   - maintenance06 / maintenance06 -> PER-007 (Ramon Garcia)
--   - maintenance07 / maintenance07 -> PER-008 (Grace Flores)
--   - reporter01    / reporter01
--   - reporter02    / reporter02
--   - reporter03    / reporter03
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$
DECLARE
    v_instance_id UUID := '00000000-0000-0000-0000-000000000000';
    v_old_auth_ids UUID[];

    v_uid_maint   UUID := gen_random_uuid();
    v_uid_maint01 UUID := gen_random_uuid();
    v_uid_maint02 UUID := gen_random_uuid();
    v_uid_maint03 UUID := gen_random_uuid();
    v_uid_maint04 UUID := gen_random_uuid();
    v_uid_maint05 UUID := gen_random_uuid();
    v_uid_maint06 UUID := gen_random_uuid();
    v_uid_maint07 UUID := gen_random_uuid();
    v_uid_rep01   UUID := gen_random_uuid();
    v_uid_rep02   UUID := gen_random_uuid();
    v_uid_rep03   UUID := gen_random_uuid();
BEGIN
    -- 1. Collect auth_user_ids of old maintenance and reporter accounts
    SELECT ARRAY(
        SELECT auth_user_id
        FROM user_profiles
        WHERE auth_user_id IS NOT NULL
          AND role IN ('maintenance', 'reporter', 'student', 'staff')
    ) INTO v_old_auth_ids;

    -- 2. Delete old maintenance and reporter profiles
    DELETE FROM user_profiles
    WHERE role IN ('maintenance', 'reporter', 'student', 'staff');

    -- 3. Delete old auth.identities & auth.users
    DELETE FROM auth.identities
    WHERE user_id = ANY(v_old_auth_ids)
       OR user_id IN (
           SELECT id FROM auth.users
           WHERE email IN (
               'juan.delacruz@smartfacility.edu',
               'pedro.santos@smartfacility.edu',
               'ana.villanueva@smartfacility.edu',
               'alejandra.cruz@smartfacility.edu',
               'maria.santos@smartfacility.edu',
               'maintenance@smartfacility.edu',
               'maintenance01@smartfacility.edu',
               'maintenance02@smartfacility.edu',
               'maintenance03@smartfacility.edu',
               'maintenance04@smartfacility.edu',
               'maintenance05@smartfacility.edu',
               'maintenance06@smartfacility.edu',
               'maintenance07@smartfacility.edu',
               'reporter01@smartfacility.edu',
               'reporter02@smartfacility.edu',
               'reporter03@smartfacility.edu'
           )
       );

    DELETE FROM auth.users
    WHERE id = ANY(v_old_auth_ids)
       OR email IN (
           'juan.delacruz@smartfacility.edu',
           'pedro.santos@smartfacility.edu',
           'ana.villanueva@smartfacility.edu',
           'alejandra.cruz@smartfacility.edu',
           'maria.santos@smartfacility.edu',
           'maintenance@smartfacility.edu',
           'maintenance01@smartfacility.edu',
           'maintenance02@smartfacility.edu',
           'maintenance03@smartfacility.edu',
           'maintenance04@smartfacility.edu',
           'maintenance05@smartfacility.edu',
           'maintenance06@smartfacility.edu',
           'maintenance07@smartfacility.edu',
           'reporter01@smartfacility.edu',
           'reporter02@smartfacility.edu',
           'reporter03@smartfacility.edu'
       );

    -- 4. Insert new Maintenance & Reporter accounts into auth.users
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
    ) VALUES
    (v_instance_id, v_uid_maint,   'authenticated', 'authenticated', 'maintenance@smartfacility.edu',   crypt('maintenance',   gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance","name":"Juan Dela Cruz","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint01, 'authenticated', 'authenticated', 'maintenance01@smartfacility.edu', crypt('maintenance01', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance01","name":"Pedro Santos","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint02, 'authenticated', 'authenticated', 'maintenance02@smartfacility.edu', crypt('maintenance02', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance02","name":"Mark Reyes","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint03, 'authenticated', 'authenticated', 'maintenance03@smartfacility.edu', crypt('maintenance03', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance03","name":"Ana Villanueva","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint04, 'authenticated', 'authenticated', 'maintenance04@smartfacility.edu', crypt('maintenance04', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance04","name":"Carlo Mendoza","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint05, 'authenticated', 'authenticated', 'maintenance05@smartfacility.edu', crypt('maintenance05', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance05","name":"Liza Ramos","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint06, 'authenticated', 'authenticated', 'maintenance06@smartfacility.edu', crypt('maintenance06', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance06","name":"Ramon Garcia","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint07, 'authenticated', 'authenticated', 'maintenance07@smartfacility.edu', crypt('maintenance07', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance07","name":"Grace Flores","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_rep01,   'authenticated', 'authenticated', 'reporter01@smartfacility.edu',    crypt('reporter01',    gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"reporter01","name":"Reporter 01","role":"reporter"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_rep02,   'authenticated', 'authenticated', 'reporter02@smartfacility.edu',    crypt('reporter02',    gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"reporter02","name":"Reporter 02","role":"reporter"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_rep03,   'authenticated', 'authenticated', 'reporter03@smartfacility.edu',    crypt('reporter03',    gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"reporter03","name":"Reporter 03","role":"reporter"}', NOW(), NOW(), '', '', '', '');

    -- 5. Insert auth.identities
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at) VALUES
    (gen_random_uuid(), v_uid_maint,   jsonb_build_object('sub', v_uid_maint::text,   'email', 'maintenance@smartfacility.edu'),   'email', v_uid_maint::text,   NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint01, jsonb_build_object('sub', v_uid_maint01::text, 'email', 'maintenance01@smartfacility.edu'), 'email', v_uid_maint01::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint02, jsonb_build_object('sub', v_uid_maint02::text, 'email', 'maintenance02@smartfacility.edu'), 'email', v_uid_maint02::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint03, jsonb_build_object('sub', v_uid_maint03::text, 'email', 'maintenance03@smartfacility.edu'), 'email', v_uid_maint03::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint04, jsonb_build_object('sub', v_uid_maint04::text, 'email', 'maintenance04@smartfacility.edu'), 'email', v_uid_maint04::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint05, jsonb_build_object('sub', v_uid_maint05::text, 'email', 'maintenance05@smartfacility.edu'), 'email', v_uid_maint05::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint06, jsonb_build_object('sub', v_uid_maint06::text, 'email', 'maintenance06@smartfacility.edu'), 'email', v_uid_maint06::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint07, jsonb_build_object('sub', v_uid_maint07::text, 'email', 'maintenance07@smartfacility.edu'), 'email', v_uid_maint07::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_rep01,   jsonb_build_object('sub', v_uid_rep01::text,   'email', 'reporter01@smartfacility.edu'),    'email', v_uid_rep01::text,   NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_rep02,   jsonb_build_object('sub', v_uid_rep02::text,   'email', 'reporter02@smartfacility.edu'),    'email', v_uid_rep02::text,   NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_rep03,   jsonb_build_object('sub', v_uid_rep03::text,   'email', 'reporter03@smartfacility.edu'),    'email', v_uid_rep03::text,   NOW(), NOW(), NOW());

    -- 6. Insert user_profiles (all 8 personnel linked 1-to-1)
    INSERT INTO user_profiles (id, auth_user_id, username, name, email, role, active, personnel_id) VALUES
    ('USR-002', v_uid_maint,   'maintenance',   'Juan Dela Cruz', 'maintenance@smartfacility.edu',   'maintenance', TRUE, 'PER-001'),
    ('USR-003', v_uid_maint01, 'maintenance01', 'Pedro Santos',   'maintenance01@smartfacility.edu', 'maintenance', TRUE, 'PER-002'),
    ('USR-004', v_uid_maint02, 'maintenance02', 'Mark Reyes',     'maintenance02@smartfacility.edu', 'maintenance', TRUE, 'PER-003'),
    ('USR-005', v_uid_maint03, 'maintenance03', 'Ana Villanueva', 'maintenance03@smartfacility.edu', 'maintenance', TRUE, 'PER-004'),
    ('USR-006', v_uid_maint04, 'maintenance04', 'Carlo Mendoza',  'maintenance04@smartfacility.edu', 'maintenance', TRUE, 'PER-005'),
    ('USR-007', v_uid_maint05, 'maintenance05', 'Liza Ramos',     'maintenance05@smartfacility.edu', 'maintenance', TRUE, 'PER-006'),
    ('USR-008', v_uid_maint06, 'maintenance06', 'Ramon Garcia',   'maintenance06@smartfacility.edu', 'maintenance', TRUE, 'PER-007'),
    ('USR-009', v_uid_maint07, 'maintenance07', 'Grace Flores',   'maintenance07@smartfacility.edu', 'maintenance', TRUE, 'PER-008'),
    ('USR-010', v_uid_rep01,   'reporter01',    'Reporter 01',    'reporter01@smartfacility.edu',    'reporter',    TRUE, NULL),
    ('USR-011', v_uid_rep02,   'reporter02',    'Reporter 02',    'reporter02@smartfacility.edu',    'reporter',    TRUE, NULL),
    ('USR-012', v_uid_rep03,   'reporter03',    'Reporter 03',    'reporter03@smartfacility.edu',    'reporter',    TRUE, NULL);

    -- 7. Re-link any orphaned issue_reports to reporter01
    UPDATE issue_reports
    SET reported_by_id = 'USR-010'
    WHERE reported_by_id IS NULL;
END $$;
