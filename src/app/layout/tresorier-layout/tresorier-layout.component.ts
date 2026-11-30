import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ToastContainer } from '../../shared/components/toast-container/toast-container.component';
import { Footer } from '../footer/footer.component';
import { Navbar } from '../navbar/navbar.component';

/**
 * Même choix que PresidentLayout : pas de sidebar globale, une seule destination de haut niveau
 * (Villages), "Mon profil" accessible via le menu utilisateur de la navbar. Une fois dans un
 * village, VillageWorkspace fournit sa propre sidebar (les onglets).
 */
@Component({
  selector: 'app-tresorier-layout',
  imports: [RouterOutlet, Navbar, Footer, ToastContainer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tresorier-layout.component.html',
  styleUrl: './tresorier-layout.component.css',
})
export class TresorierLayout {}
