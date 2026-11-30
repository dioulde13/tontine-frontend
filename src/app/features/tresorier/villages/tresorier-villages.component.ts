import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { Village } from '../../../core/models';
import { VillageService } from '../../../core/services/village';
import { EmptyState } from '../../../shared/components/empty-state/empty-state.component';
import { ErrorState } from '../../../shared/components/error-state/error-state.component';
import { Icon } from '../../../shared/components/icon/icon.component';
import { Skeleton } from '../../../shared/components/skeleton/skeleton.component';

/** Équivalent de MesVillages (président), mais pour TOUS les villages : le trésorier a une
 *  vision/des droits globaux, il n'est assigné à aucun village en particulier (voir SecurityConfig
 *  et VillageAccessServiceImpl côté backend). */
@Component({
  selector: 'app-tresorier-villages',
  imports: [RouterLink, Icon, EmptyState, ErrorState, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tresorier-villages.component.html',
  styleUrl: './tresorier-villages.component.css',
})
export class TresorierVillages implements OnInit {
  private readonly villageService = inject(VillageService);

  readonly villages = signal<Village[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);

  ngOnInit(): void {
    this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try {
      const villages = await firstValueFrom(this.villageService.findAll());
      this.villages.set(villages);
    } catch {
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
