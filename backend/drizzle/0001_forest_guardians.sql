-- The first course became the "Guardiões da Floresta" mission: same five lessons, new ids.
-- Moves classrooms and student progress from teach-the-robot to forest-guardians, lesson by lesson.
-- Discovery ids are kept; "people-and-ai" is new and nobody has it yet.
UPDATE "classrooms" SET "course_id" = 'forest-guardians' WHERE "course_id" = 'teach-the-robot';
--> statement-breakpoint
UPDATE "lesson_progress" SET
  "course_id" = 'forest-guardians',
  "lesson_id" = CASE "lesson_id"
    WHEN 'bipo-knows-nothing' THEN 'find-the-jaguar'
    WHEN 'bad-examples' THEN 'messy-photos'
    WHEN 'unfair-bipo' THEN 'black-jaguar'
    WHEN 'does-it-understand' THEN 'cushion-jaguar'
    WHEN 'my-classifier' THEN 'your-detector'
    ELSE "lesson_id" END,
  -- saved lesson state belongs to the old package and means nothing to the new one
  "state" = NULL
WHERE "course_id" = 'teach-the-robot';
--> statement-breakpoint
UPDATE "discoveries" SET
  "course_id" = 'forest-guardians',
  "lesson_id" = CASE "lesson_id"
    WHEN 'bipo-knows-nothing' THEN 'find-the-jaguar'
    WHEN 'bad-examples' THEN 'messy-photos'
    WHEN 'unfair-bipo' THEN 'black-jaguar'
    WHEN 'does-it-understand' THEN 'cushion-jaguar'
    WHEN 'my-classifier' THEN 'your-detector'
    ELSE "lesson_id" END
WHERE "course_id" = 'teach-the-robot';
