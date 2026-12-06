-- =============================================================================
-- SMARTFACILITY: SUPABASE ISSUE CATEGORIES & SETTINGS UPDATE SCRIPT
-- Run this in your existing Supabase SQL Editor to:
--   1. Remove the unused email_notifications column from system_settings
--   2. Add custom_categories TEXT[] support to system_settings
--   3. Create & seed the issue_categories table (built-in + custom categories)
--   4. Add RLS policies allowing sys_admin to create/update/delete categories
-- =============================================================================

-- 1. Update system_settings columns
ALTER TABLE system_settings
    DROP COLUMN IF EXISTS email_notifications;

ALTER TABLE system_settings
    ADD COLUMN IF NOT EXISTS custom_categories TEXT[] NOT NULL DEFAULT '{}';

-- 2. Create issue_categories table (supports built-in + sysadmin-created categories)
CREATE TABLE IF NOT EXISTS issue_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    is_custom BOOLEAN NOT NULL DEFAULT FALSE,
    created_by TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Seed the 10 default built-in categories (safe to re-run)
INSERT INTO issue_categories (name, enabled, is_custom) VALUES
    ('Electrical', TRUE, FALSE),
    ('Plumbing', TRUE, FALSE),
    ('Carpentry', TRUE, FALSE),
    ('HVAC / Ventilation', TRUE, FALSE),
    ('Furniture', TRUE, FALSE),
    ('Cleaning and Sanitation', TRUE, FALSE),
    ('Structural Damage', TRUE, FALSE),
    ('Internet / Network', TRUE, FALSE),
    ('Safety and Security', TRUE, FALSE),
    ('Other', TRUE, FALSE)
ON CONFLICT (name) DO NOTHING;

-- 4. Enable RLS on issue_categories & add policies
ALTER TABLE issue_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read issue_categories" ON issue_categories;
CREATE POLICY "Public read issue_categories"
    ON issue_categories FOR SELECT
    TO authenticated, anon
    USING (TRUE);

DROP POLICY IF EXISTS "SysAdmin manage issue_categories" ON issue_categories;
CREATE POLICY "SysAdmin manage issue_categories"
    ON issue_categories FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE auth_user_id = auth.uid()
              AND role = 'sys_admin'
              AND active = TRUE
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE auth_user_id = auth.uid()
              AND role = 'sys_admin'
              AND active = TRUE
        )
    );

-- 5. Allow sys_admin to update system_settings (school info, alerts, categories, weights)
DROP POLICY IF EXISTS "SysAdmin update settings" ON system_settings;
CREATE POLICY "SysAdmin update settings"
    ON system_settings FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE auth_user_id = auth.uid()
              AND role = 'sys_admin'
              AND active = TRUE
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_profiles
            WHERE auth_user_id = auth.uid()
              AND role = 'sys_admin'
              AND active = TRUE
        )
    );

-- =============================================================================
-- EXAMPLE: Add a custom issue category manually in SQL (if needed)
-- =============================================================================
-- INSERT INTO issue_categories (name, enabled, is_custom, created_by)
-- VALUES ('Audio / Visual Equipment', TRUE, TRUE, 'USR-000')
-- ON CONFLICT (name) DO NOTHING;
-- =============================================================================
