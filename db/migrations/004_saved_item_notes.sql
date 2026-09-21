-- Private annotations are separate from catalogue metadata and survive re-saving.
ALTER TABLE saved_items
    ADD COLUMN personal_note text NOT NULL DEFAULT '' CHECK (char_length(personal_note) <= 2000),
    ADD COLUMN progress_status varchar(20) NOT NULL DEFAULT 'saved'
        CHECK (progress_status IN ('saved', 'exploring', 'contacted', 'replied', 'chosen')),
    ADD COLUMN note_version integer NOT NULL DEFAULT 0 CHECK (note_version >= 0);
