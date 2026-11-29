import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ChangeManagementService } from '../../services/change-management.service';
import { Changes } from './changes';

describe('Changes', () => {
  let component: Changes;
  let fixture: ComponentFixture<Changes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Changes],
      providers: [
        provideRouter([]),
        {
          provide: ChangeManagementService,
          useValue: { getAll: async () => [] }
        }
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Changes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
