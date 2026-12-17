CREATE TABLE future_letters(id SERIAL PRIMARY KEY, title TEXT NOT NULL, content TEXT NOT NULL DEFAULT '', category TEXT,
 created_at TIMESTAMPTZ DEFAULT now(), unlock_date DATE NOT NULL, opened_at TIMESTAMPTZ,
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN('draft','sealed')), updated_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE future_letter_attachments(id SERIAL PRIMARY KEY, letter_id INT NOT NULL REFERENCES future_letters ON DELETE CASCADE, file_name TEXT, stored_name TEXT);
CREATE TABLE daily_checkins(id SERIAL PRIMARY KEY, checkin_date DATE NOT NULL UNIQUE, mood TEXT NOT NULL, highlights TEXT, learning TEXT, gratitude TEXT,
 improvement TEXT, tomorrow_priority TEXT, photo_path TEXT, created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE important_people(id SERIAL PRIMARY KEY, name TEXT NOT NULL, photo_path TEXT, relationship TEXT, birthday DATE, description TEXT,
 personal_notes TEXT, created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE people_special_dates(id SERIAL PRIMARY KEY, person_id INT NOT NULL REFERENCES important_people ON DELETE CASCADE, title TEXT NOT NULL, event_date DATE NOT NULL, notes TEXT);
CREATE TABLE people_memories(id SERIAL PRIMARY KEY, person_id INT NOT NULL REFERENCES important_people ON DELETE CASCADE, memory_id INT NOT NULL REFERENCES entries ON DELETE CASCADE, notes TEXT);
CREATE TABLE vision_cards(id SERIAL PRIMARY KEY, title TEXT NOT NULL, description TEXT, motivation TEXT, category TEXT, status TEXT DEFAULT 'Active',
 pinned BOOLEAN DEFAULT FALSE, position INT DEFAULT 0, photo_path TEXT, entry_id INT REFERENCES entries ON DELETE SET NULL);
