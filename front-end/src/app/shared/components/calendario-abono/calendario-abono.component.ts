import { Component, Input, Output, EventEmitter, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

export type StatusDiaCalendario = 'P' | 'F' | 'A' | 'R' | '';

interface DiaCalendario {
  numero: number | null;
  dataIso: string;
  abonado: boolean;
  inicio: boolean;
  fim: boolean;
  status: StatusDiaCalendario;
}

@Component({
  selector: 'app-calendario-abono',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="cal-card">
      <div class="cal-header">
        <div>
          <span class="cal-badge">HISTÓRICO DE FREQUÊNCIA E ABONOS</span>
          <h4>{{ tituloMesAno }}</h4>
        </div>
        <div class="cal-nav">
          <button type="button" (click)="mudarMes(-1)" title="Mês anterior">◀</button>
          <button type="button" (click)="mudarMes(1)" title="Próximo mês">▶</button>
        </div>
      </div>

      <div class="cal-resumo">
        <span>Início: <strong>{{ formatarBr(dataInicioNorm) }}</strong></span>
        <span>Término: <strong>{{ formatarBr(dataFimNorm) }}</strong></span>
        <span class="cal-dias-pill">{{ totalDiasAbonados }} {{ totalDiasAbonados === 1 ? 'dia' : 'dias' }}</span>
      </div>

      <div class="cal-weekdays">
        <span>Dom</span><span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span><span>Sáb</span>
      </div>

      <div class="cal-grid">
        <div
          *ngFor="let dia of diasMes"
          class="cal-cell"
          [ngClass]="dia.status"
          [class.empty]="!dia.numero"
          [class.abonado]="dia.abonado && !dia.status"
          [class.inicio]="dia.inicio"
          [class.fim]="dia.fim"
          [title]="obterTooltip(dia)"
        >
          <span>{{ dia.numero || '' }}</span>

          <!-- Selo no canto superior direito: Falta Abonada (Clipe Verde) -->
          <span *ngIf="dia.status === 'A'" class="selo-canto selo-abono" aria-label="Falta abonada">
            <svg viewBox="0 0 16 16" fill="none">
              <path d="M11.5 4.5L6.2 9.8a1.5 1.5 0 01-2.1-2.1l5.6-5.6a2.8 2.8 0 014 4L8 11.8a4.1 4.1 0 01-5.8-5.8l5.3-5.3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
          </span>

          <!-- Selo no canto superior direito: Justificativa Recusada (Carimbo Vermelho) -->
          <span *ngIf="dia.status === 'R'" class="selo-canto selo-recusa" aria-label="Justificativa recusada">
            ✕
          </span>
        </div>
      </div>

      <div class="cal-legenda">
        <div class="leg-item"><span class="dot dot-p"></span> Presença</div>
        <div class="leg-item">
          <span class="dot dot-a"><i class="mini-pin"></i></span> Falta abonada (justificada)
        </div>
        <div class="leg-item"><span class="dot dot-f"></span> Falta</div>
        <div class="leg-item">
          <span class="dot dot-r"><i class="mini-x">✕</i></span> Falta (justificativa recusada)
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cal-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 16px;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
    }
    .cal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    .cal-badge {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.5px;
      color: var(--primary-color, #1d4ed8);
      text-transform: uppercase;
    }
    .cal-header h4 {
      margin: 2px 0 0;
      font-size: 15px;
      font-weight: 700;
      color: #1e293b;
      text-transform: capitalize;
    }
    .cal-nav {
      display: flex;
      gap: 6px;
    }
    .cal-nav button {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      width: 28px;
      height: 28px;
      cursor: pointer;
      color: #334155;
      font-size: 11px;
    }
    .cal-nav button:hover {
      background: #e2e8f0;
    }
    .cal-resumo {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 12px;
      color: #475569;
      margin-bottom: 12px;
      flex-wrap: wrap;
      gap: 6px;
    }
    .cal-dias-pill {
      background: #dbeafe;
      color: #1e40af;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
    }
    .cal-weekdays {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      text-align: center;
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      margin-bottom: 6px;
    }
    .cal-grid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 5px;
    }
    .cal-cell {
      position: relative;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      border-radius: 8px;
      color: #334155;
      background: #f8fafc;
      user-select: none;
    }
    .cal-cell.empty {
      background: transparent;
    }
    .cal-cell.abonado {
      background: #dbeafe;
      color: #1e3a8a;
      font-weight: 700;
      border: 1px solid #93c5fd;
    }
    .cal-cell.inicio, .cal-cell.fim {
      background: var(--primary-color, #2563eb);
      color: #ffffff;
      border-color: var(--primary-color, #2563eb);
    }

    /* Estados de Frequência */
    .cal-cell.P {
      background: #dcfce7;
      color: #15803d;
      font-weight: 700;
      border: 1px solid #86efac;
    }
    /* Falta Abonada: fundo verde + borda tracejada + selo de clipe no canto */
    .cal-cell.A {
      background: #dcfce7;
      color: #14532d;
      font-weight: 800;
      border: 1.5px dashed #16a34a;
    }
    /* Falta não justificada */
    .cal-cell.F {
      background: #fee2e2;
      color: #dc2626;
      font-weight: 700;
      border: 1px solid #fca5a5;
    }
    /* Falta com justificativa recusada: fundo vermelho + selo de recusa no canto */
    .cal-cell.R {
      background: #fee2e2;
      color: #991b1b;
      font-weight: 800;
      border: 1.5px solid #dc2626;
    }

    /* Carimbo / Clipe no canto superior direito */
    .selo-canto {
      position: absolute;
      top: -4px;
      right: -4px;
      width: 15px;
      height: 15px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
      z-index: 2;
    }
    .selo-abono {
      background: #15803d;
      color: #ffffff;
      padding: 2px;
    }
    .selo-abono svg {
      width: 11px;
      height: 11px;
    }
    .selo-recusa {
      background: #b91c1c;
      color: #ffffff;
      font-size: 9px;
      font-weight: 900;
      line-height: 1;
    }

    /* Legenda */
    .cal-legenda {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid #f1f5f9;
      font-size: 11px;
      color: #475569;
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
    .leg-item {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .dot {
      position: relative;
      width: 14px;
      height: 14px;
      border-radius: 4px;
      display: inline-block;
    }
    .dot-p { background: #dcfce7; border: 1px solid #86efac; }
    .dot-a { background: #dcfce7; border: 1.5px dashed #16a34a; }
    .dot-f { background: #fee2e2; border: 1px solid #fca5a5; }
    .dot-r { background: #fee2e2; border: 1.5px solid #dc2626; }
    .mini-pin {
      position: absolute;
      top: -3px;
      right: -3px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #15803d;
    }
    .mini-x {
      position: absolute;
      top: -4px;
      right: -4px;
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #b91c1c;
      color: #fff;
      font-size: 7px;
      font-style: normal;
      display: flex;
      align-items: center;
      justify-content: center;
    }
  `]
})
export class CalendarioAbonoComponent implements OnChanges {
  @Input() dataInicio?: string;
  @Input() dataFim?: string;
  @Input() diasStatus?: Record<string, string>;
  @Output() mesMudou = new EventEmitter<string>();

  anoAtual: number = new Date().getFullYear();
  mesAtual: number = new Date().getMonth();
  diasMes: DiaCalendario[] = [];

  dataInicioNorm: string = '';
  dataFimNorm: string = '';

  ngOnChanges(): void {
    this.dataInicioNorm = this.normalizarIso(this.dataInicio);
    this.dataFimNorm = this.normalizarIso(this.dataFim || this.dataInicio);

    if (this.dataInicioNorm) {
      const [ano, mes] = this.dataInicioNorm.split('-').map(Number);
      this.anoAtual = ano;
      this.mesAtual = mes - 1;
    }

    this.gerarGradeMes();
  }

  private normalizarIso(valor?: string): string {
    if (!valor) return '';
    const str = String(valor).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.split('T')[0];
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(str)) {
      const [d, m, a] = str.split('/');
      return `${a}-${m}-${d}`;
    }
    return '';
  }

  formatarBr(iso: string): string {
    if (!iso || !iso.includes('-')) return 'Não informada';
    const [a, m, d] = iso.split('-');
    return `${d}/${m}/${a}`;
  }

  get tituloMesAno(): string {
    const dt = new Date(this.anoAtual, this.mesAtual, 1);
    return dt.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  }

  get totalDiasAbonados(): number {
    if (!this.dataInicioNorm || !this.dataFimNorm) return 0;
    const ini = new Date(`${this.dataInicioNorm}T12:00:00`).getTime();
    const fim = new Date(`${this.dataFimNorm}T12:00:00`).getTime();
    if (fim < ini) return 1;
    return Math.round((fim - ini) / (1000 * 60 * 60 * 24)) + 1;
  }

  obterTooltip(dia: DiaCalendario): string {
    if (!dia.numero) return '';
    if (dia.status === 'A') return `${this.formatarBr(dia.dataIso)}: Falta registrada e ABONADA pelo OnClass`;
    if (dia.status === 'R') return `${this.formatarBr(dia.dataIso)}: Falta mantida — Justificativa RECUSADA`;
    if (dia.status === 'F') return `${this.formatarBr(dia.dataIso)}: Falta não justificada`;
    if (dia.status === 'P') return `${this.formatarBr(dia.dataIso)}: Presença confirmada`;
    return this.formatarBr(dia.dataIso);
  }

  mudarMes(delta: number): void {
    this.mesAtual += delta;
    if (this.mesAtual > 11) {
      this.mesAtual = 0;
      this.anoAtual++;
    } else if (this.mesAtual < 0) {
      this.mesAtual = 11;
      this.anoAtual--;
    }
    this.gerarGradeMes();
    const mesIso = `${this.anoAtual}-${String(this.mesAtual + 1).padStart(2, '0')}`;
    this.mesMudou.emit(mesIso);
  }

  private gerarGradeMes(): void {
    const primeiroDiaSemana = new Date(this.anoAtual, this.mesAtual, 1).getDay();
    const ultimoDiaMes = new Date(this.anoAtual, this.mesAtual + 1, 0).getDate();
    const pad = (n: number) => String(n).padStart(2, '0');

    const grade: DiaCalendario[] = [];

    for (let i = 0; i < primeiroDiaSemana; i++) {
      grade.push({ numero: null, dataIso: '', abonado: false, inicio: false, fim: false, status: '' });
    }

    for (let dia = 1; dia <= ultimoDiaMes; dia++) {
      const iso = `${this.anoAtual}-${pad(this.mesAtual + 1)}-${pad(dia)}`;
      const statusMapa = (this.diasStatus?.[iso] as StatusDiaCalendario) || '';

      const abonado = !!(
        this.dataInicioNorm &&
        this.dataFimNorm &&
        iso >= this.dataInicioNorm &&
        iso <= this.dataFimNorm
      );

      grade.push({
        numero: dia,
        dataIso: iso,
        abonado,
        inicio: iso === this.dataInicioNorm,
        fim: iso === this.dataFimNorm,
        status: statusMapa
      });
    }

    this.diasMes = grade;
  }
}