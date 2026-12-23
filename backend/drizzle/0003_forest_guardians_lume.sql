-- Guardiões da Floresta got a new course (package 3.0.0): six phases instead of five, one discovery each.
-- Lessons are moved by position, with the discovery of each one, so nobody loses progress; the sixth
-- phase is new and stays open. The saved state belonged to the old phases and is dropped.
UPDATE "lesson_progress" SET
  "lesson_id" = CASE "lesson_id"
    WHEN 'the-call' THEN 'confused-armadillo'
    WHEN 'first-search' THEN 'misty-mystery'
    WHEN 'black-jaguar' THEN 'shadow-riddle'
    WHEN 'teach-again' THEN 'ghost-log'
    WHEN 'the-decision' THEN 'courage-button'
    ELSE "lesson_id" END,
  "state" = NULL
WHERE "course_id" = 'forest-guardians';
--> statement-breakpoint
UPDATE "discoveries" SET
  "discovery_id" = CASE "discovery_id"
    WHEN 'learns-from-examples' THEN 'labels-teach'
    WHEN 'ai-makes-mistakes' THEN 'mix-the-weather'
    WHEN 'missing-examples' THEN 'shape-beats-color'
    WHEN 'varied-examples' THEN 'watch-the-background'
    WHEN 'people-decide' THEN 'saying-i-dont-know'
    ELSE "discovery_id" END,
  "lesson_id" = CASE "discovery_id"
    WHEN 'learns-from-examples' THEN 'confused-armadillo'
    WHEN 'ai-makes-mistakes' THEN 'misty-mystery'
    WHEN 'missing-examples' THEN 'shadow-riddle'
    WHEN 'varied-examples' THEN 'ghost-log'
    WHEN 'people-decide' THEN 'courage-button'
    ELSE "lesson_id" END
WHERE "course_id" = 'forest-guardians';
