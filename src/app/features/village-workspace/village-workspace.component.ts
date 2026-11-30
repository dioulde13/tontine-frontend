import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '../../core/auth/auth';
import { ROLE_TRESORIER, Village } from '../../core/models';
import { VillageService } from '../../core/services/village';
import { LayoutShellBase } from '../../layout/layout-shell-base';
import { Footer } from '../../layout/footer/footer.component';
import { Navbar } from '../../layout/navbar/navbar.component';
import { NavSection, Sidebar } from '../../layout/sidebar/sidebar.component';
import { EmptyState } from '../../shared/components/empty-state/empty-state.component';
import { IconName } from '../../shared/components/icon/icon.component';
import { ToastContainer } from '../../shared/components/toast-container/toast-container.component';

interface Tab {
  label: string;
  icon: IconName;
  route: string;
}

const TABS: Tab[] = [
  { label: 'Dashboard', icon: 'dashboard', route: 'dashboard' },
  { label: 'Membres', icon: 'users', route: 'membres' },
  { label: 'Configuration', icon: 'sliders', route: 'configuration' },
  { label: 'Réunions', icon: 'calendar', route: 'reunions' },
  { label: 'Paiements', icon: 'wallet', route: 'paiements' },
  { label: 'Pénalités', icon: 'alert-triangle', route: 'penalites' },
  { label: 'Reçus', icon: 'receipt', route: 'recus' },
  { label: 'Dépenses', icon: 'trending-down', route: 'depenses' },
];

/**
 * Layout autonome (au même titre qu'AdminLayout/PresidentLayout) : monté directement à la racine
 * des routes /admin/villages/:id et /president/villages/:id (voir app.routes.ts), jamais imbriqué
 * dans un autre layout — garantit la même sidebar sombre + le même tiroir mobile partout, sans
 * jamais superposer deux barres de navigation.
 */
@Component({
  selector: 'app-village-workspace',
  imports: [RouterOutlet, Sidebar, Navbar, Footer, ToastContainer, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './village-workspace.component.html',
  styleUrl: './village-workspace.component.css',
})
export class VillageWorkspace extends LayoutShellBase {
  private readonly auth = inject(AuthService);
  private readonly villageService = inject(VillageService);

  readonly villageId = input<string>('');
  /** Fournis par les données de route (admin vs président vs trésorier) : voir app.routes.ts. */
  readonly backLink = input<string>('/president/villages');
  readonly backLabel = input<string>('Mes villages');
  readonly profilLink = input<string>('/president/profil');

  readonly villageIdNumber = computed(() => Number(this.villageId()));
  /** Le trésorier a une vision/des droits globaux : il n'a pas de "villagesGeres" à vérifier. */
  readonly estAutorise = computed(
    () => this.auth.hasRole(ROLE_TRESORIER) || this.auth.estPresidentDuVillage(this.villageIdNumber()),
  );

  private readonly villageDepuisProfil = computed(() =>
    this.auth.currentUser()?.villagesGeres.find((v) => v.id === this.villageIdNumber()),
  );
  /** Repli quand le village ne vient pas de villagesGeres (cas du trésorier) : chargé à la demande. */
  private readonly villageCharge = signal<Village | null>(null);
  readonly village = computed(() => this.villageDepuisProfil() ?? this.villageCharge() ?? undefined);

  private readonly chargerVillageSiBesoin = effect(() => {
    const id = this.villageIdNumber();
    if (!id || this.villageDepuisProfil()) {
      return;
    }
    firstValueFrom(this.villageService.findById(id))
      .then((v) => this.villageCharge.set(v))
      .catch(() => this.villageCharge.set(null));
  });

  readonly sections = computed<NavSection[]>(() => [{ items: TABS }]);
}
