import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal
} from '@angular/core';

import {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { Router, RouterLink } from '@angular/router';

import {
  RiskLevel,
  ImpactLevel
} from '../../models/change-request.model';

import { ChangeManagementService } from '../../services/change-management.service';

const dateOrderValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const start = control.get('plannedStartAt')?.value;
  const end = control.get('plannedEndAt')?.value;

  if (!start || !end) {
    return null;
  }

  const startTime = Date.parse(start);
  const endTime = Date.parse(end);

  if (Number.isNaN(startTime) || Number.isNaN(endTime)) {
    return { invalidDate: true };
  }

  return endTime <= startTime ? { dateOrder: true } : null;
};

@Component({
  selector: 'app-change-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './change-form.html',
  styleUrl: './change-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChangeForm {

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly management = inject(ChangeManagementService);
  private readonly router = inject(Router);

  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);

  readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
    description: ['', [Validators.required, Validators.pattern(/\S/)]],
    affectedSystem: ['', [Validators.required, Validators.pattern(/\S/)]],
    reason: ['', [Validators.required, Validators.pattern(/\S/)]],
    requestedBy: ['', [Validators.required, Validators.pattern(/\S/)]],
    assignedTo: [''],
    risk: this.fb.control<RiskLevel>('low'),
    impact: this.fb.control<ImpactLevel>('low'),
    plannedStartAt: ['', Validators.required],
    plannedEndAt: ['', Validators.required],
    implementationPlan: ['', [Validators.required, Validators.pattern(/\S/)]],
    rollbackPlan: ['', [Validators.required, Validators.pattern(/\S/)]]
  }, { validators: dateOrderValidator });

  async submit(): Promise<void> {
    if (this.saving()) {
      return;
    }

    this.saveError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);

    try {
      const values = this.form.getRawValue();

      await this.management.create({
        ...values,
        title: values.title.trim(),
        description: values.description.trim(),
        affectedSystem: values.affectedSystem.trim(),
        reason: values.reason.trim(),
        requestedBy: values.requestedBy.trim(),
        assignedTo: values.assignedTo.trim() || undefined,
        implementationPlan: values.implementationPlan.trim(),
        rollbackPlan: values.rollbackPlan.trim()
      });

      await this.router.navigate(['/changes']);

    } catch (error) {
      this.saveError.set(
        error instanceof Error
          ? error.message
          : 'Unable to save the change request.'
      );
    } finally {
      this.saving.set(false);
    }
  }
}
