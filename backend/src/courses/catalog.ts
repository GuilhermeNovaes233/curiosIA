import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import type { CourseManifest, LessonManifest } from '@curiosia/contracts';

const manifestSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  version: z.string(),
  title: z.string(),
  ageRange: z.tuple([z.number().int(), z.number().int()]),
  bncc: z.array(z.string()),
  lessons: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]+$/),
        title: z.string(),
        minutes: z.number().int().positive(),
        discoveries: z.array(z.string().regex(/^[a-z0-9-]+$/)),
      }),
    )
    .min(1),
});

/**
 * Published courses, read from courses/<id>/course.json (the same manifests the
 * frontend and the lesson packages use). The API checks every course, lesson and
 * discovery id against them, because progress events come from an iframe.
 */
@Injectable()
export class CourseCatalog {
  private readonly logger = new Logger(CourseCatalog.name);
  private readonly courses = new Map<string, CourseManifest>();

  constructor() {
    const dir = process.env.COURSES_DIR ?? path.join(__dirname, '..', '..', '..', 'courses');
    if (!existsSync(dir)) {
      this.logger.warn(`Courses folder not found: ${dir}`);
      return;
    }
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name, 'course.json');
      if (!entry.isDirectory() || !existsSync(file)) continue;
      const manifest = manifestSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
      if (manifest.id !== entry.name) throw new Error(`${file}: id "${manifest.id}" must match its folder`);
      this.courses.set(manifest.id, manifest);
    }
    this.logger.log(`Courses loaded: ${[...this.courses.keys()].join(', ') || 'none'}`);
  }

  get(courseId: string): CourseManifest | undefined {
    return this.courses.get(courseId);
  }

  lesson(courseId: string, lessonId: string): LessonManifest | undefined {
    return this.courses.get(courseId)?.lessons.find((l) => l.id === lessonId);
  }

  /** Lesson order inside its course, to sort progress. */
  lessonIndex(courseId: string, lessonId: string): number {
    return this.courses.get(courseId)?.lessons.findIndex((l) => l.id === lessonId) ?? -1;
  }
}
