-- Private arrival details are independent of catalogue snapshots and annotations.
-- The migration runner applies this additive change once, inside a transaction.
ALTER TABLE saved_items
    ADD COLUMN arrival_state jsonb NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(arrival_state) = 'object' AND octet_length(arrival_state::text) <= 12000),
    ADD COLUMN arrival_version integer NOT NULL DEFAULT 0 CHECK (arrival_version >= 0);
