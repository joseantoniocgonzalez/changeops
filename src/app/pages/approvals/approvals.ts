import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';

import { RouterLink } from '@angular/router';

import { ChangeRequest } from '../../models/change-request.model';
import { ChangeManagementService } from '../../services/change-management.service';

@Component({
  selector: 'app-approvals',
  imports: [DatePipe, RouterLink],
  templateUrl: './approvals.html',
  styleUrl: './approvals.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Approvals implements OnInit {

  private readonly management = inject(ChangeManagementService);

  readonly approvals = signal<ChangeRequest[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    void this.loadApprovals();
  }

  async loadApprovals(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const changes = await this.management.getAll();

      this.approvals.set(
        changes.filter(change => change.status === 'pending_approval')
      );

    } catch {
      this.error.set('Unable to load pending change requests.');
    } finally {
      this.loading.set(false);
    }
  }
}
