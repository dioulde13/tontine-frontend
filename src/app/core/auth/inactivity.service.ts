import { Service, effect, inject } from '@angular/core';

import { NotificationService } from '../services/notification';
import { AuthService } from './auth';

const INACTIVITY_LIMIT_MS = 15 * 60 * 1000;
const ACTIVITY_EVENTS = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'wheel'] as const;

/** Déconnecte automatiquement l'utilisateur après 15 min sans activité (souris, clavier, scroll, tactile). */
@Service()
export class InactivityService {
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private listening = false;
  private readonly onActivity = (): void => this.resetTimer();

  constructor() {
    effect(() => {
      if (this.auth.isAuthenticated()) {
        this.startWatching();
      } else {
        this.stopWatching();
      }
    });
  }

  private startWatching(): void {
    if (this.listening) {
      return;
    }
    this.listening = true;
    ACTIVITY_EVENTS.forEach((event) => document.addEventListener(event, this.onActivity, { passive: true }));
    this.resetTimer();
  }

  private stopWatching(): void {
    if (!this.listening) {
      return;
    }
    this.listening = false;
    ACTIVITY_EVENTS.forEach((event) => document.removeEventListener(event, this.onActivity));
    this.clearTimer();
  }

  private resetTimer(): void {
    this.clearTimer();
    this.timeoutId = setTimeout(() => {
      this.stopWatching();
      this.notifications.warning('Vous avez été déconnecté après 15 minutes d\'inactivité.');
      this.auth.logout();
    }, INACTIVITY_LIMIT_MS);
  }

  private clearTimer(): void {
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }
}
