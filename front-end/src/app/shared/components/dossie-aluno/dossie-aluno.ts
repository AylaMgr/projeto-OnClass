import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FilterBarComponent, FiltroDropdown } from '../filter-bar/filter-bar.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { CalendarioAbonoComponent } from '../calendario-abono/calendario-abono.component';

@Component({
  selector: 'app-dossie-aluno',
  standalone: true,
  imports: [CommonModule, FilterBarComponent, StatusBadgeComponent, CalendarioAbonoComponent],
  template: `
    <div class="dossie-head">
      <div>
        <h3>{{ dadosExibidos?.nome }}</h3>
        <small>Matrícula {{ dadosExibidos?.matricula }} · {{ dadosExibidos?.turma }}<br>Professora responsável: {{ dadosExibidos?.professora }}</small>
      </div>
      <div class="dossie-metrics">
        <div><span>Frequência</span><strong [class.vermelho]="(dadosExibidos?.frequencia ?? 100) < 70">{{ dadosExibidos?.frequencia }}%</strong></div>
        <div><span>Presenças</span><strong class="verde">{{ dadosExibidos?.presencas }} de {{ dadosExibidos?.totalDias }}</strong></div>
        <div><span>Faltas</span><strong class="vermelho">{{ dadosExibidos?.faltas }} dias</strong></div>
        <div><span>Abonos</span><strong class="azul">{{ dadosExibidos?.abonos }} dias</strong></div>
      </div>
    </div>

    <div class="dossie-grid">
      <app-calendario-abono
        [dataInicio]="primeiroDiaMes"
        [dataFim]="ultimoDiaMes"
        [diasStatus]="mapaDiasStatus"
        (mesMudou)="onCalendarioMesMudou($event)">
      </app-calendario-abono>

      <div class="card-box">
        <h4>Acompanhamento preventivo</h4>
        <div class="alerta-destaque" [class.ok]="(dadosExibidos?.frequencia ?? 100) >= 70">
          <strong>{{ (dadosExibidos?.frequencia ?? 100) < 70 ? 'Presença abaixo de 70%' : 'Frequência regular' }}</strong>
          <p>{{ dadosExibidos?.alertaTexto }}</p>
        </div>

        <div class="stat-row"><span>Presenças</span><strong class="verde">{{ dadosExibidos?.presencas }} dias · {{ dadosExibidos?.frequencia }}%</strong></div>
        <div class="stat-row"><span>Faltas não justificadas</span><strong class="vermelho">{{ dadosExibidos?.faltas }} dias · {{ dadosExibidos?.pctFaltas }}%</strong></div>
        <div class="stat-row"><span>Faltas justificadas / abonos</span><strong class="azul">{{ dadosExibidos?.abonos }} dias · {{ dadosExibidos?.pctAbonos }}%</strong></div>

        <div class="dossie-actions" *ngIf="perfil !== 'ALUNO'">
          <button class="btn-outline" (click)="verRelatorio.emit()">Ver relatório do aluno</button>
          <button class="btn-primary" (click)="entrarContato.emit()">Entrar em contato</button>
        </div>
      </div>
    </div>

    <div class="card-box mt-16">
      <div class="table-header-row">
        <h4>Acompanhamentos Recentemente</h4>
        <app-filter-bar
          [dropdowns]="filtrosTabela"
          (filtroChange)="onFiltroStatusChange($event)">
        </app-filter-bar>
      </div>

      <div class="table-wrap">
        <table class="onclass-table">
          <thead>
            <tr>
              <th>Administrador</th>
              <th>Motivo</th>
              <th>Data de Envio</th>
              <th>Horário</th>
              <th class="text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let j of justificativasPaginadas" class="row-clickable" (click)="abrirDetalhes(j)">
              <td>{{ j.administrador || 'Secretaria' }}</td>
              <td>{{ j.documento }}</td>
              <td>{{ j.data }}</td>
              <td>{{ j.horario || '-' }}</td>
              <td class="text-center">
                <app-status-badge [status]="j.situacao"></app-status-badge>
              </td>
            </tr>
            <tr *ngIf="justificativasPaginadas.length === 0">
              <td colspan="5" class="empty-cell">Nenhuma solicitação encontrada para este filtro.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="onclass-pagination" *ngIf="totalPaginas > 1">
        <button class="btn-pag-blue" (click)="paginaAnterior()" [disabled]="paginaAtual === 1">Anterior</button>
        <span class="pag-label">Página {{ paginaAtual }} de {{ totalPaginas }}</span>
        <button class="btn-pag-blue" (click)="proximaPagina()" [disabled]="paginaAtual === totalPaginas">Próxima</button>
      </div>
    </div>

    <!-- Modal Detalhes do Acompanhamento -->
    <div class="modal-backdrop" *ngIf="itemSelecionado" (click)="fecharDetalhes()">
      <div class="modal-card" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h4>Detalhes do Acompanhamento</h4>
          <button type="button" class="btn-close" (click)="fecharDetalhes()">X</button>
        </div>

        <div class="modal-info-box">
          <p><strong>Motivo:</strong> {{ itemSelecionado.documento }}</p>
          <p><strong>Período:</strong> {{ itemSelecionado.periodo || (itemSelecionado.data + ' até ' + itemSelecionado.data) }}</p>
          <p><strong>Descrição:</strong> {{ itemSelecionado.descricao || 'Justificativa registrada no sistema OnClass.' }}</p>
        </div>

        <h5 class="timeline-title">Andamento do Pedido</h5>
        <div class="timeline-list">
          <div class="timeline-item done">
            <span class="dot">✓</span>
            <div>
              <strong>Solicitação Enviada</strong>
              <small>{{ itemSelecionado.data }} às {{ itemSelecionado.horario || '00:00' }}</small>
            </div>
          </div>

          <div class="timeline-item done">
            <span class="dot">✓</span>
            <div>
              <strong>Análise da Secretaria / Professor</strong>
              <small>Avaliado por {{ itemSelecionado.administrador || 'Secretaria' }}</small>
            </div>
          </div>

          <div class="timeline-item active">
            <span class="dot">•</span>
            <div>
              <strong>Status Atual</strong>
              <div class="mt-4">
                <app-status-badge [status]="itemSelecionado.situacao"></app-status-badge>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dossie-head { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; flex-wrap: wrap; gap: 16px; }
    .dossie-head h3 { margin: 0 0 4px; color: #001e54; font-size: 1.25rem; }
    .dossie-head small { color: #64748b; line-height: 1.4; }
    .dossie-metrics { display: flex; gap: 24px; }
    .dossie-metrics div { display: flex; flex-direction: column; }
    .dossie-metrics span { font-size: 0.78rem; color: #64748b; }
    .dossie-metrics strong { font-size: 1.35rem; color: #001e54; }
    .dossie-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: start; }
    .card-box { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 22px; box-shadow: 0 2px 8px rgba(0, 30, 84, 0.04); }
    .mt-16 { margin-top: 18px; }
    .mt-4 { margin-top: 4px; }
    h4 { margin: 0; color: #0f172a; font-size: 1.05rem; font-weight: 700; }
    .table-header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }

    .table-wrap { overflow-x: auto; }
    .onclass-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 0.86rem; }
    .onclass-table thead th { background: #002366; color: #fff; font-weight: 600; text-align: left; padding: 12px 16px; }
    .onclass-table thead th:first-child { border-top-left-radius: 8px; border-bottom-left-radius: 8px; }
    .onclass-table thead th:last-child { border-top-right-radius: 8px; border-bottom-right-radius: 8px; }
    .onclass-table tbody td { padding: 14px 16px; border-bottom: 1px solid #f1f5f9; color: #002366; font-weight: 500; }
    .row-clickable { cursor: pointer; transition: background 0.15s; }
    .row-clickable:hover td { background: #eff6ff !important; }
    .text-center { text-align: center !important; }
    .empty-cell { text-align: center; color: #64748b !important; padding: 24px !important; }

    .onclass-pagination { display: flex; justify-content: flex-end; align-items: center; gap: 12px; margin-top: 18px; }
    .pag-label { font-size: 0.85rem; color: #334155; font-weight: 500; }
    .btn-pag-blue { background: #0066ff; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-size: 0.84rem; font-weight: 600; cursor: pointer; }
    .btn-pag-blue:disabled { background: #cbd5e1; cursor: not-allowed; }

    .alerta-destaque { background: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; padding: 14px; margin: 14px 0; color: #9a3412; }
    .alerta-destaque.ok { background: #ecfdf5; border-color: #a7f3d0; color: #15803d; }
    .alerta-destaque p { margin: 4px 0 0; font-size: 0.85rem; }
    .stat-row { display: flex; justify-content: space-between; padding: 11px 0; border-bottom: 1px solid #f1f5f9; font-size: 0.88rem; }
    .dossie-actions { display: flex; gap: 10px; margin-top: 18px; }
    .btn-primary { flex: 1; background: #001e54; color: #fff; border: none; padding: 10px 14px; border-radius: 8px; font-weight: 600; cursor: pointer; }
    .btn-outline { flex: 1; background: #fff; color: #001e54; border: 1px solid #cbd5e1; padding: 10px 14px; border-radius: 8px; font-weight: 600; cursor: pointer; }
    .verde { color: #15803d; } .vermelho { color: #dc2626; } .azul { color: #1d4ed8; }

    /* Estilos do Modal */
    .modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
    .modal-card { background: #fff; border-radius: 14px; width: 100%; max-width: 480px; padding: 22px 24px; box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2); }
    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
    .btn-close { background: none; border: none; font-size: 1.1rem; cursor: pointer; color: #64748b; }
    .modal-info-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; font-size: 0.85rem; color: #334155; }
    .modal-info-box p { margin: 6px 0; }
    .timeline-title { margin: 18px 0 12px; font-size: 0.9rem; color: #0f172a; }
    .timeline-list { display: flex; flex-direction: column; gap: 14px; }
    .timeline-item { display: flex; gap: 12px; align-items: flex-start; }
    .timeline-item .dot { width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 700; flex-shrink: 0; }
    .timeline-item.done .dot { background: #dcfce7; color: #15803d; }
    .timeline-item.active .dot { background: #0066ff; color: #fff; }
    .timeline-item strong { display: block; font-size: 0.86rem; color: #0f172a; }
    .timeline-item small { color: #64748b; font-size: 0.78rem; }
    @media (max-width: 900px) { .dossie-grid { grid-template-columns: 1fr; } }
  `]
})
export class DossieAlunoComponent implements OnChanges {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  @Input() perfil: 'SECRETARIA' | 'PROFESSOR' | 'ALUNO' = 'SECRETARIA';
  @Input() aluno: any;
  @Input() mesSelecionado = '2026-12';
  @Output() verRelatorio = new EventEmitter<void>();
  @Output() entrarContato = new EventEmitter<void>();
  @Output() mesAlterado = new EventEmitter<string>();

