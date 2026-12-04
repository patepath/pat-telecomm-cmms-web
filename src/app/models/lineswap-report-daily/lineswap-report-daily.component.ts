import { Component } from '@angular/core';
import { DataTable, Issue, IssueInquiry, IssueType, LineswapReport } from '../../interfaces';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LineswapReportService } from '../../services/lineswap-report.service';
import { LineswapService } from '../../services/lineswap.service';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';

declare let $:any;

@Component({
  selector: 'app-lineswap-report-daily',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lineswap-report-daily.component.html',
  styleUrl: './lineswap-report-daily.component.css'
})
export class LineswapReportDailyComponent {
  public dataTable1!: DataTable;
	public data1!: string[][];

  public dataTable2!: DataTable;
	public data2!: string[][];

  public dataTable3!: DataTable;
	public data3!: string[][];

  public issue: Issue=<Issue>{}
  public issues: Issue[]=[];

  public rpt1s: LineswapReport[]=[];
  public rpt1: LineswapReport =<LineswapReport>{};
  public rpt2s: LineswapReport[]=[];
  public rpt2: LineswapReport =<LineswapReport>{};

  public token: string='';
  public filteredCount: number = 0;
  public date: string;
  private printOnLoad = false;

	public issueTypes: IssueType[]=[];
	public issueInquiries: IssueInquiry[]=[];

  constructor(
    protected readonly _lineswpServ: LineswapService,
    private readonly _rptserv: LineswapReportService,
    private readonly _route: ActivatedRoute,) {
      this.dataTable1 = {
        headerRow: ['ลำดับ', 'ประเภทงาน', 'จำนวน' ],
        footerRow: ['ลำดับ', 'ประเภทงาน', 'จำนวน' ],
        dataRows: [],
      };

      this.data1=[];

      this.dataTable2 = {
        headerRow: ['ลำดับ', 'ประเภทงาน', 'รายการย่อย', 'จำนวน' ],
        footerRow: ['ลำดับ', 'ประเภทงาน', 'รายการย่อย', 'จำนวน' ],
        dataRows: [],
      };

      this.data2=[];

      this.dataTable3 = {
        headerRow: ['ลำดับ', 'ประเภทงาน', 'รายการย่อย', 'จำนวน' ],
        footerRow: ['ลำดับ', 'ประเภทงาน', 'รายการย่อย', 'จำนวน' ],
        dataRows: [],
      };

      this.data3=[];

      let storage = localStorage.getItem('info');
      if(storage) {
        let info = JSON.parse(storage);
        this.token = info.token;
      }

      let today = new Date();
      const requestedDate = this._route.snapshot.queryParamMap.get('date');
      this.date = requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
        ? requestedDate
        : today.toISOString().split('T')[0];
      this.printOnLoad = this._route.snapshot.queryParamMap.get('autoprint') === 'true';

      this._lineswpServ.getIssueTypesLineSwap().subscribe(rs => {
        this.issueTypes = rs;
      });

      this._lineswpServ.getIssueInquiry().subscribe(rs => {
        this.issueInquiries = rs;
      });
  }

  ngAfterViewInit(): void {
    this.initTable();
  }

  private initTable(): void {
    let self = this;

    $('#jobs-daily-all-table').DataTable({
      dom: 'r',
      columnDefs: [
        { targets: [0], width: '6rem', className: 'text-center' },
        { targets: [-1], width: '12rem', className: 'text-center' },
      ],
      responsive: true,
      ordering:  false,
      paging: false,
    });

    $('#jobs-daily-internal-table').DataTable({
      dom: 'r',
      columnDefs: [
        { targets: [0], width: '6rem', className: 'text-center' },
        { targets: [-1], width: '12rem', className: 'text-center' },
      ],
      responsive: true,
      ordering:  false,
      paging: false,
    });

    $('#jobs-daily-external-table').DataTable({
      dom: 'r',
      columnDefs: [
        { targets: [0], width: '6rem', className: 'text-center' },
        { targets: [-1], width: '12rem', className: 'text-center' },
      ],
      responsive: true,
      ordering:  false,
      paging: false,
    });

    self.search();
  }

  search(): void {
    forkJoin({
      all: this._rptserv.reportdailyall(this.token, this.date),
      internal: this._rptserv.reportdaily(this.token, this.date, 1),
      external: this._rptserv.reportdaily(this.token, this.date, 2),
    }).subscribe({
      next: ({ all, internal, external }) => {
        this.data1 = all.map((rpt, index) => [
          (index + 1).toString(),
          rpt.type == 1 ? 'งานรับสายโทรศัพท์ภายใน' : rpt.type == 2 ? 'งานรับสายโทรศัพท์ภายนอก': 'ไม่ระบุ',
          rpt.total.toString()
        ]);
        if (all.length) {
          this.data1.push(['', 'รวมทั้งหมด', all.reduce((total, rpt) => total + rpt.total, 0).toString()]);
        }
        $('#jobs-daily-all-table').DataTable().clear().rows.add(this.data1).draw();
        if (all.length) {
          $('#jobs-daily-all-table tbody tr:last-child').addClass('report-total-row');
        }

        this.data2 = internal.map((rpt, index) => [
          (index + 1).toString(),
          this.issueTypes[rpt.type].value == 0 ? '-' : this.issueTypes[rpt.type].name,
          this.issueInquiries[rpt.subtype]?.value == 0 ? '-' : this.issueInquiries[rpt.subtype]?.name || 'ไม่ระบุ',
          rpt.total.toString()
        ]);
        if (internal.length) {
          this.data2.push(['', '', 'รวมทั้งหมด', internal.reduce((total, rpt) => total + rpt.total, 0).toString()]);
        }
        $('#jobs-daily-internal-table').DataTable().clear().rows.add(this.data2).draw();
        if (internal.length) {
          $('#jobs-daily-internal-table tbody tr:last-child').addClass('report-total-row');
        }

        this.data3 = external.map((rpt, index) => [
          (index + 1).toString(),
          this.issueTypes[rpt.type].name,
          this.issueInquiries[rpt.subtype].value == 0 ? '-' : this.issueInquiries[rpt.subtype].name,
          rpt.total.toString()
        ]);
        if (external.length) {
          this.data3.push(['', '', 'รวมทั้งหมด', external.reduce((total, rpt) => total + rpt.total, 0).toString()]);
        }
        $('#jobs-daily-external-table').DataTable().clear().rows.add(this.data3).draw();
        if (external.length) {
          $('#jobs-daily-external-table tbody tr:last-child').addClass('report-total-row');
        }

        if (this.printOnLoad) {
          this.printOnLoad = false;
          window.onafterprint = () => window.close();
          window.setTimeout(() => window.print(), 0);
        }
      },
      error: (error) => {
        console.error('Unable to load daily report data:', error);
      }
    });
  }

  getIssueTypeText(issuetype: number): string {
    switch(issuetype) {
      case 1: return 'ติดต่อสอบถาม';
      case 2: return 'โอนย้าย';
      case 3: return 'แจ้งเสีย';
      default: return '';
    }
  }

  print(): void {
    window.print();
  }

  formatThaiDate(date: string): string {
    const [year, month, day] = date.split('-');
    return `${day}/${month}/${Number(year) + 543}`;
  }

}
