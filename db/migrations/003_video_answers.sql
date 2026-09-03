-- Additive: preserve all existing saved items and account data.
ALTER TABLE saved_items DROP CONSTRAINT saved_items_item_type_check;
ALTER TABLE saved_items ADD CONSTRAINT saved_items_item_type_check
    CHECK (item_type IN ('school', 'city', 'place', 'route', 'service', 'study', 'video'));

-- Only editorial overrides are stored here; the initial curated catalogue ships with the app.
CREATE TABLE video_answers (
    id varchar(80) PRIMARY KEY,
    content jsonb NOT NULL CHECK (jsonb_typeof(content) = 'object'),
    published boolean NOT NULL DEFAULT false,
    updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);
