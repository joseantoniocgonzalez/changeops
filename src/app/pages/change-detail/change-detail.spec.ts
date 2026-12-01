import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { ChangeDetail } from './change-detail';
import { ChangeRequest } from '../../models/change-request.model';
import { ChangeManagementService } from '../../services/change-management.service';

describe('ChangeDetail', () => {
  let component: ChangeDetail;
  let fixture: ComponentFixture<ChangeDetail>;
  let getById: ReturnType<typeof vi.fn>;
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
          useValue: { getById }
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
});
