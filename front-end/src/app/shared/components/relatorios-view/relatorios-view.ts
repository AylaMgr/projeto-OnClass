import { Component, Input, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Sidebar } from '../sidebar/sidebar';
import { TopBarComponent } from '../top-bar/top-bar.component';
import { FrequenciaService } from '../../../features/notificacoes/services/frequencia.service';
import { RelatorioBotComponent } from '../relatorio-bot/relatorio-bot.component';
import { createIcons, ArrowLeft } from 'lucide';
@Component({
  selector: 'app-relatorios-view',
  standalone: true,
  imports: [CommonModule, FormsModule, Sidebar, TopBarComponent, RelatorioBotComponent],
  template: `
    <app-top-bar [titulo]="tituloPortal" [subtitulo]="subtituloPortal" [mostrarMenu]="true" (menuClick)="sidebarAberta = true"></app-top-bar>
    <app-sidebar [aberta]="sidebarAberta" [perfil]="perfil" (fechar)="sidebarAberta = false"></app-sidebar>

<main class="page-wrap">
  <div class="top-nav-bar" *ngIf="veioDoAcompanhamento || relatorioAluno">
    <button type="button" class="btn-voltar-chamada" (click)="voltar()">
       //!modelo de botao
       <svg xmlns="http://www.w3.org/2000/svg"
       width="22" height="22"
       viewBox="0 0 24 24"
       fill="none"
       stroke="currentColor"
       stroke-width="2"
       stroke-linecap="round"
       stroke-linejoin="round">
    <path d="M19 12H5"/>
    <path d="M12 19l-7-7 7-7"/>
  </svg>
      {{ veioDoAcompanhamento ? '' : '' }}
    </button>
  </div>

      <!-- Carregando -->
      <div class="loading-box" *ngIf="carregando">
        Carregando relatório de frequência...
      </div>

      <!-- MODO 1: Relatório Individual do Aluno (ex: Ayla Pessoa) -->
      <div class="relatorio-doc-card" *ngIf="!carregando && relatorioAluno">
        <div class="doc-header">
          <div>
            <span class="badge-doc">RELATÓRIO INDIVIDUAL DE FREQUÊNCIA</span>
            <h2>{{ relatorioAluno.nome }}</h2>
            <p>
              Matrícula: <strong>{{ relatorioAluno.matricula }}</strong> ·
              Turma: <strong>{{ relatorioAluno.turma }}</strong> ·
              Período: <strong>{{ mesSelecionado }}</strong>
            </p>
          </div>
          <button type="button" class="btn-pdf" (click)="imprimirPdf()">Baixar PDF</button>
        </div>

        <div class="doc-kpis">
          <div class="kpi">
            <span>Presenças</span>
            <strong class="verde">{{ relatorioAluno.presencas }} dias</strong>
          </div>
          <div class="kpi">
            <span>Faltas não justificadas</span>
            <strong class="vermelho">{{ relatorioAluno.faltas }} dias</strong>
          </div>
          <div class="kpi">
            <span>Abonos aprovados</span>
            <strong class="azul">{{ relatorioAluno.abonos }} dias</strong>
          </div>
          <div class="kpi">
            <span>Frequência no mês</span>
            <strong [class.vermelho]="relatorioAluno.frequencia < 70">{{ relatorioAluno.frequencia }}%</strong>
          </div>
        </div>

        <div class="alerta-status" [class.risco]="relatorioAluno.frequencia < 70">
          {{ relatorioAluno.alertaTexto }}
        </div>

        <h4>Histórico de Justificativas e Ocorrências</h4>
        <table class="doc-table">
          <thead>
            <tr>
              <th>Administrador</th>
              <th>Documento / Motivo</th>
              <th>Data</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let j of relatorioAluno.justificativas">
              <td>{{ j.administrador || 'Secretaria' }}</td>
              <td>{{ j.documento }}</td>
              <td>{{ j.data }}</td>
              <td><strong>{{ j.situacao }}</strong></td>
            </tr>
            <tr *ngIf="!relatorioAluno.justificativas?.length">
              <td colspan="4" class="empty-td">Nenhuma ocorrência registrada neste período.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- MODO 2: Relatório Geral da Turma (acessado pelo menu lateral "Relatório") -->
      <div class="relatorio-doc-card" *ngIf="!carregando && !relatorioAluno">
        <div class="doc-header">
          <div>
            <span class="badge-doc">CONSOLIDADO DE FREQUÊNCIA</span>
            <h2>Relatórios de Frequência</h2>
            <p>Selecione a turma e o período para gerar o consolidado mensal.</p>
          </div>
          <button type="button" class="btn-pdf" (click)="imprimirPdf()">Baixar relatório da turma</button>
        </div>

        <div class="filtros-row">
          <select [(ngModel)]="turmaSelecionada" (change)="carregarRelatorioTurma()">
            <option *ngFor="let t of turmas" [value]="t.id">{{ t.nome }}</option>
          </select>

          <select [(ngModel)]="mesSelecionado" (change)="carregarRelatorioTurma()">
            <option value="2026-11">Novembro de 2026</option>
            <option value="2026-10">Outubro de 2026</option>
            <option value="2026-09">Setembro de 2026</option>
          </select>
        </div>

        <div class="doc-kpis" *ngIf="resumoTurma">
          <div class="kpi"><span>Frequência Geral</span><strong>{{ resumoTurma.frequenciaGeral }}%</strong></div>
          <div class="kpi"><span>Presenças</span><strong class="verde">{{ resumoTurma.presencas }}</strong></div>
          <div class="kpi"><span>Faltas</span><strong class="vermelho">{{ resumoTurma.faltas }}</strong></div>
          <div class="kpi"><span>Alunos em Risco (< 70%)</span><strong class="vermelho">{{ resumoTurma.alunosEmRisco }}</strong></div>
        </div>

        <table class="doc-table">
          <thead>
  <tr>
    <th style="width: 48px; text-align: center;">#</th>
    <th>Aluno</th>
    <th>Matrícula</th>
    <th>Presenças</th>
    <th>Faltas</th>
    <th>Abonos</th>
    <th>Frequência</th>
    <th>Ação</th>
  </tr>
</thead>
<tbody>
  <tr *ngFor="let al of alunosTurmaPaginados; let i = index">
    <td style="text-align: center; color: #64748b; font-weight: 600;">
      {{ (paginaAtual - 1) * itensPorPagina + i + 1 }}
    </td>
    <td>{{ al.nome }}</td>
    <td>{{ al.matricula }}</td>
    <td>{{ al.presencas }}</td>
    <td>{{ al.faltas }}</td>
    <td>{{ al.abonos }}</td>
    <td>
      <strong [class.vermelho]="al.frequencia < 70">{{ al.frequencia }}%</strong>
    </td>
    <td>
      <button type="button" class="btn-link" (click)="abrirRelatorioIndividual(al.id)">
        Ver relatório
      </button>
    </td>
  </tr>
</tbody>
        </table>
        <div class="paginacao-bar" *ngIf="alunosTurma.length > itensPorPagina">
  <span>
    Mostrando {{ (paginaAtual - 1) * itensPorPagina + 1 }}–{{
      paginaAtual * itensPorPagina > alunosTurma.length ? alunosTurma.length : paginaAtual * itensPorPagina
    }} de {{ alunosTurma.length }} alunos
  </span>
  <div class="pag-btns">
    <button type="button" (click)="mudarPagina(-1)" [disabled]="paginaAtual === 1">← Anterior</button>
    <span>Página {{ paginaAtual }} de {{ totalPaginas }}</span>
    <button type="button" (click)="mudarPagina(1)" [disabled]="paginaAtual === totalPaginas">Próxima →</button>
  </div>
</div>
      </div>

      <app-relatorio-bot
  *ngIf="perfil === 'SECRETARIA'"
  [nomeTurma]="nomeTurmaAtual"
  [mesReferencia]="mesSelecionado"
  [alunos]="alunosTurma"
  [resumo]="resumoTurma">
</app-relatorio-bot>

    </main>
  `,
  styles: [`
    .page-wrap { margin-left: 240px; padding: 88px 32px 40px; min-height: 100vh; background: #f8fafc; }
    .top-nav-bar { margin-bottom: 16px; }
    .btn-voltar-chamada { background: #1E40AF;
    color: white;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border: none;
    border-radius: 10px;
  cursor: pointer; }
    .btn-voltar-chamada:hover { background: #f1f5f9; }
    .loading-box { background: #fff; border-radius: 12px; padding: 32px; text-align: center; color: #64748b; }
    .relatorio-doc-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 24px; box-shadow: 0 2px 8px rgba(0, 30, 84, 0.04); }
    .doc-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
    .badge-doc { font-size: 0.72rem; font-weight: 700; color: #0066ff; letter-spacing: 0.5px; }
    .doc-header h2 { margin: 4px 0; color: #001e54; font-size: 1.35rem; }
    .doc-header p { margin: 0; color: #64748b; font-size: 0.86rem; }
    .btn-pdf { background: #0066ff; color: #fff; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; cursor: pointer; }
    .filtros-row { display: flex; gap: 12px; margin-bottom: 20px; }
    .filtros-row select { padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.88rem; color: #0f172a; }
    .doc-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 22px; }
    .kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; display: flex; flex-direction: column; }
    .kpi span { font-size: 0.78rem; color: #64748b; }
    .kpi strong { font-size: 1.4rem; color: #001e54; margin-top: 4px; }
    .alerta-status { background: #ecfdf5; border: 1px solid #a7f3d0; color: #15803d; padding: 12px 16px; border-radius: 8px; font-size: 0.88rem; font-weight: 600; margin-bottom: 20px; }
    .alerta-status.risco { background: #fef2f2; border-color: #fecaca; color: #dc2626; }
    h4 { color: #001e54; margin: 0 0 12px; }
    .doc-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
    .doc-table th { background: #001e54; color: #fff; text-align: left; padding: 11px 14px; }
    .doc-table td { padding: 11px 14px; border-bottom: 1px solid #f1f5f9; color: #334155; }
    .empty-td { text-align: center; color: #64748b; padding: 20px; }
    .btn-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 24px;
  background: #1E40AF;
  color: #fff;
  border: none;
  border-radius: 50px;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-link:hover {
  background: #1E3A8A;
  transform: translateY(-1px);
}
    .verde { color: #15803d; } .vermelho { color: #dc2626; } .azul { color: #1d4ed8; }
    @media (max-width: 900px) { .page-wrap { margin-left: 0; padding: 80px 16px 24px; } .doc-kpis { grid-template-columns: repeat(2, 1fr); } }
    .paginacao-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
  font-size: 0.84rem;
  color: #475569;
  flex-wrap: wrap;
  gap: 10px;
}
.pag-btns { display: flex; align-items: center; gap: 10px; }
.pag-btns button {
  background: #fff;
  border: 1px solid #cbd5e1;
  color: #001e54;
  padding: 6px 12px;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
}
.pag-btns button:disabled { opacity: 0.45; cursor: not-allowed; }
.pag-btns button:not(:disabled):hover { background: #e2e8f0; }
  `]
})
export class RelatoriosViewComponent implements OnInit {
  @Input() perfil: 'SECRETARIA' | 'PROFESSOR' | 'ALUNO' = 'SECRETARIA';
  sidebarAberta = false;
  paginaAtual = 1;
  itensPorPagina =10;
  carregando = false;
  relatorioAluno: any = null;
  mesSelecionado = '2026-11';
  veioDoAcompanhamento = false;

