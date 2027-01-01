-- For shows, progress_current and progress_total count episodes within this season.
-- Existing entries stay NULL because we cannot tell which season their numbers meant.
ALTER TABLE library_entries
  ADD COLUMN season_number INTEGER,
  ADD CONSTRAINT ck_library_entry_season_number CHECK (season_number IS NULL OR season_number > 0);
