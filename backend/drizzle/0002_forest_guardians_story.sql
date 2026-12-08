-- Guardiões da Floresta got a new story (package 2.0.0): five new phases, one discovery each.
-- Lessons are moved by position; their saved state belonged to the old phases and is dropped.
UPDATE "lesson_progress" SET
  "lesson_id" = CASE "lesson_id"
    WHEN 'find-the-jaguar' THEN 'the-call'
    WHEN 'messy-photos' THEN 'first-search'
    WHEN 'cushion-jaguar' THEN 'teach-again'
    WHEN 'your-detector' THEN 'the-decision'
    ELSE "lesson_id" END,
  "state" = NULL
WHERE "course_id" = 'forest-guardians';
--> statement-breakpoint
-- Discoveries that the new story no longer has.
DELETE FROM "discoveries"
WHERE "course_id" = 'forest-guardians'
  AND "discovery_id" IN ('more-examples', 'garbage-in-garbage-out', 'similar-not-understanding', 'train-test-improve');
--> statement-breakpoint
-- Discoveries that carry over with a new id and the phase where they are found now.
UPDATE "discoveries" SET
  "discovery_id" = CASE "discovery_id"
    WHEN 'bias' THEN 'missing-examples'
    WHEN 'diversity' THEN 'varied-examples'
    WHEN 'people-and-ai' THEN 'people-decide'
    ELSE "discovery_id" END,
  "lesson_id" = CASE "discovery_id"
    WHEN 'learns-from-examples' THEN 'the-call'
    WHEN 'bias' THEN 'black-jaguar'
    WHEN 'diversity' THEN 'teach-again'
    WHEN 'people-and-ai' THEN 'the-decision'
    ELSE "lesson_id" END
WHERE "course_id" = 'forest-guardians';
--> statement-breakpoint
-- A completed phase always has its discovery in the notebook.
INSERT INTO "discoveries" ("student_id", "course_id", "discovery_id", "lesson_id", "found_at")
SELECT lp."student_id", lp."course_id", m."discovery_id", lp."lesson_id", lp."completed_at"
FROM "lesson_progress" lp
JOIN (VALUES
  ('the-call', 'learns-from-examples'),
  ('first-search', 'ai-makes-mistakes'),
  ('black-jaguar', 'missing-examples'),
  ('teach-again', 'varied-examples'),
  ('the-decision', 'people-decide')
) AS m ("lesson_id", "discovery_id") ON m."lesson_id" = lp."lesson_id"
WHERE lp."course_id" = 'forest-guardians' AND lp."completed_at" IS NOT NULL
ON CONFLICT DO NOTHING;
