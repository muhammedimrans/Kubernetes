import type { CourseModule } from '../../types/k8s';
import { part1Modules } from './part1Foundations';
import { part2Modules } from './part2NetworkingMesh';
import { part3Modules } from './part3SecurityOps';

export const COURSE_MODULES: CourseModule[] = [
  ...part1Modules,
  ...part2Modules,
  ...part3Modules,
];

export const TOTAL_LESSONS = COURSE_MODULES.reduce((acc, m) => acc + m.lessons.length, 0);
