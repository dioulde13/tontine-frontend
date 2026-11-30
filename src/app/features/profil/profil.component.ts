import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '../../core/auth/auth';
import { UtilisateurService } from '../../core/services/utilisateur';
import { NotificationService } from '../../core/services/notification';
import { TELEPHONE_PATTERN } from '../../shared/utils/validators';

@Component({
  selector: 'app-profil',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profil.component.html',
  styleUrl: './profil.component.css',
})
export class Profil {
  private readonly auth = inject(AuthService);
  private readonly utilisateurService = inject(UtilisateurService);
  private readonly notifications = inject(NotificationService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly user = this.auth.currentUser;
  readonly saving = signal(false);

  readonly villagesGeresLabel = computed(
    () => this.user()?.villagesGeres.map((v) => v.nom).join(', ') ?? '',
  );

  readonly form = this.fb.group({
    nom: this.fb.control('', [Validators.required]),
    prenom: this.fb.control('', [Validators.required]),
    telephone: this.fb.control('', [Validators.required, Validators.pattern(TELEPHONE_PATTERN)]),
    // motDePasseActuel : requis seulement si nouveauMotDePasse est rempli, ou si le téléphone change
    // (il sert aussi de mot de passe de secours) — vérifié manuellement dans onSubmit, pas par un
    // Validator, car la règle dépend d'un autre champ.
    motDePasseActuel: this.fb.control(''),
    nouveauMotDePasse: this.fb.control('', [Validators.minLength(6)]),
  });

  /** Téléphone au chargement de la page, pour détecter un changement dans onSubmit (voir ci-dessus). */
  private telephoneInitial = '';

  constructor() {
    const u = this.user();
    if (u) {
      this.telephoneInitial = u.telephone;
      this.form.patchValue({ nom: u.nom, prenom: u.prenom, telephone: u.telephone });
    }
  }

  async onSubmit(): Promise<void> {
    const u = this.user();
    if (!u || this.form.invalid) {
      return;
    }
    const values = this.form.getRawValue();
    const nouveauMotDePasse = values.nouveauMotDePasse.trim();
    const telephoneChange = values.telephone !== this.telephoneInitial;

    if ((nouveauMotDePasse !== '' || telephoneChange) && values.motDePasseActuel.trim() === '') {
      this.notifications.error('Veuillez saisir votre mot de passe actuel pour confirmer ce changement.');
      return;
    }

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.utilisateurService.updateMonProfil({
          nom: values.nom,
          prenom: values.prenom,
          telephone: values.telephone,
          motDePasseActuel: values.motDePasseActuel.trim() === '' ? null : values.motDePasseActuel,
          nouveauMotDePasse: nouveauMotDePasse === '' ? null : nouveauMotDePasse,
        }),
      );
      this.notifications.success('Profil mis à jour avec succès.');
      this.telephoneInitial = values.telephone;
      this.form.patchValue({ motDePasseActuel: '', nouveauMotDePasse: '' });
      await this.auth.restoreSession();
    } finally {
      this.saving.set(false);
    }
  }
}
