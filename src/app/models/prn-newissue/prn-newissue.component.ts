import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ProfileService } from '../../services/profile.service';
import { Part, Profile } from '../../interfaces';

@Component({
  selector: 'app-prn-newissue',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './prn-newissue.component.html',
  styleUrl: './prn-newissue.component.css'
})
export class PrnNewissueComponent implements OnInit {
  public no: string='';
  public location: string='';
  public type: string='';
  public other: string='';
  public contact: string='';
  public description: string='';
  public reporter: string='';
  public issueNo: string='';
  public created: string='';
  public cause: string='';
  public solution: string='';
  public hc: string='';
  public tc1: string='';
  public tc2: string='';
  public tc3: string='';
  public tc4: string='';
  public tc5: string='';
  public parts: Part[]=[];

  public profile: Profile;

  constructor(private _profileServ: ProfileService) {
    this.profile=<Profile>{};

    this._profileServ.get().subscribe(s => this.profile=s);
  }

  ngOnInit(): void {
    const url = new URL(window.location.href);

    this.no = this.getParam(url, 'no');
    this.location = this.getParam(url, 'location');
    this.type = this.getParam(url, 'type') || '1';
    this.other = this.getParam(url, 'other');
    this.contact = this.getParam(url, 'contact');
    this.description = this.getParam(url, 'description');
    this.reporter = this.getParam(url, 'reporter');
    this.issueNo = this.getParam(url, 'issueNo');
    this.created = this.getParam(url, 'created');
    this.cause = this.getParam(url, 'cause');
    this.solution = this.getParam(url, 'solution');
    this.hc = this.getParam(url, 'hc');
    this.tc1 = this.getParam(url, 'tc1');
    this.tc2 = this.getParam(url, 'tc2');
    this.tc3 = this.getParam(url, 'tc3');
    this.tc4 = this.getParam(url, 'tc4');
    this.tc5 = this.getParam(url, 'tc5');

    const parts = this.getParam(url, 'parts');
    if (parts) {
      try {
        const parsedParts: unknown = JSON.parse(parts);
        if (Array.isArray(parsedParts) && parsedParts.every(part => this.isPart(part))) {
          this.parts = parsedParts;
        } else {
          console.error('Unable to parse issue parts for printing: invalid part data');
        }
      } catch (error) {
        console.error('Unable to parse issue parts for printing:', error);
      }
    }

    this.initPrint();
  }

  get typeClass(): string {
    return `print-field type-check type-${this.type}`;
  }

  materialRowTop(index: number): number {
    return 104.58 + index * 6.104;
  }

  private getParam(url: URL, name: string): string {
    return url.searchParams.get(name) ?? '';
  }

  private isPart(value: unknown): value is Part {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const part = value as Record<string, unknown>;
    return typeof part['name'] === 'string'
      && typeof part['qty'] === 'number'
      && typeof part['unit'] === 'string'
      && typeof part['remark'] === 'string';
  }

  initPrint() {
    setTimeout(() => {
      window.onafterprint = () => {window.close()};
      window.print();
    }, 250)
  }
}
