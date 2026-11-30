import { ChangeDetectionStrategy, Component, ElementRef, OnInit, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { ROLE_TRESORIER, Utilisateur, Village } from '../../../core/models';
import { NotificationService } from '../../../core/services/notification';
import { RoleService } from '../../../core/services/role';
import { UtilisateurService } from '../../../core/services/utilisateur';
import { VillageService } from '../../../core/services/village';
import { Modal } from '../../../shared/components/modal/modal.component';
import { TELEPHONE_PATTERN } from '../../../shared/utils/validators';

/**
 * Comme PresidentFormDialog (même structure, y compris le choix des villages gérés) : le rôle
 * TRESORIER n'est jamais choisi par l'utilisateur du formulaire, son id est résolu automatiquement
 * depuis les rôles réellement présents en base (GET /api/roles) — créé à la volée au besoin, voir
 * ngOnInit(), puisque contrairement à ADMIN/PRESIDENT/MEMBRE il n'existe pas déjà en base au départ.
 */
@Component({
  selector: 'app-tresorier-form-dialog',
  imports: [ReactiveFormsModule, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tresorier-form-dialog.component.html',
  styleUrl: './tresorier-form-dialog.component.css',
})
export class TresorierFormDialog implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly utilisateurService = inject(UtilisateurService);
  private readonly roleService = inject(RoleService);
  private readonly villageService = inject(VillageService);
  private readonly notifications = inject(NotificationService);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly tresorier = input<Utilisateur | null>(null);
  readonly saved = output<Utilisateur>();
  readonly closed = output<void>();

  readonly saving = signal(false);
  readonly villages = signal<Village[]>([]);
  readonly selectedVillagesIds = signal<Set<number>>(new Set());
  readonly roleResolu = signal(false);
  private tresorierRoleId: number | null = null;

  readonly form = this.fb.group({
    nom: this.fb.control('', [Validators.required]),
    prenom: this.fb.control('', [Validators.required]),
    telephone: this.fb.control('', [Validators.required, Validators.pattern(TELEPHONE_PATTERN)]),
    motDePasse: this.fb.control('', [Validators.minLength(6)]),
  });

  async ngOnInit(): Promise<void> {
    const [roles, villages] = await Promise.all([
      firstValueFrom(this.roleService.findAll()),
      firstValueFrom(this.villageService.findAll()),
    ]);
    let tresorierRoleId = roles.find((r) => r.nom === ROLE_TRESORIER)?.id ?? null;
    if (tresorierRoleId === null) {
      // Premier trésorier créé sur cette instance : le rôle n'existe pas encore en base (contrairement
      // à ADMIN/PRESIDENT/MEMBRE, pré-existants), on le crée nous-même plutôt que de bloquer l'admin
      // avec un message l'invitant à aller le créer ailleurs (il n'y a pas de page "Rôles" dédiée).
      try {
        const role = await firstValueFrom(this.roleService.create({ nom: ROLE_TRESORIER }));
        tresorierRoleId = role.id;
      } catch {
        this.notifications.error(`Impossible de créer le rôle "${ROLE_TRESORIER}".`);
      }
    }
    this.tresorierRoleId = tresorierRoleId;
    this.roleResolu.set(this.tresorierRoleId !== null);
    this.villages.set(villages);

    const current = this.tresorier();
    if (current) {
      this.form.patchValue({ nom: current.nom, prenom: current.prenom, telephone: current.telephone });
      this.selectedVillagesIds.set(new Set(current.villagesGeres.map((v) => v.id)));
    }
  }

  isSelected(id: number): boolean {
    return this.selectedVillagesIds().has(id);
  }

  toggle(id: number): void {
    const next = new Set(this.selectedVillagesIds());
    next.has(id) ? next.delete(id) : next.add(id);
    this.selectedVillagesIds.set(next);
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid || this.tresorierRoleId === null) {
      this.form.markAllAsTouched();
      this.elementRef.nativeElement.querySelector('.ng-invalid')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    this.saving.set(true);
    try {
      const values = this.form.getRawValue();
      const dto = {
        nom: values.nom,
        prenom: values.prenom,
        telephone: values.telephone,
        motDePasse: values.motDePasse.trim() === '' ? null : values.motDePasse,
        roleIds: [this.tresorierRoleId],
        villageId: null,
        villagesGeresIds: Array.from(this.selectedVillagesIds()),
      };
      const current = this.tresorier();
      const result = current
        ? await firstValueFrom(this.utilisateurService.update(current.id, dto))
        : await firstValueFrom(this.utilisateurService.create(dto));
      this.notifications.success(current ? 'Trésorier modifié avec succès.' : 'Trésorier créé avec succès.');
      this.saved.emit(result);
    } finally {
      this.saving.set(false);
    }
  }
}
