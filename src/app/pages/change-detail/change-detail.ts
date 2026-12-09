import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';

import { ActivatedRoute, RouterLink } from '@angular/router';

import {
  ChangeRequest,
  ChangeStatus,
  RiskLevel,
  ImpactLevel
} from '../../models/change-request.model';

import { ChangeManagementService } from '../../services/change-management.service';

@Component({
  selector: 'app-change-detail',
  imports: [DatePipe, RouterLink],
  templateUrl: './change-detail.html',
  styleUrl: './change-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChangeDetail implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly management = inject(ChangeManagementService);

  readonly change = signal<ChangeRequest | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly error = signal<string | null>(null);

  readonly submitting = signal(false);
  readonly reviewing = signal(false);
  readonly actionError = signal<string | null>(null);

  readonly reviewer = signal('');
  readonly rejectionReason = signal('');

  private readonly statusLabels: Record<ChangeStatus, string> = {
    draft: 'Draft',
    pending_approval: 'Pending approval',
    approved: 'Approved',
    rejected: 'Rejected',
    in_progress: 'In progress',
    completed: 'Completed',
    failed: 'Failed',
    cancelled: 'Cancelled'
  };

  ngOnInit(): void {
    void this.loadChange();
  }

  async loadChange(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    this.actionError.set(null);
    this.notFound.set(false);
    this.change.set(null);

    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.notFound.set(true);
      this.loading.set(false);
      return;
    }

    try {
      const result = await this.management.getById(id);

      if (!result) {
        this.notFound.set(true);
      } else {
        this.change.set(result);
      }

    } catch {
      this.error.set('Unable to load this change request.');
    } finally {
      this.loading.set(false);
    }
  }

  async submitForApproval(): Promise<void> {
    const current = this.change();

    if (!current || current.status !== 'draft' || this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.actionError.set(null);

    try {
      const updated = await this.management.submit(current.id);
      this.change.set(updated);
    } catch (error) {
      this.actionError.set(
        error instanceof Error
          ? error.message
          : 'Unable to submit this change request for approval.'
      );
    } finally {
      this.submitting.set(false);
    }
  }

  async approveChange(): Promise<void> {
    const current = this.change();

    if (
      !current ||
      current.status !== 'pending_approval' ||
      this.reviewing()
    ) {
      return;
    }

    const reviewer = this.reviewer().trim();

    this.actionError.set(null);

    if (!reviewer) {
      this.actionError.set('Reviewer is required.');
      return;
    }

    this.reviewing.set(true);

    try {
      const updated = await this.management.approve(
        current.id,
        reviewer
      );

      this.change.set(updated);

    } catch (error) {
      this.actionError.set(
        error instanceof Error
          ? error.message
          : 'Unable to approve this change request.'
      );
    } finally {
      this.reviewing.set(false);
    }
  }

  async rejectChange(): Promise<void> {
    const current = this.change();

    if (
      !current ||
      current.status !== 'pending_approval' ||
      this.reviewing()
    ) {
      return;
    }

    const reviewer = this.reviewer().trim();
    const reason = this.rejectionReason().trim();

    this.actionError.set(null);

    if (!reviewer) {
      this.actionError.set('Reviewer is required.');
      return;
    }

    if (!reason) {
      this.actionError.set('Rejection reason is required.');
      return;
    }

    this.reviewing.set(true);

    try {
      const updated = await this.management.reject(
        current.id,
        reviewer,
        reason
      );

      this.change.set(updated);

    } catch (error) {
      this.actionError.set(
        error instanceof Error
          ? error.message
          : 'Unable to reject this change request.'
      );
    } finally {
      this.reviewing.set(false);
    }
  }

  statusLabel(status: ChangeStatus): string {
    return this.statusLabels[status];
  }

  levelLabel(level: RiskLevel | ImpactLevel): string {
    return level.charAt(0).toUpperCase() + level.slice(1);
  }
}
