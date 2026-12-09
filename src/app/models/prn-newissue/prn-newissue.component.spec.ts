import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { PrnNewissueComponent } from './prn-newissue.component';
import { Part, Profile } from '../../interfaces';
import { ProfileService } from '../../services/profile.service';

describe('PrnNewissueComponent', () => {
  let component: PrnNewissueComponent;
  let fixture: ComponentFixture<PrnNewissueComponent>;

  beforeEach(async () => {
    const profileService = jasmine.createSpyObj<ProfileService>('ProfileService', ['get']);
    profileService.get.and.returnValue(of({} as Profile));
    spyOn(window, 'print');

    await TestBed.configureTestingModule({
      imports: [PrnNewissueComponent],
      providers: [{ provide: ProfileService, useValue: profileService }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PrnNewissueComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('positions the type marker and material rows in the form grid', () => {
    component.type = '2';
    component.parts = [
      { name: 'Cable', qty: 1, unit: 'm', remark: '' } as Part,
      { name: 'Wire', qty: 2, unit: 'm', remark: '' } as Part,
    ];
    fixture.detectChanges();

    expect(component.typeClass).toContain('type-2');
    const rows = fixture.nativeElement.querySelectorAll('.material-name') as NodeListOf<HTMLElement>;
    expect(rows[0].style.top).toBe('104.58mm');
    expect(rows[1].style.top).toBe('110.684mm');
  });
});
