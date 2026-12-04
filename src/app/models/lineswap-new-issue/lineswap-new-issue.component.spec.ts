import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { of, Subject } from 'rxjs';
import { APIResult, LineswapIssue, Phone } from '../../interfaces';
import { LineswapFinishedService } from '../../services/lineswap-finished.service';
import { LineswapService } from '../../services/lineswap.service';
import { OperatorService } from '../../services/operator.service';
import { PhoneService } from '../../services/phone.service';
import { LineswapNewIssueComponent } from './lineswap-new-issue.component';

describe('LineswapNewIssueComponent', () => {
  let component: LineswapNewIssueComponent;
  let router: jasmine.SpyObj<Router>;
  let lineswapService: jasmine.SpyObj<LineswapService>;
  let phoneService: jasmine.SpyObj<PhoneService>;

  const phone: Phone = {
    id: 1,
    number: '1234',
    location: 'สำนักงาน',
    hc: '',
    kc: '',
    tc1: '',
    tc2: '',
    tc3: '',
    tc4: '',
    tc5: '',
  };

  beforeEach(async () => {
    router = jasmine.createSpyObj<Router>('Router', ['createUrlTree', 'serializeUrl']);
    router.createUrlTree.and.returnValue({} as UrlTree);
    router.serializeUrl.and.returnValue('/prn-newissue');

    lineswapService = jasmine.createSpyObj<LineswapService>(
      'LineswapService',
      ['getIssueTypesLineSwap', 'getIssueInquiry', 'findById', 'save']
    );
    lineswapService.getIssueTypesLineSwap.and.returnValue(of([]));
    lineswapService.getIssueInquiry.and.returnValue(of([]));
    lineswapService.findById.and.returnValue(of({} as LineswapIssue));
    lineswapService.save.and.returnValue(of({} as APIResult));

    const finishedService = jasmine.createSpyObj<LineswapFinishedService>(
      'LineswapFinishedService',
      ['findtoday']
    );
    finishedService.findtoday.and.returnValue(of([]));

    phoneService = jasmine.createSpyObj<PhoneService>('PhoneService', ['findbynumber']);
    phoneService.findbynumber.and.returnValue(of([phone]));

    const operatorService = jasmine.createSpyObj<OperatorService>('OperatorService', ['findByPhone']);
    operatorService.findByPhone.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [LineswapNewIssueComponent],
      providers: [
        { provide: Router, useValue: router },
        { provide: LineswapService, useValue: lineswapService },
        { provide: LineswapFinishedService, useValue: finishedService },
        { provide: PhoneService, useValue: phoneService },
        { provide: OperatorService, useValue: operatorService },
      ],
    }).compileComponents();

    component = TestBed.createComponent(LineswapNewIssueComponent).componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.canPrint).toBeFalse();
  });

  it('enables printing from the current form values and passes those values to the print page', () => {
    component.lineswapIssue.phone = {
      ...phone,
      number: 'old-number',
    };
    component.lineswapIssue.issuetype = 3;
    component.lineswapIssueFrm.patchValue({ phone, issuetype: '1' });
    spyOn(window, 'open').and.returnValue(null);

    expect(component.canPrint).toBeTrue();
    component.print();

    expect(router.createUrlTree).toHaveBeenCalledWith(['/prn-newissue'], {
      queryParams: {
        no: phone.number,
        location: phone.location,
        type: 1,
      },
    });
    expect(window.open).toHaveBeenCalledWith('/prn-newissue', '_blank');
  });

  it('does not request a phone search for a short query typed before the debounce expires', fakeAsync(() => {
    component.lineswapIssueFrm.get('phone')?.setValue(phone);

    component.searchPhone('123');
    tick(500);
    component.searchPhone('12');
    tick(600);

    expect(phoneService.findbynumber).not.toHaveBeenCalled();
    expect(component.lineswapIssueFrm.get('phone')?.value).toBeNull();
    expect(component.phones).toEqual([]);
  }));

  it('cancels a pending phone result when the query becomes too short', fakeAsync(() => {
    const pendingResults = new Subject<Phone[]>();
    phoneService.findbynumber.and.returnValue(pendingResults);

    component.searchPhone('123');
    tick(600);
    expect(phoneService.findbynumber).toHaveBeenCalledOnceWith('123');

    component.searchPhone('12');
    pendingResults.next([phone]);
    expect(component.lineswapIssueFrm.get('phone')?.value).toBeNull();
    expect(component.phones).toEqual([]);

    tick(600);
    expect(component.lineswapIssueFrm.get('phone')?.value).toBeNull();
    expect(component.phones).toEqual([]);
  }));

  it('ignores a table click without a valid issue index', () => {
    expect(() => component.editIssue(undefined)).not.toThrow();
    expect(lineswapService.findById).not.toHaveBeenCalled();
  });
});
