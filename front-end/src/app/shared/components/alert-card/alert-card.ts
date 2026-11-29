import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-alert-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="alert-box" [ngClass]="tipo">
      <span class="badge-top" *ngIf="tag">{{ tag }}</span>
      <h4>{{ titulo }}</h4>
      <p>{{ descricao }}</p>
      <div class="actions" *ngIf="btnPrimario || btnSecundario">
        <button *ngIf="btnPrimario" type="button" class="btn-dark" (click)="acaoPrimaria.emit()">{{ btnPrimario }}</button>
        <button *ngIf="btnSecundario" type="button" class="btn-light" (click)="acaoSecundaria.emit()">{{ btnSecundario }}</button>
      </div>
    </div>
  `,
  styles: [`
    .alert-box { border-radius: 12px; padding: 20px; display: flex; flex-direction: column; gap: 8px; }
    .info { background: #eef4f8; color: #0f172a; }
    .warning { background: #fef9ec; color: #78350f; }
    .warning h4 { color: #b45309; }
    .badge-top { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; }
    h4 { margin: 0; font-size: 0.98rem; font-weight: 700; }
    p { margin: 0; font-size: 0.85rem; line-height: 1.45; opacity: 0.9; }
    .actions { display: flex; gap: 10px; margin-top: 8px; flex-wrap: wrap; }
    button { padding: 9px 16px; border-radius: 8px; font-size: 0.85rem; font-weight: 600; cursor: pointer; border: none; }
    .btn-dark { background: #001e54; color: #fff; }
    .btn-light { background: #fff; color: #0f172a; border: 1px solid #cbd5e1; }
  `]
})
export class AlertCardComponent {
  @Input() tipo: 'info' | 'warning' = 'info';
  @Input() tag?: string;
  @Input() titulo = '';
  @Input() descricao = '';
  @Input() btnPrimario?: string;
  @Input() btnSecundario?: string;
  @Output() acaoPrimaria = new EventEmitter<void>();
  @Output() acaoSecundaria = new EventEmitter<void>();
}