  turmas: any[] = [];
  turmaSelecionada = '';
  alunosTurma: any[] = [];
  resumoTurma: any = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private frequenciaService: FrequenciaService,
    private cdr: ChangeDetectorRef
  ) {}

  get tituloPortal(): string {
    return this.perfil === 'SECRETARIA' ? 'Portal da Secretaria' : 'Portal do Docente';
  }

get totalPaginas(): number {
  return Math.max(1, Math.ceil(this.alunosTurma.length / this.itensPorPagina));
}

get alunosTurmaPaginados(): any[] {
  const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
  return this.alunosTurma.slice(inicio, inicio + this.itensPorPagina);
}

get nomeTurmaAtual(): string {
  const t = this.turmas.find((item) => String(item.id) === String(this.turmaSelecionada));
  return t ? (t.nome || t.titulo || `Turma ${t.id}`) : 'Todas as turmas';
}

get subtituloPortal(): string {
    return this.perfil === 'SECRETARIA' ? 'Portal da Secretaria' : this.perfil === 'PROFESSOR' ? 'Portal dos Docentes' : 'Portal do Estudante';
  }

mudarPagina(delta: number): void {
  const nova = this.paginaAtual + delta;
  if (nova >= 1 && nova <= this.totalPaginas) {
    this.paginaAtual = nova;
  }
}

  ngOnInit(): void {
    // Detecta o perfil pela URL caso não tenha sido passado via @Input
    if (this.router.url.includes('/professor')) {
      this.perfil = 'PROFESSOR';
    } else if (this.router.url.includes('/secretaria')) {
      this.perfil = 'SECRETARIA';
    }

    this.route.queryParams.subscribe((params) => {
      const alunoId = params['alunoId'];
      this.mesSelecionado = params['mes'] || '2026-11';
      this.veioDoAcompanhamento = params['origem'] === 'acompanhamento';

      if (alunoId) {
        this.carregando = true;
        this.frequenciaService.buscarDossieAluno(alunoId, this.mesSelecionado).subscribe({
          next: (dados) => {
            this.relatorioAluno = dados;
            this.carregando = false;
            this.cdr.detectChanges();
          },
          error: () => {
            this.carregando = false;
            this.cdr.detectChanges();
          }
        });
      } else {
        this.relatorioAluno = null;
        this.inicializarTurmas();
      }
    });
  }

  private inicializarTurmas(): void {
    this.carregando = true;
    const perfilFiltro = this.perfil === 'PROFESSOR' ? 'PROFESSOR' : 'SECRETARIA';
      this.frequenciaService.listarTurmas(perfilFiltro).subscribe({
      next: (lista) => {
        this.turmas = lista || [];
        if (this.turmas.length > 0 && !this.turmaSelecionada) {
          this.turmaSelecionada = this.turmas[0].id;
        }
        this.carregarRelatorioTurma();
      },
      error: () => {
        this.carregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  carregarRelatorioTurma(): void {
    if (!this.turmaSelecionada) {
      this.carregando = false;
      return;
    }
    this.carregando = true;
    this.frequenciaService.buscarFrequenciaTurma(this.turmaSelecionada, this.mesSelecionado).subscribe({
      next: (res) => {
        this.alunosTurma = res.alunos || [];
        this.resumoTurma = res.resumo || null;
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.carregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  abrirRelatorioIndividual(alunoId: string): void {
    const base = this.perfil === 'SECRETARIA' ? '/secretaria' : '/professor';
    this.router.navigate([`${base}/relatorios`], {
      queryParams: { alunoId, mes: this.mesSelecionado }
    });
  }

  voltar(): void {
  const base = this.perfil === 'SECRETARIA' ? '/secretaria' : '/professor';
  if (this.veioDoAcompanhamento) {
    this.router.navigate([`${base}/acompanhamento`]);
  } else {
    this.router.navigate([`${base}/relatorios`]);
  }
}

  imprimirPdf(): void {
    window.print();
  }

  //! modelo de seta
 ngAfterViewInit() {
  if (typeof document !== 'undefined') {
    createIcons({
      icons: { ArrowLeft }
    });
  }
}
}