import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ChangeForm } from './change-form';
import { ChangeManagementService } from '../../services/change-management.service';

describe('ChangeForm', () => {
  const create = vi.fn();

  beforeEach(() => {
    create.mockReset();

    TestBed.configureTestingModule({
      imports: [ChangeForm],
      providers: [
        provideRouter([]),
        {
          provide: ChangeManagementService,
          useValue: { create }
        }
      ]
    });
  });

  it('does not save an incomplete form', async () => {
    const fixture = TestBed.createComponent(ChangeForm);
    const component = fixture.componentInstance;

    await component.submit();

    expect(component.form.invalid).toBe(true);
    expect(create).not.toHaveBeenCalled();
    expect(component.form.controls.title.touched).toBe(true);
  });

  it('rejects whitespace-only required fields', async () => {
    const fixture = TestBed.createComponent(ChangeForm);
    const component = fixture.componentInstance;

    component.form.patchValue({
      title: 'Linux update',
      description: 'Security updates',
      affectedSystem: 'Server 01',
      reason: 'Maintenance',
      requestedBy: 'Test User',
      plannedStartAt: '2026-12-01T10:00',
      plannedEndAt: '2026-12-01T11:00',
      implementationPlan: 'Install updates',
      rollbackPlan: 'Restore backup'
    });

    const fields = [
      'title',
      'description',
      'affectedSystem',
      'reason',
      'requestedBy',
      'implementationPlan',
      'rollbackPlan'
    ] as const;

    for (const field of fields) {
      const control = component.form.controls[field];
      const original = control.value;

      control.setValue('   ');

      expect(control.hasError('pattern')).toBe(true);
      expect(component.form.invalid).toBe(true);

      await component.submit();

      expect(create).not.toHaveBeenCalled();

      control.setValue(original);
    }
  });

  it('rejects invalid maintenance date ranges', async () => {
    const fixture = TestBed.createComponent(ChangeForm);
    const component = fixture.componentInstance;

    component.form.patchValue({
      title: 'Linux security update',
      description: 'Install security patches',
      affectedSystem: 'Debian Server 01',
      reason: 'Security maintenance',
      requestedBy: 'Test User',
      plannedStartAt: '2026-12-01T10:00',
      plannedEndAt: '2026-12-01T09:00',
      implementationPlan: 'Install patches',
      rollbackPlan: 'Restore backup'
    });

    // End date earlier than start.
    expect(component.form.hasError('dateOrder')).toBe(true);

    await component.submit();

    expect(create).not.toHaveBeenCalled();
    expect(component.form.controls.plannedEndAt.touched).toBe(true);

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('End must be later than start.');

    // Identical start and end dates.
    component.form.controls.plannedEndAt.setValue(
      '2026-12-01T10:00'
    );

    expect(component.form.hasError('dateOrder')).toBe(true);

    await component.submit();

    expect(create).not.toHaveBeenCalled();

    // Valid maintenance window.
    component.form.controls.plannedEndAt.setValue(
      '2026-12-01T11:00'
    );

    expect(component.form.hasError('dateOrder')).toBe(false);
    expect(component.form.valid).toBe(true);
  });

  it('saves a valid request and returns to the list', async () => {
    create.mockResolvedValue({ id: 'test-001' });

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    const fixture = TestBed.createComponent(ChangeForm);
    const component = fixture.componentInstance;

    component.form.patchValue({
      title: 'Test Linux update',
      description: 'Install security updates',
      affectedSystem: 'Debian Server 01',
      reason: 'Security maintenance',
      requestedBy: 'Test User',
      risk: 'medium',
      impact: 'low',
      plannedStartAt: '2026-12-01T10:00',
      plannedEndAt: '2026-12-01T11:00',
      implementationPlan: 'Install updates',
      rollbackPlan: 'Restore snapshot'
    });

    await component.submit();

    expect(create).toHaveBeenCalledOnce();
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Test Linux update',
      })
    );
    expect(navigate).toHaveBeenCalledWith(['/changes']);
  });

  it('shows an error when saving fails', async () => {
    create.mockRejectedValue(new Error('Storage unavailable'));

    const fixture = TestBed.createComponent(ChangeForm);
    const component = fixture.componentInstance;

    component.form.patchValue({
      title: 'Test change',
      description: 'Test description',
      affectedSystem: 'Server 01',
      reason: 'Maintenance',
      requestedBy: 'Test User',
      plannedStartAt: '2026-12-01T10:00',
      plannedEndAt: '2026-12-01T11:00',
      implementationPlan: 'Apply changes',
      rollbackPlan: 'Restore backup'
    });

    await component.submit();

    expect(component.saveError()).toBe('Storage unavailable');
    expect(component.saving()).toBe(false);
  });
});
