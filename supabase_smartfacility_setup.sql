-- =============================================================================
-- SMARTFACILITY: COMPLETE SUPABASE POSTGRESQL DATABASE SCHEMA & SEED SCRIPT
-- Thesis: Development of an Intelligent School Facility Issue Reporting Support
--         with Matching Algorithm and Status Tracking
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Clean existing schema & previously seeded auth accounts if re-running
DROP TABLE IF EXISTS issue_feedbacks CASCADE;
DROP TABLE IF EXISTS issue_progress_notes CASCADE;
DROP TABLE IF EXISTS issue_timeline CASCADE;
DROP TABLE IF EXISTS issue_reports CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS system_settings CASCADE;
DROP TABLE IF EXISTS school_locations CASCADE;
DROP TABLE IF EXISTS personnel CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;

DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS personnel_availability CASCADE;
DROP TYPE IF EXISTS issue_priority CASCADE;
DROP TYPE IF EXISTS issue_status CASCADE;
DROP TYPE IF EXISTS assignment_method CASCADE;

DELETE FROM auth.identities
WHERE user_id IN (
    SELECT id FROM auth.users
    WHERE email LIKE '%@smartfacility.edu'
       OR email LIKE '%@facilitycare.edu'
       OR email LIKE '%@student.edu'
);

DELETE FROM auth.users
WHERE email LIKE '%@smartfacility.edu'
   OR email LIKE '%@facilitycare.edu'
   OR email LIKE '%@student.edu';

-- -----------------------------------------------------------------------------
-- 1. ENUMS
-- -----------------------------------------------------------------------------
CREATE TYPE user_role AS ENUM ('sys_admin', 'admin', 'maintenance', 'reporter', 'student', 'staff');
CREATE TYPE personnel_availability AS ENUM ('Available', 'Busy', 'Unavailable');
CREATE TYPE issue_priority AS ENUM ('Low', 'Medium', 'High', 'Urgent');
CREATE TYPE issue_status AS ENUM ('Pending', 'Assigned', 'In Progress', 'Resolved', 'Rejected');
CREATE TYPE assignment_method AS ENUM ('recommended', 'auto', 'manual');

