-- What a book's or game's progress counts. Existing numbers stay NULL because their unit is unknown.
ALTER TABLE library_entries
  ADD COLUMN progress_unit TEXT,
  ADD CONSTRAINT ck_library_entry_progress_unit CHECK (progress_unit IN ('PAGES', 'HOURS'));

-- Two sample books were saved with the ids of unrelated works, which would suggest the wrong page count.
UPDATE media_items SET external_id = 'OL893414W'
WHERE kind = 'BOOK' AND external_id = 'OL1028723W' AND title = 'Dune'
  AND NOT EXISTS (SELECT 1 FROM media_items WHERE kind = 'BOOK' AND external_id = 'OL893414W');
UPDATE media_items SET external_id = 'OL21745884W'
WHERE kind = 'BOOK' AND external_id = 'OL21637762W' AND title = 'Project Hail Mary'
  AND NOT EXISTS (SELECT 1 FROM media_items WHERE kind = 'BOOK' AND external_id = 'OL21745884W');
