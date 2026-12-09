import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { ChangeDetail } from './change-detail';
import { ChangeRequest } from '../../models/change-request.model';
import { ChangeManagementService } from '../../services/change-management.service';

describe('ChangeDetail', () => {
  let component: ChangeDetail;
  let fixture: ComponentFixture<ChangeDetail>;
  let getById: ReturnType<typeof vi.fn>;
  let submit: ReturnType<typeof vi.fn>;
  let approve: ReturnType<typeof vi.fn>;
  let reject: ReturnType<typeof vi.fn>;
  let routeId: string | null;

  const request: ChangeRequest = {
    id: 'change-123',
    reference: 'CHG-12345678',
    title: 'Linux security update',
    description: 'Install security updates',
    affectedSystem: 'Debian Server 01',
    reason: 'Security maintenance',
    requestedBy: 'Jose',
    assignedTo: 'Systems administrator',
    risk: 'medium',
    impact: 'low',
    plannedStartAt: '2026-12-01T10:00',
    plannedEndAt: '2026-12-01T12:00',
    implementationPlan: 'Update packages and verify services',
    rollbackPlan: 'Restore previous snapshot',
    status: 'draft',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z'
  };

  beforeEach(async () => {
    routeId = 'change-123';
    getById = vi.fn().mockResolvedValue(request);
    submit = vi.fn();
    approve = vi.fn();
    reject = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ChangeDetail],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: () => routeId
              }
            }
          }
        },
        {
          provide: ChangeManagementService,
          useValue: { getById, submit, approve, reject }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ChangeDetail);
    component = fixture.componentInstance;
  });

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('should create the component', async () => {
    await render();
    expect(component).toBeTruthy();
  });

  it('should load an existing change request', async () => {
    await render();

    expect(getById).toHaveBeenCalledWith('change-123');
    expect(component.change()).toEqual(request);
    expect(component.loading()).toBe(false);
  });

  it('should display the change request information', async () => {
    await render();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('CHG-12345678');
    expect(content).toContain('Linux security update');
    expect(content).toContain('Debian Server 01');
    expect(content).toContain('Security maintenance');
  });

  it('should handle a request that does not exist', async () => {
    getById.mockResolvedValue(undefined);

    await render();

    expect(component.notFound()).toBe(true);
    expect(component.change()).toBeNull();
  });

  it('should handle storage errors', async () => {
    getById.mockRejectedValue(new Error('Storage unavailable'));

    await render();

    expect(component.error()).toBe(
      'Unable to load this change request.'
    );
    expect(component.loading()).toBe(false);
  });

  it('should allow retrying after a loading error', async () => {
    getById
      .mockRejectedValueOnce(new Error('Storage unavailable'))
      .mockResolvedValueOnce(request);

    await render();

    expect(component.error()).not.toBeNull();

    await component.loadChange();
    fixture.detectChanges();

    expect(component.change()).toEqual(request);
    expect(component.error()).toBeNull();
  });

it('should submit a draft request for approval', async () => {
    await render();

    const updated: ChangeRequest = {
      ...request,
      status: 'pending_approval'
    };

    submit.mockResolvedValue(updated);

    await component.submitForApproval();

    expect(submit).toHaveBeenCalledOnce();
    expect(submit).toHaveBeenCalledWith('change-123');
    expect(component.change()).toEqual(updated);
    expect(component.submitting()).toBe(false);
    expect(component.actionError()).toBeNull();
  });

  it('should display an error when submission fails', async () => {
    await render();

    submit.mockRejectedValue(
      new Error('Unable to submit change.')
    );

    await component.submitForApproval();

    expect(component.actionError()).toBe(
      'Unable to submit change.'
    );
    expect(component.change()).toEqual(request);
    expect(component.submitting()).toBe(false);
  });

  it('should approve a pending change request', async () => {
    const pending = { ...request, status: 'pending_approval' as const };
    getById.mockResolvedValue(pending);
    await render();

    const updated = {
      ...pending,
      status: 'approved' as const,
      reviewedBy: 'Jose Reviewer',
      reviewedAt: '2026-12-09T12:00:00.000Z'
    };

    approve.mockResolvedValue(updated);
    component.reviewer.set('Jose Reviewer');

    await component.approveChange();

    expect(approve).toHaveBeenCalledOnce();
    expect(approve).toHaveBeenCalledWith('change-123', 'Jose Reviewer');
    expect(component.change()).toEqual(updated);
    expect(component.reviewing()).toBe(false);
    expect(component.actionError()).toBeNull();
  });

  it('should reject a pending change request with a reason', async () => {
    const pending = { ...request, status: 'pending_approval' as const };
    getById.mockResolvedValue(pending);
    await render();

    const updated = {
      ...pending,
      status: 'rejected' as const,
      reviewedBy: 'Jose Reviewer',
      reviewedAt: '2026-12-09T12:00:00.000Z',
      reviewComment: 'Insufficient rollback plan'
    };

    reject.mockResolvedValue(updated);
    component.reviewer.set('Jose Reviewer');
    component.rejectionReason.set('Insufficient rollback plan');

    await component.rejectChange();

    expect(reject).toHaveBeenCalledOnce();
    expect(reject).toHaveBeenCalledWith(
      'change-123',
      'Jose Reviewer',
      'Insufficient rollback plan'
    );
    expect(component.change()).toEqual(updated);
    expect(component.reviewing()).toBe(false);
    expect(component.actionError()).toBeNull();
  });

  it('should prevent rejection without a reason', async () => {
    getById.mockResolvedValue({
      ...request,
      status: 'pending_approval'
    });
    await render();

    component.reviewer.set('Jose Reviewer');

    await component.rejectChange();

    expect(reject).not.toHaveBeenCalled();
    expect(component.actionError()).toBe('Rejection reason is required.');
  });

  it('should handle approval errors', async () => {
    getById.mockResolvedValue({
      ...request,
      status: 'pending_approval'
    });
    await render();

    approve.mockRejectedValue(new Error('Approval failed.'));
    component.reviewer.set('Jose Reviewer');

    await component.approveChange();

    expect(component.actionError()).toBe('Approval failed.');
    expect(component.reviewing()).toBe(false);
  });

  it('should handle rejection errors', async () => {
    getById.mockResolvedValue({
      ...request,
      status: 'pending_approval'
    });
    await render();

    reject.mockRejectedValue(new Error('Rejection failed.'));
    component.reviewer.set('Jose Reviewer');
    component.rejectionReason.set('Insufficient rollback plan');

    await component.rejectChange();

    expect(component.actionError()).toBe('Rejection failed.');
    expect(component.reviewing()).toBe(false);
  });


});
