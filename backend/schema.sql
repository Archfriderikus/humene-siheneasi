CREATE TABLE visits (
  session_id TEXT PRIMARY KEY,
  day TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX visits_day ON visits(day);
