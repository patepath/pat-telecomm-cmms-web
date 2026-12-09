import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { DomSanitizer } from '@angular/platform-browser';
import { Router, UrlTree } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { Issue, Phone } from '../../interfaces';
import { IssueService } from '../../services/issue.service';
import { JobsProcessService } from '../../services/jobs-process.service';
import { PhoneService } from '../../services/phone.service';
import { NewIssueComponent } from './new-issue.component';

describe('NewIssueComponent', () => {
  let component: NewIssueComponent;
  let fixture: ComponentFixture<NewIssueComponent>;
  let router: jasmine.SpyObj<Router>;
  let issueService: jasmine.SpyObj<IssueService>;
  let phoneService: jasmine.SpyObj<PhoneService>;

  const phone: Phone = {
    id: 1, number: '1234', location: 'สำนักงาน', hc: '', kc: '', tc1: '', tc2: '', tc3: '', tc4: '', tc5: '',
  };

  beforeEach(async () => {
    router = jasmine.createSpyObj<Router>('Router', ['createUrlTree', 'serializeUrl']);
    router.createUrlTree.and.returnValue({} as UrlTree);
    router.serializeUrl.and.returnValue('/operator/report-daily');

    issueService = jasmine.createSpyObj<IssueService>('IssueService', ['getIssueTypes', 'findById', 'save']);
    issueService.getIssueTypes.and.returnValue(of([]));
    phoneService = jasmine.createSpyObj<PhoneService>('PhoneService', ['findbynumber']);
    const jobsProcessService = jasmine.createSpyObj<JobsProcessService>('JobsProcessService', ['findall']);
    const sanitizer = jasmine.createSpyObj<DomSanitizer>(
      'DomSanitizer',
      ['bypassSecurityTrustResourceUrl']
    );

    await TestBed.configureTestingModule({
      imports: [NewIssueComponent],
      providers: [
        { provide: Router, useValue: router },
        { provide: IssueService, useValue: issueService },
        { provide: PhoneService, useValue: phoneService },
        { provide: JobsProcessService, useValue: jobsProcessService },
        { provide: DomSanitizer, useValue: sanitizer },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NewIssueComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('opens the current daily report with automatic printing enabled', () => {
    spyOn(window, 'open').and.returnValue(null);

    component.printDailyReport();

    const [commands, extras] = router.createUrlTree.calls.mostRecent().args;
    expect(commands).toEqual(['/operator/report-daily']);
    expect(extras?.queryParams?.['date']).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(extras?.queryParams?.['autoprint']).toBe('true');
    expect(window.open).toHaveBeenCalledWith('/operator/report-daily', '_blank');
  });

  it('selects a single phone result in the form', fakeAsync(() => {
    phoneService.findbynumber.and.returnValue(of([phone]));
    component.searchPhone('1234');
    tick(600);
    expect(component.issueFrm.controls.phone.value).toEqual(phone);
  }));

  it('cancels a pending search immediately when the input changes', fakeAsync(() => {
    const pending = new Subject<Phone[]>();
    phoneService.findbynumber.and.returnValue(pending);
    component.searchPhone('1234');
    tick(600);
    component.searchPhone('12');
    pending.next([phone]);
    expect(component.phones).toEqual([]);
    expect(component.issueFrm.controls.phone.value).toBeNull();
    tick(600);
  }));

  it('cancels a pending phone search when clearing the form', fakeAsync(() => {
    const pending = new Subject<Phone[]>();
    phoneService.findbynumber.and.returnValue(pending);
    component.searchPhone('1234');
    tick(600);
    component.newIssue();
    pending.next([phone]);
    expect(component.phones).toEqual([]);
    expect(component.issueFrm.controls.phone.value).toBeNull();
  }));

  it('allows another phone search after a failed request', fakeAsync(() => {
    phoneService.findbynumber.and.returnValues(
      throwError(() => new Error('network error')),
      of([phone]),
    );
    spyOn(window, 'alert');
    spyOn(console, 'error');
    component.searchPhone('123');
    tick(600);
    expect(window.alert).toHaveBeenCalled();

    component.searchPhone('1234');
    tick(600);
    expect(component.issueFrm.controls.phone.value).toEqual(phone);
  }));

  it('prints the current form data rather than an older issue', () => {
    component.issue = { phone: { ...phone, number: '9999' }, issuetype: 3 } as Issue;
    component.issueFrm.patchValue({
      phone,
      issuetype: 1,
      issueby: 'ผู้แจ้ง',
      issuecontactno: '5551234',
      issuedescription: 'โทรศัพท์ใช้งานไม่ได้',
      issuetypeother: 'รายละเอียด',
      created: new Date('2026-12-09T00:00:00.000Z'),
    });
    spyOn(window, 'open').and.returnValue(null);

    expect(component.canPrint).toBeTrue();
    component.print();

    expect(router.createUrlTree).toHaveBeenCalledWith(['/prn-newissue'], {
      queryParams: {
        no: '1234',
        location: 'สำนักงาน',
        type: 1,
        other: 'รายละเอียด',
        contact: '5551234',
        description: 'โทรศัพท์ใช้งานไม่ได้',
        reporter: 'ผู้แจ้ง',
        issueNo: '',
        created: '2026-12-09T00:00:00.000Z',
        cause: '',
        solution: '',
        hc: '',
        tc1: '',
        tc2: '',
        tc3: '',
        tc4: '',
        tc5: '',
        parts: '[]',
      },
    });
  });

  it('ignores a non-data row index', () => {
    expect(() => component.editIssue(undefined)).not.toThrow();
    expect(issueService.findById).not.toHaveBeenCalled();
  });

  it('preserves form data and reports unsuccessful saves', () => {
    issueService.save.and.returnValue(of({ success: false, issueno: '' }));
    spyOn(window, 'alert');
    spyOn(console, 'error');
    component.issueFrm.patchValue({ issueby: 'ผู้แจ้ง' });

    component.save();

    expect(component.issueFrm.controls.issueby.value).toBe('ผู้แจ้ง');
    expect(window.alert).toHaveBeenCalled();
  });

  it('preserves form data and reports network save errors', () => {
    issueService.save.and.returnValue(throwError(() => new Error('network error')));
    spyOn(window, 'alert');
    spyOn(console, 'error');
    component.issueFrm.patchValue({ issueby: 'ผู้แจ้ง' });

    component.save();

    expect(component.issueFrm.controls.issueby.value).toBe('ผู้แจ้ง');
    expect(window.alert).toHaveBeenCalled();
  });
});
