import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface KpiItem {
  titulo: string;
  valor: string | number;
  subtitulo?: string;
  cor?: 'azul' | 'verde' | 'vermelho' | 'laranja' | 'neutro';
}

@Component({
  selector: 'app-kpi-cards',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="kpi-grid">
      <div class="kpi-card" *ngFor="let item of items">
        <span class="kpi-title">{{ item.titulo }}</span>
        <strong class="kpi-value" [ngClass]="item.cor || 'azul'">{{ item.valor }}</strong>
        <small class="kpi-sub" *ngIf="item.subtitulo">{{ item.subtitulo }}</small>
      </div>
    </div>
  `,
  styles: [`
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 20px; }
    .kpi-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; display: flex; flex-direction: column; gap: 6px; }
    .kpi-title { font-size: 0.82rem; color: #64748b; font-weight: 500; }
    .kpi-value { font-size: 1.75rem; font-weight: 700; line-height: 1.1; }
    .kpi-sub { font-size: 0.78rem; color: #64748b; }
    .azul { color: #1d4ed8; } .verde { color: #15803d; } .vermelho { color: #dc2626; } .laranja { color: #c2410c; } .neutro { color: #0f172a; }
  `]
})
export class KpiCardsComponent {
  @Input() items: KpiItem[] = [];
}