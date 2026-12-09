import { Component, Input, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TopBarComponent } from '../top-bar/top-bar.component';
import { Sidebar } from '../sidebar/sidebar';
import { KpiCardsComponent, KpiItem } from '../kpi-cards/kpi-cards';
import { AlertCardComponent } from '../alert-card/alert-card';
import { ActionModalComponent } from '../action-modal/action-modal';
import { DossieAlunoComponent } from '../dossie-aluno/dossie-aluno';
import { FrequenciaService } from '../../../features/notificacoes/services/frequencia.service';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-acompanhamento-view',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TopBarComponent, Sidebar,
    KpiCardsComponent, AlertCardComponent, ActionModalComponent, DossieAlunoComponent
  ],
  template: `
    <app-top-bar [titulo]="tituloPortal" [subtitulo]="subtituloPortal" [mostrarMenu]="true" (menuClick)="sidebarAberta = true"></app-top-bar>
    <app-sidebar [aberta]="sidebarAberta" [perfil]="perfil" (fechar)="sidebarAberta = false"></app-sidebar>

    <main class="page-wrap">
      <div class="page-top">
        <div>
          <h2>{{ visao === 'turma' ? 'Acompanhamento de frequência' : 'Dossiê do aluno' }}</h2>
          <p>{{ perfil === 'ALUNO' ? 'Acompanhe sua presença mensal, justificativas e calendário.' : 'Consulte a chamada, acompanhe ausências e antecipe o cuidado com cada aluno.' }}</p>
        </div>
        <button *ngIf="visao === 'dossie' && perfil !== 'ALUNO'" class="btn-outline" (click)="voltarParaTurma()">← Voltar à turma</button>
      <span *ngIf="visao === 'turma'" class="mes-pill">{{ mesLabel }}</span>
    </div>

    <div class="filter-card" *ngIf="perfil !== 'ALUNO'">
      <div class="field">
        <label>{{ perfil === 'SECRETARIA' ? 'Aluno ou professor' : 'Buscar aluno da turma' }}</label>
        <input
          type="text"
          [(ngModel)]="busca"
          (keyup.enter)="filtrar()"
          [placeholder]="perfil === 'SECRETARIA' ? 'Buscar por aluno ou professor' : 'Nome do aluno'">
      </div>
      <div class="field">
        <label>Turma</label>
        <select [(ngModel)]="turmaSelecionada" (change)="filtrar()">
          <option *ngFor="let t of turmasDisponiveis" [value]="t.id">{{ t.nome }}</option>
        </select>
      </div>
      <div class="field">
        <label>Mês</label>
        <select [(ngModel)]="mesSelecionado" (change)="onMesChange()">
          <option value="2026-12">Dezembro de 2026</option>
          <option value="2026-11">Novembro de 2026</option>
          <option value="2026-10">Outubro de 2026</option>
        </select>
      </div>
      <button type="button" class="btn-primary" (click)="filtrar()">Buscar</button>
    </div>

      <p class="loading-msg" *ngIf="carregando">Carregando dados de frequência...</p>

      <ng-container *ngIf="!carregando && visao === 'turma' && perfil !== 'ALUNO'">
        <app-kpi-cards [items]="kpisTurma"></app-kpi-cards>

        <div class="card-box">
          <div class="table-header">
            <div>
              <h3>Chamada · {{ nomeTurmaAtual }}</h3>
              <small>{{ professoraTurma }} · {{ alunosFiltrados.length }} alunos · {{ diasLetivos.length }} dias letivos no período</small>
            </div>
            <div class="seg-btns">
             <button type="button" class="active" (click)="visao = 'turma'">Visão geral da turma</button>
              <button type="button" (click)="abrirDossie(alunoSelecionado || alunosFiltrados[0]?.id)" [disabled]="alunosFiltrados.length === 0">
              Dossiê do aluno
              </button>
            </div>
          </div>

          <div class="table-scroll" *ngIf="alunosFiltrados.length > 0; else semAlunos">
            <table class="chamada-table">
              <thead>
  <tr>
    <th style="width: 48px; text-align: center;">#</th>
    <th class="nome-col">Aluno</th>
    <th *ngFor="let d of diasLetivos">{{ d }}</th>
    <th>Frequência</th>
  </tr>
</thead>
<tbody>
  <tr *ngFor="let a of alunosPaginados; let i = index"
      [class.row-selected]="alunoSelecionado === a.id"
      style="cursor: pointer;"
      (click)="abrirDossie(a.id)">
    <td style="text-align: center; color: #64748b; font-weight: 600;">
      {{ (paginaAtual - 1) * itensPorPagina + i + 1 }}
    </td>
    <td class="nome-col">{{ a.nome }}</td>
    <td *ngFor="let st of a.dias"><span class="tag-st" [ngClass]="st">{{ st }}</span></td>
    <td>
      <strong [class.vermelho]="a.frequencia < 70">{{ a.frequencia }}%</strong>
      <small class="vermelho" *ngIf="a.frequencia < 70"> · Em risco</small>
    </td>
  </tr>
</tbody>
            </table>
            <div class="paginacao-bar" *ngIf="alunosFiltrados.length > itensPorPagina">
  <span>
    Mostrando {{ (paginaAtual - 1) * itensPorPagina + 1 }}–{{
      paginaAtual * itensPorPagina > alunosFiltrados.length ? alunosFiltrados.length : paginaAtual * itensPorPagina
    }} de {{ alunosFiltrados.length }} alunos
  </span>
  <div class="pag-btns">
    <button type="button" (click)="mudarPagina(-1)" [disabled]="paginaAtual === 1">← Anterior</button>
    <span>Página {{ paginaAtual }} de {{ totalPaginas }}</span>
    <button type="button" (click)="mudarPagina(1)" [disabled]="paginaAtual === totalPaginas">Próxima →</button>
  </div>
</div>
          </div>

          <ng-template #semAlunos>
            <p class="empty-msg">Nenhum registro encontrado para os filtros selecionados.</p>
          </ng-template>

          <div class="table-foot" *ngIf="alunosFiltrados.length > 0">
            <small>P Presença · A Abono / falta justificada · F Falta · R Falta (justificativa recusada)</small>
            <a *ngIf="alunoSelecionado" (click)="abrirDossie(alunoSelecionado)">
              Selecione {{ alunoSelecionado }} para ver o dossiê →
            </a>
          </div>
        </div>

        <ng-container *ngIf="perfil === 'SECRETARIA'">
          <!-- Seção Avisos da secretaria / docente -->
      <h3 class="sec-subtitle">
        {{ perfil === 'SECRETARIA' ? 'Avisos da secretaria - ' + (turmaSelecionada === 'TODAS' ? 'Toda a escola' : turmaSelecionada) : 'Avisos da turma' }}
      </h3>

      <div class="alerts-grid">
        <!-- Card 1: Ver relatório da turma e Notificar faltosos -->
       <app-alert-card
          tipo="info"
          titulo="Consolidado da turma"
          [descricao]="'Frequência média de ' + frequenciaMediaTurma + '% no período selecionado. Gere o documento oficial ou envie lembrete coletivo.'"
          btnPrimario="Ver relatório da turma"
          btnSecundario="Notificar demais faltosos"
          (acaoPrimaria)="irParaRelatorioTurma()"
          (acaoSecundaria)="modalNotificar = true">
        </app-alert-card>

        <!-- Card 2: Ver alunos em risco e Entrar em contato -->
        <app-alert-card
          tipo="warning"
          titulo="Alerta preventivo"
          [descricao]="alunosEmRiscoCount + ' aluno(s) com menos de 70% de presença mensal ou faltas consecutivas. Prioritize o acompanhamento.'"
          [btnPrimario]="apenasEmRisco ? 'Mostrar todos os alunos' : 'Ver alunos em risco'"
          btnSecundario="Entrar em contato"
          (acaoPrimaria)="alternarFiltroRisco()"
          (acaoSecundaria)="modalContato = true">
       </app-alert-card>
      </div>
    </ng-container>
  </ng-container>

 <app-dossie-aluno
  *ngIf="!carregando && (visao === 'dossie' || perfil === 'ALUNO') && dossieAtual"
  [perfil]="perfil"
  [aluno]="dossieAtual"
  [mesSelecionado]="mesSelecionado"
  (mesAlterado)="onMesCalendarioChange($event)"
  (verRelatorio)="irParaRelatorioAluno()"
  (entrarContato)="modalContato = true">
</app-dossie-aluno>
</main>

    <app-action-modal
      [aberto]="modalNotificar"
      titulo="Notificar demais faltosos"
      subtitulo="Padrão coletivo identificado na chamada"
      destaque="Envio de aviso preventivo aos responsáveis dos alunos ausentes."
      [mostrarMensagem]="true"
      labelCampo="Destinatários: responsáveis pelos faltosos de hoje."
      mensagem="Olá! Identificamos uma ausência na chamada de hoje. Informe o motivo à secretaria para que possamos acompanhar."
      notaRodape="Aviso registrado no histórico da secretaria."
      textoConfirmar="Enviar notificação"
      (fechar)="modalNotificar = false"
      (confirmar)="modalNotificar = false">
    </app-action-modal>

    <app-action-modal
      [aberto]="modalContato"
      titulo="Contato preventivo"
      [subtitulo]="alunoSelecionado?.nome || 'Estudante em acompanhamento'"
      [mostrarMensagem]="true"
      labelCampo="Canal: mensagem ao responsável cadastrado"
      mensagem="Olá! Gostaríamos de conversar sobre a frequência do(a) estudante neste mês. Entre em contato com a secretaria para combinarmos o acompanhamento."
      notaRodape="Priorize uma abordagem acolhedora e registre o retorno."
      textoConfirmar="Enviar mensagem"
      (fechar)="modalContato = false"
      (confirmar)="enviarAvisoAluno('INDIVIDUAL')">
    </app-action-modal>
  `,
  styles: [`
    .page-wrap { max-width: 1320px; margin: 0 auto; padding: 24px; }
    .page-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
    .page-top h2 { margin: 0; color: #001e54; font-size: 1.5rem; }
    .page-top p { margin: 4px 0 0; color: #64748b; font-size: 0.88rem; }
    .mes-pill { background: #e2e8f0; color: #001e54; padding: 6px 14px; border-radius: 999px; font-size: 0.82rem; font-weight: 600; }
    .filter-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; display: grid; grid-template-columns: 1.5fr 1fr 1fr auto; gap: 12px; align-items: end; margin-bottom: 20px; }
    .field { display: flex; flex-direction: column; gap: 5px; }
    .field label { font-size: 0.78rem; font-weight: 600; color: #475569; }
    .field input, .field select { height: 40px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 0 12px; font-size: 0.88rem; }
    .btn-primary { height: 40px; padding: 0 22px; background: #001e54; color: #fff; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; }
    .btn-outline { background: #fff; border: 1px solid #cbd5e1; padding: 8px 14px; border-radius: 8px; font-weight: 600; cursor: pointer; }
    .card-box { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 20px; }
    .table-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 12px; }
    .table-header h3 { margin: 0; color: #001e54; }
    .seg-btns { display: flex; gap: 8px; }
    .seg-btns button { padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer; font-size: 0.82rem; }
    .seg-btns button.active { background: #001e54; color: #fff; border-color: #001e54; }
    .table-scroll { overflow-x: auto; }
    .chamada-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
    .chamada-table th { background: #f8fafc; color: #64748b; padding: 10px 6px; text-align: center; }
    .chamada-table th:first-child, .nome-col { text-align: left; padding-left: 12px; white-space: nowrap; font-weight: 600; }
    .chamada-table td { padding: 9px 4px; text-align: center; border-top: 1px solid #f1f5f9; cursor: pointer; }
    .row-selected { background: #eff6ff; }
    .tag-st { display: inline-block; width: 22px; height: 22px; line-height: 22px; border-radius: 6px; font-weight: 700; font-size: 0.72rem; }
    .tag-st.P { background: #ecfdf5; color: #15803d; }
    .tag-st.A { background: #eff6ff; color: #1d4ed8; }
    .tag-st.F { background: #fef2f2; color: #dc2626; }
    .tag-st.R { background: #fee2e2; color: #991b1b; border: 1px solid #dc2626; }
    .table-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; color: #64748b; font-size: 0.8rem; }
    .table-foot a { color: #1d4ed8; font-weight: 600; cursor: pointer; }
    .sec-title { margin: 24px 0 12px; color: #001e54; font-size: 1.05rem; }
    .avisos-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .vermelho { color: #dc2626; }
    .sec-subtitle { margin: 24px 0 12px; color: #001e54; font-size: 1.05rem; font-weight: 700; }
    .alerts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    @media (max-width: 900px) { .alerts-grid { grid-template-columns: 1fr; } }
    .loading-msg, .empty-msg { padding: 24px; text-align: center; color: #64748b; font-size: 0.9rem; }
    @media (max-width: 900px) { .filter-card, .avisos-grid { grid-template-columns: 1fr; } }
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
export class AcompanhamentoViewComponent implements OnInit {
  @Input() perfil: 'SECRETARIA' | 'PROFESSOR' | 'ALUNO' = 'SECRETARIA';
  paginaAtual = 1;
  itensPorPagina = 10;
  sidebarAberta = false;
  visao: 'turma' | 'dossie' = 'turma';
  carregando = false;
  apenasEmRisco = false;


  busca = '';
  turmasDisponiveis: any[] = [];
  turmaSelecionada: any = null;
  mesSelecionado = '2026-12';
  professoraTurma = '';
  alunosEmRiscoCount = 0;

  modalNotificar = false;
  modalContato = false;

  diasLetivos: string[] = [];
  kpisTurma: KpiItem[] = [];
  alunos: any[] = [];
  alunoSelecionado: any = null;
  dossieAtual: any = null;

constructor(
    private router: Router,
    private frequenciaService: FrequenciaService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
  ) {}

  
  enviarAvisoAluno(tipo: 'INDIVIDUAL' | 'COLETIVO'): void {
  const alvoId = this.dossieAtual?.id || this.alunoSelecionado || this.alunosFiltrados[0]?.id;
  const mensagem = tipo === 'INDIVIDUAL'
    ? 'Aviso preventivo: sua frequência mensal está abaixo de 70%. Procure a secretaria ou envie suas justificativas.'
    : 'Lembrete coletivo: verifique suas faltas registradas no período e anexe atestados pendentes.';

  this.frequenciaService.enviarNotificacaoAviso({
    alunoId: tipo === 'INDIVIDUAL' ? alvoId : null,
    turma: this.turmaSelecionada,
    titulo: tipo === 'INDIVIDUAL' ? 'Contato preventivo - Frequência' : 'Aviso da Secretaria',
    mensagem,
    tipo
  }).subscribe({
    next: () => {
      this.modalContato = false;
      this.modalNotificar = false;
      this.cdr.detectChanges();
    },
    error: () => {
      this.modalContato = false;
      this.modalNotificar = false;
      this.cdr.detectChanges();
    }
  });
}

  onMesCalendarioChange(novoMes: string): void {
    this.mesSelecionado = novoMes;
    this.cdr.detectChanges();
  }

  ngOnInit(): void {
    const usuarioLogado = this.obterUsuarioLogado();

  if (this.perfil === 'ALUNO') {
      this.visao = 'dossie';
      const alunoId = usuarioLogado.alunoId || usuarioLogado.id || usuarioLogado.sub || usuarioLogado.userId || usuarioLogado.matricula;
      console.log('Dados descodificados do token:', usuarioLogado);
      if (alunoId) {
        this.carregarDossie(alunoId);
      }
    } else {
      this.carregando = true;
      const profId = usuarioLogado.sub || usuarioLogado.userId || usuarioLogado.id || '';
      this.frequenciaService.listarTurmas(this.perfil, profId).subscribe({
        next: (turmas) => {
          this.turmasDisponiveis = turmas || [];
          if (this.turmasDisponiveis.length > 0) {
            this.turmaSelecionada = this.turmasDisponiveis[0].id;
            this.filtrar();
          } else {
            this.carregando = false;
            this.cdr.detectChanges();
          }
        },
        error: () => {
          this.carregando = false;
          this.cdr.detectChanges();
        }
      });
    }
  }

  private obterUsuarioLogado(): any {
    try {
      const token = localStorage.getItem('auth_token');
      if (!token) return {};

      // Descodifica a segunda parte (payload) do JWT
      const payloadBase64 = token.split('.')[1];
      const payloadJson = atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(payloadJson);
    } catch {
      return {};
    }
  }

  get tituloPortal(): string {
    return this.perfil === 'SECRETARIA' ? 'Olá, Secretaria' : this.perfil === 'PROFESSOR' ? 'Olá, Professor' : 'Olá, Aluno';
  }

  get subtituloPortal(): string {
    return this.perfil === 'SECRETARIA' ? 'Portal da Secretaria' : this.perfil === 'PROFESSOR' ? 'Portal dos Docentes' : 'Portal do Estudante';
  }

  get mesLabel(): string {
    if (this.mesSelecionado === '2026-12') return 'Dezembro de 2026';
    if (this.mesSelecionado === '2026-10') return 'Outubro de 2026';
    return 'Novembro de 2026';
  }

  get nomeTurmaAtual(): string {
    const t = this.turmasDisponiveis.find(item => String(item.id) === String(this.turmaSelecionada));
    return t ? t.nome : '';
  }

  get alunosFiltrados(): any[] {
  if (!this.apenasEmRisco) return this.alunos;
  return this.alunos.filter(a => a.frequencia < 70);
}

get frequenciaMediaTurma(): number {
    if (!this.alunos || this.alunos.length === 0) return 0;
    const soma = this.alunos.reduce((acc, a) => acc + (a.frequencia || 0), 0);
    return Math.round(soma / this.alunos.length);
  }

  get totalPaginas(): number {
  return Math.max(1, Math.ceil(this.alunosFiltrados.length / this.itensPorPagina));
}

get alunosPaginados(): any[] {
  const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
  return this.alunosFiltrados.slice(inicio, inicio + this.itensPorPagina);
}


get nomeAlunoSelecionado(): string {
    const encontrado = this.alunos.find((a) => String(a.id) === String(this.alunoSelecionado));
    return encontrado?.nome ? encontrado.nome.split(' ')[0] : 'o aluno';
  }

mudarPagina(delta: number): void {
  const nova = this.paginaAtual + delta;
  if (nova >= 1 && nova <= this.totalPaginas) {
    this.paginaAtual = nova;
  }
}

  onMesChange(): void {
    const alunoIdAtual = this.dossieAtual?.id || (typeof this.alunoSelecionado === 'string' ? this.alunoSelecionado : this.alunoSelecionado?.id);
    if (this.visao === 'dossie' && alunoIdAtual) {
      this.carregarDossie(alunoIdAtual);
    } else {
      this.filtrar();
    }
  }

  voltarParaTurma(): void {
    this.visao = 'turma';
    this.dossieAtual = null;
    this.cdr.detectChanges();
    if (this.alunos.length === 0) {
      this.filtrar();
    }
  }

  filtrar(): void {
    if (!this.turmaSelecionada) return;
    this.visao = 'turma';
    this.paginaAtual = 1;
    this.carregando = true;
    this.cdr.detectChanges();

    this.frequenciaService.buscarFrequenciaTurma(this.turmaSelecionada, this.mesSelecionado, this.busca).subscribe({
      next: (res) => {
        this.diasLetivos = res.diasLetivos || [];
        this.alunos = res.alunos || [];
        this.professoraTurma = res.professora || 'Docente responsável';
        this.alunoSelecionado = this.alunos[0]?.id || null;

        const r = res.resumo || {};
        this.alunosEmRiscoCount = r.alunosEmRisco ?? 0;

        this.kpisTurma = [
          { titulo: 'Frequência geral', valor: `${r.frequenciaGeral ?? 0}%`, subtitulo: `${r.presences ?? 0} presenças em ${r.totalRegistros ?? 0} registros`, cor: 'azul' },
          { titulo: 'Faltas justificadas', valor: `${r.pctAbonos ?? 0}%`, subtitulo: `${r.abonos ?? 0} abonos aprovados no período`, cor: 'verde' },
          { titulo: 'Faltas não justificadas', valor: `${r.pctFaltas ?? 0}%`, subtitulo: `${r.faltas ?? 0} faltas sem justificativa`, cor: 'laranja' },
          { titulo: 'Alunos em risco', valor: `${this.alunosEmRiscoCount} alunos`, subtitulo: 'Presença mensal abaixo de 70%', cor: 'vermelho' },
        ];
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.carregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  alternarFiltroRisco(): void {
  this.apenasEmRisco = !this.apenasEmRisco;
  this.cdr.detectChanges();
}

abrirDossie(alunoId?: string): void {
    const id = alunoId || this.alunoSelecionado || this.alunosFiltrados[0]?.id;
    if (!id) return;
    this.alunoSelecionado = id;
    this.visao = 'dossie';
    this.carregarDossie(id);
  }

  carregarDossie(alunoId: string): void {
    this.carregando = true;
    this.cdr.detectChanges();
    this.frequenciaService.buscarDossieAluno(alunoId, this.mesSelecionado).subscribe({
      next: (dados) => {
        this.dossieAtual = dados;
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.carregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  irParaRelatorioAluno(): void {
  const base = this.perfil === 'SECRETARIA' ? '/secretaria' : '/professor';
  this.router.navigate([`${base}/relatorios`], {
    queryParams: {
      alunoId: this.dossieAtual?.id || this.alunoSelecionado,
      mes: this.mesSelecionado,
      origem: 'acompanhamento'
    }
  });
}

irParaRelatorioTurma(): void {
    const base = this.perfil === 'SECRETARIA' ? '/secretaria' : '/professor';
    this.router.navigate([`${base}/relatorios`], {
      queryParams: {
        turma: this.turmaSelecionada,
        mes: this.mesSelecionado,
        origem: 'acompanhamento'
      }
    });
  }
}