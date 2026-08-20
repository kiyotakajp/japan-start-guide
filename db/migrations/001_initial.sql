CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email citext NOT NULL UNIQUE,
    password_hash text NOT NULL,
    display_name varchar(80) NOT NULL,
    language varchar(2) NOT NULL DEFAULT 'ru' CHECK (language IN ('ru', 'en', 'jp')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash char(64) NOT NULL UNIQUE,
    csrf_token_hash char(64) NOT NULL,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS budget_plans (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name varchar(100) NOT NULL,
    plan_type varchar(16) NOT NULL DEFAULT 'move' CHECK (plan_type IN ('move', 'study', 'travel', 'custom')),
    currency char(3) NOT NULL DEFAULT 'JPY' CHECK (currency IN ('JPY', 'RUB', 'USD', 'EUR')),
    target_amount numeric(14,2) NOT NULL DEFAULT 0 CHECK (target_amount >= 0),
    start_date date,
    target_date date,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id, user_id),
    CHECK (target_date IS NULL OR start_date IS NULL OR target_date >= start_date)
);
CREATE INDEX IF NOT EXISTS budget_plans_user_id_idx ON budget_plans(user_id);

CREATE TABLE IF NOT EXISTS budget_entries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id uuid NOT NULL,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entry_type varchar(12) NOT NULL CHECK (entry_type IN ('income', 'expense', 'saving')),
    category varchar(60) NOT NULL,
    amount numeric(14,2) NOT NULL CHECK (amount > 0),
    occurred_on date NOT NULL DEFAULT current_date,
    note varchar(300) NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (plan_id, user_id) REFERENCES budget_plans(id, user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS budget_entries_plan_date_idx ON budget_entries(plan_id, occurred_on DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS budget_entries_user_id_idx ON budget_entries(user_id);

CREATE TABLE IF NOT EXISTS saved_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_type varchar(20) NOT NULL CHECK (item_type IN ('school', 'city', 'place', 'route', 'service', 'study')),
    item_key varchar(160) NOT NULL,
    title varchar(180) NOT NULL,
    metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, item_type, item_key),
    CHECK (jsonb_typeof(metadata) = 'object')
);
CREATE INDEX IF NOT EXISTS saved_items_user_id_idx ON saved_items(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS checklist_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category varchar(40) NOT NULL DEFAULT 'personal',
    item_key varchar(160),
    title varchar(200) NOT NULL,
    completed boolean NOT NULL DEFAULT false,
    due_date date,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS checklist_items_import_key_idx
    ON checklist_items(user_id, category, item_key)
    WHERE item_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS checklist_items_user_id_idx ON checklist_items(user_id, completed, created_at DESC);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS budget_plans_set_updated_at ON budget_plans;
CREATE TRIGGER budget_plans_set_updated_at BEFORE UPDATE ON budget_plans
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS checklist_items_set_updated_at ON checklist_items;
CREATE TRIGGER checklist_items_set_updated_at BEFORE UPDATE ON checklist_items
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
