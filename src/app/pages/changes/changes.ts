import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import {
  ChangeRequest,
  ChangeStatus
} from '../../models/change-request.model';

import { ChangeManagementService } from '../../services/change-management.service';

@Component({
  selector: 'app-changes',
  imports: [RouterLink, DatePipe],
  templateUrl: './changes.html',
  styleUrl: './changes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Changes implements OnInit {

  private readonly management = inject(ChangeManagementService);

  readonly changes = signal<ChangeRequest[]>([]);
  readonly loading = signal(true);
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
    void this.loadChanges();
  }

  async loadChanges(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      this.changes.set(await this.management.getAll());
    } catch {
      this.changes.set([]);
      this.error.set('Unable to load change requests.');
    } finally {
      this.loading.set(false);
    }
  }

  statusLabel(status: ChangeStatus): string {
    return this.statusLabels[status];
  }
}
