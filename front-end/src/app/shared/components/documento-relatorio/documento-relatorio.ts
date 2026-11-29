import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-documento-relatorio',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="doc-layout">
      <section class="doc-paper">
        <header class="school-header" *ngIf="mostrarCabecalhoEscola">
          <strong>ESCOLA ESTADUAL GONÇALVES DIAS</strong>
          <small>{{ subtituloEscola }}</small>
        </header>
        <ng-content select="[corpo]"></ng-content>
      </section>

      <aside class="doc-sidebar">
        <ng-content select="[lateral]"></ng-content>
      </aside>
    </div>
  `,
  styles: [`
    .doc-layout { display: grid; grid-template-columns: 1fr 320px; gap: 20px; align-items: start; }
    .doc-paper, .doc-sidebar { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 24px; }
    .school-header { display: flex; flex-direction: column; margin-bottom: 16px; }
    .school-header strong { font-size: 0.85rem; color: #001e54; letter-spacing: 0.4px; }
    .school-header small { font-size: 0.78rem; color: #64748b; }
    @media (max-width: 900px) { .doc-layout { grid-template-columns: 1fr; } }
  `]
})
export class DocumentoRelatorioComponent {
  @Input() mostrarCabecalhoEscola = true;
  @Input() subtituloEscola = 'Secretaria escolar · Relatório de acompanhamento de frequência';
}