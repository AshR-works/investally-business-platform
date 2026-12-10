import { Clock } from '@investally/noyau';

/** Horloge réelle (remplacée par une horloge contrôlée dans les tests). */
export class SystemClock implements Clock {
  /** Heure courante. */
  now(): Date {
    return new Date();
  }
}