-- -----------------------------------------------------------------------------
-- 2. PERSONNEL (Maintenance Team / Technicians)
-- -----------------------------------------------------------------------------
CREATE TABLE personnel (
    id TEXT PRIMARY KEY,                       -- e.g. 'PER-001'
    employee_id TEXT UNIQUE NOT NULL,          -- e.g. 'SF-EMP-1042'
    name TEXT NOT NULL,
    specialization TEXT NOT NULL,
    skills TEXT[] NOT NULL DEFAULT '{}',
    availability personnel_availability NOT NULL DEFAULT 'Available',
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    base_location TEXT NOT NULL DEFAULT 'Main Campus',
    capacity INT NOT NULL DEFAULT 5,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. USER PROFILES
-- -----------------------------------------------------------------------------
CREATE TABLE user_profiles (
    id TEXT PRIMARY KEY,                       -- e.g. 'USR-000'
    auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
    username TEXT UNIQUE NOT NULL,             -- e.g. 'sysadmin'
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role user_role NOT NULL DEFAULT 'reporter',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    personnel_id TEXT REFERENCES personnel(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. CAMPUS LOCATIONS & FACILITIES
-- -----------------------------------------------------------------------------
CREATE TABLE school_locations (
    id TEXT PRIMARY KEY,                       -- e.g. 'LOC-001'
    building TEXT NOT NULL,
    floor TEXT NOT NULL,
    room TEXT NOT NULL,
    label TEXT NOT NULL,
    facility_type TEXT DEFAULT 'General',      -- e.g. 'Classroom', 'Laboratory', 'Restroom'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 5. ISSUE REPORTS (Core Reporting Module)
-- -----------------------------------------------------------------------------
CREATE TABLE issue_reports (
    id TEXT PRIMARY KEY,                       -- e.g. 'FC-2026-008'
    title TEXT NOT NULL,
    category TEXT NOT NULL,                    -- 'Electrical', 'Plumbing', etc.
    description TEXT NOT NULL,
    building TEXT NOT NULL,
    location TEXT NOT NULL,                    -- Specific room / area
    priority issue_priority NOT NULL DEFAULT 'Medium',
    status issue_status NOT NULL DEFAULT 'Pending',
    reported_by_id TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,
    reported_by TEXT NOT NULL,
    reporter_role TEXT NOT NULL DEFAULT 'reporter',
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    assigned_personnel_id TEXT REFERENCES personnel(id) ON DELETE SET NULL,
    image_url TEXT,
    resolution TEXT DEFAULT '',
    resolved_at TIMESTAMPTZ,

    -- Matching algorithm metadata breakdown
    assignment_score NUMERIC(5,2),
    assignment_method assignment_method,
    assignment_reasons TEXT[] DEFAULT '{}',
    assigned_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 6. ISSUE TIMELINE & AUDIT LOG (Status Tracking)
-- -----------------------------------------------------------------------------
CREATE TABLE issue_timeline (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id TEXT NOT NULL REFERENCES issue_reports(id) ON DELETE CASCADE,
    status issue_status NOT NULL,
    note TEXT NOT NULL,
    actor TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 7. PROGRESS NOTES & PHOTOS (Technician on-site updates)
-- -----------------------------------------------------------------------------
CREATE TABLE issue_progress_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id TEXT NOT NULL REFERENCES issue_reports(id) ON DELETE CASCADE,
    author TEXT NOT NULL,
    text TEXT NOT NULL,
    photo_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 8. ISSUE FEEDBACK & RATINGS (Post-Resolution Reporter Feedback)
-- -----------------------------------------------------------------------------
CREATE TABLE issue_feedbacks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id TEXT UNIQUE NOT NULL REFERENCES issue_reports(id) ON DELETE CASCADE,
    rating INT CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    comment TEXT DEFAULT '',
    submitted_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 9. NOTIFICATIONS & ALERTS
-- -----------------------------------------------------------------------------
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_user_id TEXT REFERENCES user_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    report_id TEXT REFERENCES issue_reports(id) ON DELETE SET NULL,
    kind TEXT NOT NULL DEFAULT 'New report',   -- 'New report', 'Assignment', 'Progress', 'Resolved'
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 10. SYSTEM CONFIGURATION & ALGORITHM WEIGHTS
-- -----------------------------------------------------------------------------
CREATE TABLE system_settings (
    id INT PRIMARY KEY DEFAULT 1,
    school_name TEXT NOT NULL DEFAULT 'Northfield Learning Academy',
    campus TEXT NOT NULL DEFAULT 'Main campus',
    urgent_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    enabled_categories TEXT[] NOT NULL DEFAULT ARRAY[
        'Electrical',
        'Plumbing',
        'Carpentry',
        'HVAC / Ventilation',
        'Furniture',
        'Cleaning and Sanitation',
        'Structural Damage',
        'Internet / Network',
        'Safety and Security',
        'Other'
    ],
    custom_categories TEXT[] NOT NULL DEFAULT '{}',
    -- 5-Factor Matching Weights (Default sum = 100%)
    weight_expertise NUMERIC(5,2) NOT NULL DEFAULT 35.00,
    weight_availability NUMERIC(5,2) NOT NULL DEFAULT 25.00,
    weight_workload NUMERIC(5,2) NOT NULL DEFAULT 20.00,
    weight_location NUMERIC(5,2) NOT NULL DEFAULT 10.00,
    weight_track_record NUMERIC(5,2) NOT NULL DEFAULT 10.00,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 11. INDEXES FOR PERFORMANCE
-- -----------------------------------------------------------------------------
CREATE INDEX idx_user_profiles_username ON user_profiles(username);
CREATE INDEX idx_issue_reports_status ON issue_reports(status);
CREATE INDEX idx_issue_reports_priority ON issue_reports(priority);
CREATE INDEX idx_issue_reports_assigned ON issue_reports(assigned_personnel_id);
CREATE INDEX idx_issue_reports_reported_by ON issue_reports(reported_by_id);
CREATE INDEX idx_personnel_availability ON personnel(availability);
CREATE INDEX idx_timeline_report_id ON issue_timeline(report_id);
CREATE INDEX idx_notifications_recipient ON notifications(recipient_user_id, is_read);

-- -----------------------------------------------------------------------------
-- 12. ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE personnel ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_progress_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_feedbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read locations" ON school_locations FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Public read personnel" ON personnel FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Public read settings" ON system_settings FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Public read reports" ON issue_reports FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Public insert reports" ON issue_reports FOR INSERT TO authenticated, anon WITH CHECK (true);
CREATE POLICY "Public update reports" ON issue_reports FOR UPDATE TO authenticated, anon USING (true);
CREATE POLICY "Public read timeline" ON issue_timeline FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Public insert timeline" ON issue_timeline FOR INSERT TO authenticated, anon WITH CHECK (true);
CREATE POLICY "Public read notes" ON issue_progress_notes FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Public insert notes" ON issue_progress_notes FOR INSERT TO authenticated, anon WITH CHECK (true);
CREATE POLICY "Public read feedbacks" ON issue_feedbacks FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Public insert feedbacks" ON issue_feedbacks FOR INSERT TO authenticated, anon WITH CHECK (true);
CREATE POLICY "Public read notifications" ON notifications FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Public update notifications" ON notifications FOR UPDATE TO authenticated, anon USING (true);
CREATE POLICY "Public read profiles" ON user_profiles FOR SELECT TO authenticated, anon USING (true);

-- =============================================================================
-- FRESH UPDATED SEED DATA (All Tables + Supabase Auth Login Credentials)
-- =============================================================================

-- 1. System Settings
INSERT INTO system_settings (
    id, school_name, campus, urgent_alerts,
    weight_expertise, weight_availability, weight_workload, weight_location, weight_track_record
) VALUES (
    1, 'Northfield Learning Academy', 'Main campus', TRUE,
    35.00, 25.00, 20.00, 10.00, 10.00
);

-- 2. Maintenance Personnel
INSERT INTO personnel (id, employee_id, name, specialization, skills, availability, email, phone, base_location, capacity) VALUES
('PER-001', 'SF-EMP-1042', 'Juan Dela Cruz', 'Electrician', ARRAY['Electrical', 'Safety inspection', 'Wiring'], 'Available', 'juan.delacruz@smartfacility.edu', '+63 917 555 0142', 'Building A', 5),
('PER-002', 'SF-EMP-1047', 'Pedro Santos', 'General Maintenance', ARRAY['Electrical', 'Carpentry', 'Safety inspection'], 'Busy', 'pedro.santos@smartfacility.edu', '+63 917 555 0147', 'Building B', 5),
('PER-003', 'SF-EMP-1083', 'Mark Reyes', 'Electrician', ARRAY['Electrical', 'Wiring', 'Lighting'], 'Unavailable', 'mark.reyes@smartfacility.edu', '+63 917 555 0183', 'Building C', 4),
('PER-004', 'SF-EMP-1102', 'Ana Villanueva', 'Plumber', ARRAY['Plumbing', 'Drainage', 'Water systems'], 'Available', 'ana.villanueva@smartfacility.edu', '+63 917 555 0202', 'Building B', 5),
('PER-005', 'SF-EMP-1116', 'Carlo Mendoza', 'HVAC Technician', ARRAY['HVAC / Ventilation', 'Fans', 'Air conditioning'], 'Busy', 'carlo.mendoza@smartfacility.edu', '+63 917 555 0216', 'Building C', 4),
('PER-006', 'SF-EMP-1138', 'Liza Ramos', 'IT Technician', ARRAY['Internet / Network', 'Wi-Fi', 'Computer labs'], 'Available', 'liza.ramos@smartfacility.edu', '+63 917 555 0238', 'Computer Laboratory', 4),
('PER-007', 'SF-EMP-1151', 'Ramon Garcia', 'Carpenter', ARRAY['Carpentry', 'Furniture', 'Doors'], 'Available', 'ramon.garcia@smartfacility.edu', '+63 917 555 0251', 'Building A', 5),
('PER-008', 'SF-EMP-1194', 'Grace Flores', 'Cleaning Personnel', ARRAY['Cleaning and Sanitation', 'Drainage', 'Waste management'], 'Busy', 'grace.flores@smartfacility.edu', '+63 917 555 0294', 'School Canteen', 6);

-- 3. Auth Users, Identities & User Profiles (Login Credentials)
DO $$
DECLARE
    v_instance_id UUID := '00000000-0000-0000-0000-000000000000';
    v_uid_sysadmin UUID := gen_random_uuid();
    v_uid_admin UUID := gen_random_uuid();
    v_uid_maint UUID := gen_random_uuid();
    v_uid_maint01 UUID := gen_random_uuid();
    v_uid_maint02 UUID := gen_random_uuid();
    v_uid_maint03 UUID := gen_random_uuid();
    v_uid_maint04 UUID := gen_random_uuid();
    v_uid_maint05 UUID := gen_random_uuid();
    v_uid_maint06 UUID := gen_random_uuid();
    v_uid_maint07 UUID := gen_random_uuid();
    v_uid_rep01 UUID := gen_random_uuid();
    v_uid_rep02 UUID := gen_random_uuid();
    v_uid_rep03 UUID := gen_random_uuid();
BEGIN
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
    ) VALUES
    (v_instance_id, v_uid_sysadmin, 'authenticated', 'authenticated', 'sysadmin@smartfacility.edu', crypt('sysadmin', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"sysadmin","name":"System Administrator","role":"sys_admin"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_admin, 'authenticated', 'authenticated', 'admin@smartfacility.edu', crypt('admin', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"admin","name":"Facility Administrator","role":"admin"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint, 'authenticated', 'authenticated', 'maintenance@smartfacility.edu', crypt('maintenance', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance","name":"Juan Dela Cruz","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint01, 'authenticated', 'authenticated', 'maintenance01@smartfacility.edu', crypt('maintenance01', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance01","name":"Pedro Santos","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint02, 'authenticated', 'authenticated', 'maintenance02@smartfacility.edu', crypt('maintenance02', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance02","name":"Mark Reyes","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint03, 'authenticated', 'authenticated', 'maintenance03@smartfacility.edu', crypt('maintenance03', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance03","name":"Ana Villanueva","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint04, 'authenticated', 'authenticated', 'maintenance04@smartfacility.edu', crypt('maintenance04', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance04","name":"Carlo Mendoza","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint05, 'authenticated', 'authenticated', 'maintenance05@smartfacility.edu', crypt('maintenance05', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance05","name":"Liza Ramos","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint06, 'authenticated', 'authenticated', 'maintenance06@smartfacility.edu', crypt('maintenance06', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance06","name":"Ramon Garcia","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_maint07, 'authenticated', 'authenticated', 'maintenance07@smartfacility.edu', crypt('maintenance07', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"maintenance07","name":"Grace Flores","role":"maintenance"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_rep01, 'authenticated', 'authenticated', 'reporter01@smartfacility.edu', crypt('reporter01', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"reporter01","name":"Reporter 01","role":"reporter"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_rep02, 'authenticated', 'authenticated', 'reporter02@smartfacility.edu', crypt('reporter02', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"reporter02","name":"Reporter 02","role":"reporter"}', NOW(), NOW(), '', '', '', ''),
    (v_instance_id, v_uid_rep03, 'authenticated', 'authenticated', 'reporter03@smartfacility.edu', crypt('reporter03', gen_salt('bf')), NOW(), '{"provider":"email","providers":["email"]}', '{"username":"reporter03","name":"Reporter 03","role":"reporter"}', NOW(), NOW(), '', '', '', '');

    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at) VALUES
    (gen_random_uuid(), v_uid_sysadmin, jsonb_build_object('sub', v_uid_sysadmin::text, 'email', 'sysadmin@smartfacility.edu'), 'email', v_uid_sysadmin::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_admin, jsonb_build_object('sub', v_uid_admin::text, 'email', 'admin@smartfacility.edu'), 'email', v_uid_admin::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint, jsonb_build_object('sub', v_uid_maint::text, 'email', 'maintenance@smartfacility.edu'), 'email', v_uid_maint::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint01, jsonb_build_object('sub', v_uid_maint01::text, 'email', 'maintenance01@smartfacility.edu'), 'email', v_uid_maint01::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint02, jsonb_build_object('sub', v_uid_maint02::text, 'email', 'maintenance02@smartfacility.edu'), 'email', v_uid_maint02::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint03, jsonb_build_object('sub', v_uid_maint03::text, 'email', 'maintenance03@smartfacility.edu'), 'email', v_uid_maint03::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint04, jsonb_build_object('sub', v_uid_maint04::text, 'email', 'maintenance04@smartfacility.edu'), 'email', v_uid_maint04::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint05, jsonb_build_object('sub', v_uid_maint05::text, 'email', 'maintenance05@smartfacility.edu'), 'email', v_uid_maint05::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint06, jsonb_build_object('sub', v_uid_maint06::text, 'email', 'maintenance06@smartfacility.edu'), 'email', v_uid_maint06::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_maint07, jsonb_build_object('sub', v_uid_maint07::text, 'email', 'maintenance07@smartfacility.edu'), 'email', v_uid_maint07::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_rep01, jsonb_build_object('sub', v_uid_rep01::text, 'email', 'reporter01@smartfacility.edu'), 'email', v_uid_rep01::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_rep02, jsonb_build_object('sub', v_uid_rep02::text, 'email', 'reporter02@smartfacility.edu'), 'email', v_uid_rep02::text, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_uid_rep03, jsonb_build_object('sub', v_uid_rep03::text, 'email', 'reporter03@smartfacility.edu'), 'email', v_uid_rep03::text, NOW(), NOW(), NOW());

    INSERT INTO user_profiles (id, auth_user_id, username, name, email, role, active, personnel_id) VALUES
    ('USR-000', v_uid_sysadmin, 'sysadmin', 'System Administrator', 'sysadmin@smartfacility.edu', 'sys_admin', TRUE, NULL),
    ('USR-001', v_uid_admin, 'admin', 'Facility Administrator', 'admin@smartfacility.edu', 'admin', TRUE, NULL),
    ('USR-002', v_uid_maint, 'maintenance', 'Juan Dela Cruz', 'maintenance@smartfacility.edu', 'maintenance', TRUE, 'PER-001'),
    ('USR-003', v_uid_maint01, 'maintenance01', 'Pedro Santos', 'maintenance01@smartfacility.edu', 'maintenance', TRUE, 'PER-002'),
    ('USR-004', v_uid_maint02, 'maintenance02', 'Mark Reyes', 'maintenance02@smartfacility.edu', 'maintenance', TRUE, 'PER-003'),
    ('USR-005', v_uid_maint03, 'maintenance03', 'Ana Villanueva', 'maintenance03@smartfacility.edu', 'maintenance', TRUE, 'PER-004'),
    ('USR-006', v_uid_maint04, 'maintenance04', 'Carlo Mendoza', 'maintenance04@smartfacility.edu', 'maintenance', TRUE, 'PER-005'),
    ('USR-007', v_uid_maint05, 'maintenance05', 'Liza Ramos', 'maintenance05@smartfacility.edu', 'maintenance', TRUE, 'PER-006'),
    ('USR-008', v_uid_maint06, 'maintenance06', 'Ramon Garcia', 'maintenance06@smartfacility.edu', 'maintenance', TRUE, 'PER-007'),
    ('USR-009', v_uid_maint07, 'maintenance07', 'Grace Flores', 'maintenance07@smartfacility.edu', 'maintenance', TRUE, 'PER-008'),
    ('USR-010', v_uid_rep01, 'reporter01', 'Reporter 01', 'reporter01@smartfacility.edu', 'reporter', TRUE, NULL),
    ('USR-011', v_uid_rep02, 'reporter02', 'Reporter 02', 'reporter02@smartfacility.edu', 'reporter', TRUE, NULL),
    ('USR-012', v_uid_rep03, 'reporter03', 'Reporter 03', 'reporter03@smartfacility.edu', 'reporter', TRUE, NULL);
END $$;

-- 4. School Locations
INSERT INTO school_locations (id, building, floor, room, label, facility_type) VALUES
('LOC-001', 'Building A', '2nd floor', 'Room 204', 'Building A · Room 204', 'Classroom'),
('LOC-002', 'Building A', '1st floor', 'Room 102', 'Building A · Room 102', 'Classroom'),
('LOC-003', 'Building B', '2nd floor', 'Room 205', 'Building B · Room 205', 'Classroom'),
('LOC-004', 'Building B', 'Ground floor', 'Comfort Room', 'Building B · Comfort Room', 'Restroom'),
('LOC-005', 'Building C', '3rd floor', 'Room 301', 'Building C · Room 301', 'Classroom'),
('LOC-006', 'Building C', '1st floor', 'Room 105', 'Building C · Room 105', 'Classroom'),
('LOC-007', 'Computer Laboratory', '2nd floor', 'Computer Lab 1', 'Computer Laboratory · Lab 1', 'Laboratory'),
('LOC-008', 'School Canteen', 'Ground floor', 'Wash area', 'School Canteen · Wash area', 'Dining & Sanitation');

-- 5. Issue Reports
INSERT INTO issue_reports (
    id, title, category, description, building, location, priority, status,
    reported_by_id, reported_by, reporter_role, submitted_at,
    assigned_personnel_id, assignment_score, assignment_method, assignment_reasons, assigned_at,
    resolution, resolved_at
) VALUES
(
    'FC-2026-008',
    'Broken electrical outlet',
    'Electrical',
    'The outlet beside the teacher''s desk is loose and sparks when a charger is plugged in.',
    'Building A',
    'Room 204',
    'Urgent',
    'Pending',
    'USR-010',
    'Reporter 01',
    'reporter',
    '2026-11-26T08:45:00.000Z',
    NULL, NULL, NULL, '{}', NULL, '', NULL
),
(
    'FC-2026-007',
    'Leaking faucet',
    'Plumbing',
    'The sink faucet continues dripping and water is pooling beneath the basin.',
    'Building B',
    'Comfort Room',
    'Medium',
    'Assigned',
    'USR-011',
    'Reporter 02',
    'reporter',
    '2026-11-25T09:15:00.000Z',
    'PER-004', 91.00, 'recommended',
    ARRAY['Matched specialization and campus zone', 'Direct expertise in plumbing'],
    '2026-11-25T11:15:00.000Z', '', NULL
),
(
    'FC-2026-006',
    'Broken classroom chair',
    'Furniture',
    'One plastic desk chair has a cracked leg bracket and wobbles dangerously when used.',
    'Building A',
    'Room 102',
    'Low',
    'Resolved',
    'USR-010',
    'Reporter 01',
    'reporter',
    '2026-11-24T14:45:00.000Z',
    'PER-007', 89.00, 'recommended',
    ARRAY['Carpentry and furniture specialization'],
    '2026-11-24T16:45:00.000Z',
    'Replaced broken chair with newly repaired unit from the carpentry storage.',
    '2026-11-25T10:30:00.000Z'
),
(
    'FC-2026-005',
    'Ceiling fan not rotating',
    'HVAC / Ventilation',
    'The front ceiling fan hums loudly when switched on but the blades do not spin.',
    'Building C',
    'Room 301',
    'Medium',
    'Assigned',
    'USR-011',
    'Reporter 02',
    'reporter',
    '2026-11-22T08:10:00.000Z',
    'PER-005', 86.00, 'recommended',
    ARRAY['HVAC and fan repair specialization'],
    '2026-11-22T10:10:00.000Z', '', NULL
),
(
    'FC-2026-004',
    'Damaged classroom ceiling',
    'Structural Damage',
    'A ceiling panel is sagging near the windows after last night''s rain.',
    'Building B',
    'Room 205',
    'High',
    'Pending',
    'USR-011',
    'Reporter 02',
    'reporter',
    '2026-11-20T10:05:00.000Z',
    NULL, NULL, NULL, '{}', NULL, '', NULL
),
(
    'FC-2026-003',
    'Poor internet connection',
    'Internet / Network',
    'Wireless access drops repeatedly across the computer lab during online lessons.',
    'Computer Laboratory',
    'Computer Lab 1',
    'Medium',
    'Assigned',
    'USR-010',
    'Reporter 01',
    'reporter',
    '2026-11-19T07:30:00.000Z',
    'PER-006', 93.00, 'recommended',
    ARRAY['IT Technician located in Computer Lab'],
    '2026-11-19T09:30:00.000Z', '', NULL
),
(
    'FC-2026-002',
    'Broken classroom door lock',
    'Safety and Security',
    'The classroom door lock sticks and does not latch securely after use.',
    'Building C',
    'Room 105',
    'High',
    'In Progress',
    'USR-011',
    'Reporter 02',
    'reporter',
    '2026-11-18T11:40:00.000Z',
    'PER-001', 82.00, 'manual',
    ARRAY['Safety inspection and carpentry capability'],
    '2026-11-18T13:40:00.000Z', '', NULL
),
(
    'FC-2026-001',
    'Clogged drainage',
    'Cleaning and Sanitation',
    'Water drains slowly from the floor drain near the canteen wash area.',
    'School Canteen',
    'Wash area',
    'Medium',
    'Pending',
    'USR-010',
    'Reporter 01',
    'reporter',
    '2026-11-17T09:20:00.000Z',
    NULL, NULL, NULL, '{}', NULL, '', NULL
);

-- 6. Timeline Events
INSERT INTO issue_timeline (report_id, status, note, actor, created_at) VALUES
('FC-2026-008', 'Pending', 'Issue report submitted for review.', 'Alejandra Cruz', '2026-11-26T08:45:00.000Z'),
('FC-2026-007', 'Pending', 'Issue report submitted for review.', 'Maria Santos', '2026-11-25T09:15:00.000Z'),
('FC-2026-007', 'Assigned', 'Maintenance personnel matched and assigned to this report.', 'Facility Administrator', '2026-11-25T11:15:00.000Z'),
('FC-2026-006', 'Pending', 'Issue report submitted for review.', 'Alejandra Cruz', '2026-11-24T14:45:00.000Z'),
('FC-2026-006', 'Assigned', 'Maintenance personnel matched and assigned to this report.', 'Facility Administrator', '2026-11-24T16:45:00.000Z'),
('FC-2026-006', 'In Progress', 'Work acknowledged and started on site.', 'Ramon Garcia', '2026-11-24T20:45:00.000Z'),
('FC-2026-006', 'Resolved', 'Repair completed and verified.', 'Ramon Garcia', '2026-11-25T10:30:00.000Z'),
('FC-2026-002', 'Pending', 'Issue report submitted for review.', 'Maria Santos', '2026-11-18T11:40:00.000Z'),
('FC-2026-002', 'Assigned', 'Maintenance personnel matched and assigned to this report.', 'Facility Administrator', '2026-11-18T13:40:00.000Z'),
('FC-2026-002', 'In Progress', 'Work acknowledged and started on site.', 'Juan Dela Cruz', '2026-11-18T17:40:00.000Z');

-- 7. Progress Notes
INSERT INTO issue_progress_notes (report_id, author, text, photo_url, created_at) VALUES
('FC-2026-002', 'Juan Dela Cruz', 'Inspected the latch mechanism; internal spring is jammed. Sourced replacement latch assembly.', NULL, '2026-11-18T18:00:00.000Z'),
('FC-2026-006', 'Ramon Garcia', 'Removed cracked bracket and reinforced leg joint before final test.', NULL, '2026-11-25T09:00:00.000Z');

-- 8. Feedbacks
INSERT INTO issue_feedbacks (report_id, rating, comment, submitted_by, created_at) VALUES
('FC-2026-006', 5, 'Quick response! The classroom chair was replaced before the next morning class.', 'Alejandra Cruz', '2026-11-25T11:00:00.000Z');

-- 9. Notifications
INSERT INTO notifications (recipient_user_id, title, description, report_id, kind, is_read, created_at) VALUES
('USR-001', 'Urgent report submitted', 'Broken electrical outlet · Building A, Room 204', 'FC-2026-008', 'New report', FALSE, '2026-11-26T08:45:00.000Z'),
('USR-011', 'Assignment updated', 'Leaking faucet assigned to Ana Villanueva', 'FC-2026-007', 'Assignment', FALSE, '2026-11-25T09:15:00.000Z'),
('USR-010', 'Issue resolved', 'Broken classroom chair · Building A, Room 102', 'FC-2026-006', 'Resolved', TRUE, '2026-11-24T14:45:00.000Z');

-- =============================================================================
-- SEEDED LOGIN CREDENTIALS REFERENCE
-- =============================================================================
-- Role                     | Username       | Password       | Personnel
-- -------------------------|----------------|----------------|--------------------------
-- System Administrator     | sysadmin       | sysadmin       | —
-- Facility Administrator   | admin          | admin          | —
-- Maintenance Personnel    | maintenance    | maintenance    | PER-001 (Juan Dela Cruz)
-- Maintenance Personnel    | maintenance01  | maintenance01  | PER-002 (Pedro Santos)
-- Maintenance Personnel    | maintenance02  | maintenance02  | PER-003 (Mark Reyes)
-- Maintenance Personnel    | maintenance03  | maintenance03  | PER-004 (Ana Villanueva)
-- Maintenance Personnel    | maintenance04  | maintenance04  | PER-005 (Carlo Mendoza)
-- Maintenance Personnel    | maintenance05  | maintenance05  | PER-006 (Liza Ramos)
-- Maintenance Personnel    | maintenance06  | maintenance06  | PER-007 (Ramon Garcia)
-- Maintenance Personnel    | maintenance07  | maintenance07  | PER-008 (Grace Flores)
-- Reporter                 | reporter01     | reporter01     | —
-- Reporter                 | reporter02     | reporter02     | —
-- Reporter                 | reporter03     | reporter03     | —
-- =============================================================================

-- =============================================================================
-- PROFILE PHOTO (AVATAR) STORAGE — Supabase Storage + RLS
-- =============================================================================
-- Run this AFTER the main schema above.
-- It creates the 'avatars' Storage bucket and policies so each authenticated
-- user can upload and update only their own profile photo.
-- =============================================================================

-- 1. Create the storage bucket (private, with a 2 MB file-size limit)
-- NOTE: Run via Supabase Dashboard > Storage > New bucket, OR via the
--       Storage API. The SQL below uses the internal storage schema.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  TRUE,                                    -- public URLs for <img src=...>
  2097152,                                 -- 2 MB in bytes
  ARRAY['image/jpeg','image/png','image/webp','image/gif']
)
ON CONFLICT (id) DO UPDATE
  SET public             = EXCLUDED.public,
      file_size_limit    = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Add avatar_url column to user_profiles (safe to run multiple times)
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT NULL;

-- 3. Storage RLS policies
--    Policy A: Any authenticated user can read any avatar (bucket is public,
--              but defence-in-depth keeps SQL reads restricted to auth users).
DROP POLICY IF EXISTS "avatars: authenticated read" ON storage.objects;
CREATE POLICY "avatars: authenticated read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars' AND auth.role() = 'authenticated');

--    Policy B: A user can INSERT their own avatar into <uid>/avatar.<ext>
DROP POLICY IF EXISTS "avatars: owner insert" ON storage.objects;
CREATE POLICY "avatars: owner insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

--    Policy C: A user can UPDATE (replace) their own avatar
DROP POLICY IF EXISTS "avatars: owner update" ON storage.objects;
CREATE POLICY "avatars: owner update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

--    Policy D: A user can DELETE their own avatar
DROP POLICY IF EXISTS "avatars: owner delete" ON storage.objects;
CREATE POLICY "avatars: owner delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 4. RLS policy on user_profiles: users can update only their own avatar_url
DROP POLICY IF EXISTS "user_profiles: owner update avatar" ON user_profiles;
CREATE POLICY "user_profiles: owner update avatar"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = auth_user_id)
  WITH CHECK (auth.uid() = auth_user_id);

-- =============================================================================
-- HOW THE AVATAR FEATURE WORKS (integration guide)
-- =============================================================================
-- Frontend (demo mode / localStorage):
--   • Users upload a photo on the /profile page.
--   • The image is read as a base-64 Data URL and stored in localStorage
--     under the facilitycare-demo-v1 key (DemoUser.avatarUrl field).
--   • The avatar is displayed in the top-bar dropdown, the profile page,
--     and the User Management table.
--
-- Production (Supabase Storage):
--   Replace the localStorage logic with:
--
--   import { createClient } from "@supabase/supabase-js";
--   const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
--
--   // Upload
--   const path = `${user.id}/avatar.${file.name.split(".").pop()}`;
--   const { error } = await supabase.storage
--     .from("avatars")
--     .upload(path, file, { upsert: true, contentType: file.type });
--   if (!error) {
--     const { data } = supabase.storage.from("avatars").getPublicUrl(path);
--     await supabase.from("user_profiles")
--       .update({ avatar_url: data.publicUrl })
--       .eq("auth_user_id", user.id);
--   }
--
--   // Remove
--   await supabase.storage.from("avatars").remove([path]);
--   await supabase.from("user_profiles")
--     .update({ avatar_url: null })
--     .eq("auth_user_id", user.id);
-- ============================================================================= 
