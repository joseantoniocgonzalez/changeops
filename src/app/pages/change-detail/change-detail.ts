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

  statusLabel(status: ChangeStatus): string {
    return this.statusLabels[status];
  }

  levelLabel(level: RiskLevel | ImpactLevel): string {
    return level.charAt(0).toUpperCase() + level.slice(1);
  }
}
