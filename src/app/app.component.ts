import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { InactivityService } from './core/auth/inactivity.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.component.html',
})
export class App {
  /** Injecté pour démarrer la surveillance d'inactivité (déconnexion auto après 15 min) dès le lancement. */
  private readonly inactivity = inject(InactivityService);
}