  dadosExibidos: any = null;
  paginaAtual = 1;
  itensPorPagina = 5;
  filtroStatus = '';
  mapaDiasStatus: Record<string, string> = {};
  itemSelecionado: any = null;

  filtrosTabela: FiltroDropdown[] = [
    {
      chave: 'status',
      label: 'Todos',
      valorSelecionado: '',
      opcoes: [
        { label: 'Todos', valor: '' },
        { label: 'Aprovada', valor: 'APROVADO' },
        { label: 'Rejeitada', valor: 'RECUSADO' },
        { label: 'Pendente', valor: 'PENDENTE' }
      ]
    }
  ];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['aluno'] && this.aluno) {
      this.dadosExibidos = this.aluno;
      this.paginaAtual = 1;
      this.montarMapaCalendario();
    } else if (changes['mesSelecionado']) {
      this.montarMapaCalendario();
    }
  }

  onCalendarioMesMudou(novoMes: string): void {
    this.mesSelecionado = novoMes;
    this.mesAlterado.emit(novoMes);

    const alunoId = this.dadosExibidos?.id || this.aluno?.id || localStorage.getItem('usuarioId');
    if (!alunoId) return;

    this.http
      .get<any>(`http://localhost:3000/frequencia/aluno/${alunoId}`, { params: { mes: novoMes } })
      .subscribe({
        next: (res) => {
          this.dadosExibidos = res;
          this.paginaAtual = 1;
          this.montarMapaCalendario();
          this.cdr.detectChanges();
        },
        error: () => {
          this.montarMapaCalendario();
          this.cdr.detectChanges();
        }
      });
  }

  abrirDetalhes(item: any): void { this.itemSelecionado = item; }
  fecharDetalhes(): void { this.itemSelecionado = null; }

  get primeiroDiaMes(): string { return `${this.mesSelecionado}-01`; }

  get ultimoDiaMes(): string {
    const [ano, mes] = this.mesSelecionado.split('-').map(Number);
    const ultimo = new Date(ano, mes, 0).getDate();
    return `${this.mesSelecionado}-${String(ultimo).padStart(2, '0')}`;
  }

  private montarMapaCalendario(): void {
    const mapa: Record<string, string> = {};
    for (const dia of this.dadosExibidos?.calendario || []) {
      const numFormatado = String(dia.numero).padStart(2, '0');
      const chave = dia.dataIso || `${this.mesSelecionado}-${numFormatado}`;
      if (dia.status) {
        mapa[chave] = dia.status;
      }
    }
    this.mapaDiasStatus = { ...mapa };
  }

  onFiltroStatusChange(evento: { chave: string; valor: string }): void {
    this.filtroStatus = evento.valor;
    this.paginaAtual = 1;
  }

  get justificativasFiltradas(): any[] {
    const lista = this.dadosExibidos?.justificativas || [];
    if (!this.filtroStatus) return lista;
    return lista.filter((j: any) => {
      const st = (j.situacao || '').toUpperCase();
      if (this.filtroStatus === 'APROVADO') return st.includes('APROVAD');
      if (this.filtroStatus === 'RECUSADO') return st.includes('RECUSAD') || st.includes('REJEITAD');
      return !st.includes('APROVAD') && !st.includes('RECUSAD') && !st.includes('REJEITAD');
    });
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.justificativasFiltradas.length / this.itensPorPagina));
  }

  get justificativasPaginadas(): any[] {
    const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
    return this.justificativasFiltradas.slice(inicio, inicio + this.itensPorPagina);
  }

  paginaAnterior(): void { if (this.paginaAtual > 1) this.paginaAtual--; }
  proximaPagina(): void { if (this.paginaAtual < this.totalPaginas) this.paginaAtual++; }
}