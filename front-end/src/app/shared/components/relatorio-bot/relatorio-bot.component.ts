import { Component, Input, OnChanges, SimpleChanges, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  AlignmentType,
  BorderStyle,
} from 'docx';
import { jsPDF } from 'jspdf';
import { AuthService } from '../../../core/services/auth.service';

interface AcaoDownload {
  rotulo: string;
  formato: 'pdf' | 'docx';
  apenasDescritivo: boolean;
  nomeBase: string;
  alunoAlvo?: any;
}

interface MensagemBot {
  autor: 'bot' | 'user';
  texto: string;
  hora: string;
  acoes?: AcaoDownload[];
}

@Component({
  selector: 'app-relatorio-bot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <button type="button" class="bot-fab" (click)="abrirFechar()" title="Assistente de Relatórios">
      <span>
        <img src="roboChat.png" alt="Robo Chat" width="24" height="24" />
      </span>
      <span class="fab-label" *ngIf="!aberto">Assistente de Relatórios</span>
    </button>

    <div class="bot-window" *ngIf="aberto">
      <div class="bot-header">
        <div class="bot-title">
          <span class="bot-avatar">
            <img src="roboChat.png" alt="Robo Chat" width="24" height="24" />
          </span>
          <div>
            <strong>Assistente OnClass</strong>
            <small>Filtro: {{ nomeTurma }} ({{ alunos.length }} alunos)</small>
          </div>
        </div>
        <button type="button" class="bot-close" (click)="aberto = false">×</button>
      </div>

      <div class="bot-chips">
        <button type="button" (click)="usarSugestao('Quantos alunos faltaram por sintomas gripais ou atestado médico?')">
          🩺 Motivos de falta
        </button>
        <button type="button" (click)="usarSugestao('Quais alunos estão em risco de reprovação por falta?')">
          ⚠️ Alunos em risco
        </button>
        <button type="button" (click)="usarSugestao('Quero um relatório descritivo em PDF da situação geral dessa turma')">
          📄 Descritivo PDF
        </button>
        <button type="button" (click)="usarSugestao('Quero a tabela da turma em Word')">
          📊 Tabela Word
        </button>
      </div>

      <div class="bot-messages">
        <div *ngFor="let m of mensagens" class="msg-row" [class.user]="m.autor === 'user'">
          <div class="msg-bubble">
            <div class="msg-text" [innerHTML]="m.texto"></div>

            <div class="download-actions" *ngIf="m.acoes && m.acoes.length > 0">
              <button
                *ngFor="let acao of m.acoes"
                type="button"
                [class]="acao.formato === 'pdf' ? 'btn-download-pdf' : 'btn-download-word'"
                (click)="executarDownload(acao)">
                {{ acao.rotulo }}
              </button>
            </div>

            <span class="msg-time">{{ m.hora }}</span>
          </div>
        </div>
      </div>

      <form class="bot-input-area" (ngSubmit)="enviarMensagem()">
        <input
          type="text"
          [(ngModel)]="entrada"
          name="entrada"
          placeholder="Ex: Relatório da matrícula 20260001 ou faltas por gripe..."
          autocomplete="off" />
        <button type="submit" [disabled]="!entrada.trim()">Enviar</button>
      </form>
    </div>
  `,
  styles: [`
    .bot-fab {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 1050;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 12px 18px;
      border: none;
      border-radius: 999px;
      background: #001e54;
      color: #ffffff;
      font-weight: 600;
      font-size: 13.5px;
      box-shadow: 0 10px 25px rgba(0, 30, 84, 0.28);
      cursor: pointer;
    }
    .bot-window {
      position: fixed;
      right: 24px;
      bottom: 84px;
      width: 390px;
      max-width: calc(100vw - 32px);
      height: 540px;
      max-height: calc(100vh - 110px);
      background: #ffffff;
      border: 1px solid #dbe3ef;
      border-radius: 16px;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.18);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      z-index: 1050;
    }
    .bot-header {
      background: #001e54;
      color: #ffffff;
      padding: 12px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .bot-title {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .bot-title strong {
      display: block;
      font-size: 14px;
    }
    .bot-title small {
      display: block;
      font-size: 11.5px;
      opacity: 0.85;
    }
    .bot-close {
      background: transparent;
      border: none;
      color: #ffffff;
      font-size: 22px;
      cursor: pointer;
      line-height: 1;
    }
    .bot-chips {
      padding: 8px 12px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      gap: 6px;
      overflow-x: auto;
      flex-shrink: 0;
    }
    .bot-chips button {
      white-space: nowrap;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #1e293b;
      border-radius: 999px;
      padding: 5px 10px;
      font-size: 11.5px;
      font-weight: 500;
      cursor: pointer;
    }
    .bot-chips button:hover {
      border-color: #2563eb;
      color: #2563eb;
    }
    .bot-messages {
      flex: 1;
      padding: 14px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: #f1f5f9;
    }
    .msg-row {
      display: flex;
      justify-content: flex-start;
    }
    .msg-row.user {
      justify-content: flex-end;
    }
    .msg-bubble {
      max-width: 86%;
      background: #ffffff;
      color: #1e293b;
      padding: 10px 13px;
      border-radius: 14px;
      font-size: 13px;
      line-height: 1.45;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
    }
    .msg-row.user .msg-bubble {
      background: #2563eb;
      color: #ffffff;
    }
    .msg-time {
      display: block;
      font-size: 10px;
      opacity: 0.65;
      margin-top: 4px;
      text-align: right;
    }
    .download-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      margin-top: 10px;
    }
    .btn-download-pdf,
    .btn-download-word {
      border: none;
      border-radius: 8px;
      padding: 7px 8px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      text-align: center;
    }
    .btn-download-pdf {
      background: #fee2e2;
      color: #991b1b;
    }
    .btn-download-word {
      background: #dbeafe;
      color: #1e40af;
    }
    .bot-input-area {
      display: flex;
      gap: 8px;
      padding: 10px 12px;
      background: #ffffff;
      border-top: 1px solid #e2e8f0;
    }
    .bot-input-area input {
      flex: 1;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 8px 12px;
      font-size: 13px;
      outline: none;
    }
    .bot-input-area button {
      background: #001e54;
      color: #ffffff;
      border: none;
      border-radius: 10px;
      padding: 0 14px;
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
    }
    .bot-input-area button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  `],
})
export class RelatorioBotComponent implements OnChanges {
  @Input() nomeTurma = 'Todas as turmas';
  @Input() mesReferencia = '2026-11';
  @Input() alunos: any[] = [];
  @Input() resumo: any = null;

  aberto = false;
  entrada = '';
  ocorrenciasPeriodo: any[] = [];
  private ultimoAlunoConsultado: any = null;

  mensagens: MensagemBot[] = [
    {
      autor: 'bot',
      texto:
        'Olá! Posso ajudar com:<br>• <b>Relatório individual</b>: <i>"Relatório do aluno matrícula 123456"</i> ou pelo nome<br>• <b>Motivos de falta</b>: <i>"Quantos faltaram por sintomas gripais?"</i><br>• <b>Turma completa</b>: <i>"Relatório descritivo em PDF"</i> ou <i>"Tabela em Word"</i>',
      hora: this.agora(),
    },
  ];

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['mesReferencia'] || changes['nomeTurma']) {
      this.carregarOcorrenciasPeriodo();
    }
  }

  abrirFechar(): void {
    this.aberto = !this.aberto;
    if (this.aberto && this.ocorrenciasPeriodo.length === 0) {
      this.carregarOcorrenciasPeriodo();
    }
  }

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  private carregarOcorrenciasPeriodo(): void {
    const turmaParam = encodeURIComponent(this.nomeTurma || 'TODAS');
    this.http
      .get<any>(
        `http://localhost:3000/frequencia/analise-chatbot?mes=${this.mesReferencia}&turmaId=${turmaParam}`,
        { headers: this.getHeaders() },
      )
      .subscribe({
        next: (res) => {
          this.ocorrenciasPeriodo = res?.ocorrencias || [];
          this.cdr.detectChanges();
        },
        error: () => {
          this.ocorrenciasPeriodo = [];
        },
      });
  }

  private agora(): string {
    return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  private normalizarTexto(txt: string): string {
    return String(txt || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  usarSugestao(texto: string): void {
    this.entrada = texto;
    this.enviarMensagem();
  }

  enviarMensagem(): void {
    const pergunta = this.entrada.trim();
    if (!pergunta) return;

    this.mensagens.push({ autor: 'user', texto: pergunta, hora: this.agora() });
    this.entrada = '';

    const pNorm = this.normalizarTexto(pergunta);
    const querPdf = pNorm.includes('pdf');
    const querWord = pNorm.includes('word') || pNorm.includes('doc');
    const querDescritivo =
      pNorm.includes('descritivo') || pNorm.includes('parecer') || pNorm.includes('texto');
    const querTabela = pNorm.includes('tabela') || pNorm.includes('planilha');

    // 1. Se o usuário respondeu apenas "tabela" ou "descritivo" logo após consultar um aluno
    if (this.ultimoAlunoConsultado && (querTabela || querDescritivo) && !pNorm.includes('turma')) {
      this.responderRelatorioAluno(this.ultimoAlunoConsultado, querDescritivo, querPdf, querWord);
      return;
    }

    // 2. Busca individual por MATRÍCULA (sequência de 4+ dígitos) ou NOME de aluno
    const matchMatricula = pergunta.match(/\b\d{4,15}\b/);
    if (matchMatricula) {
      const mat = matchMatricula[0];
      const encontrado = this.alunos.find((a) => String(a.matricula || '').includes(mat));
      if (encontrado) {
        this.ultimoAlunoConsultado = encontrado;
        this.responderRelatorioAluno(encontrado, querDescritivo, querPdf, querWord);
        return;
      }
      // Se não está na turma filtrada atual, busca globalmente em "Todas as turmas"
      this.buscarAlunoGlobalPorMatriculaOuNome(mat, '', querDescritivo, querPdf, querWord);
      return;
    }

    // Verifica se mencionou algum aluno da turma carregada pelo nome (priorizando nome completo/sobrenome)
    const candidatosNome = this.alunos
      .map((a) => {
        const nomeNorm = this.normalizarTexto(a.nome || '');
        const partes = nomeNorm.split(' ').filter((parte) => parte.length >= 3);
        const matchCompleto = nomeNorm.length >= 5 && pNorm.includes(nomeNorm);
        const qtdPartes = partes.filter((parte) => pNorm.includes(parte)).length;
        return { aluno: a, matchCompleto, qtdPartes };
      })
      .filter((item) => item.matchCompleto || item.qtdPartes > 0)
      .sort((a, b) => {
        if (a.matchCompleto !== b.matchCompleto) return a.matchCompleto ? -1 : 1;
        return b.qtdPartes - a.qtdPartes;
      });

    if (candidatosNome.length > 0) {
      const escolhido = candidatosNome[0].aluno;
      this.ultimoAlunoConsultado = escolhido;
      this.responderRelatorioAluno(escolhido, querDescritivo, querPdf, querWord);
      return;
    }

    // 3. Consultas analíticas por MOTIVO / ATESTADO / JUSTIFICATIVA / CID
    if (
      pNorm.includes('motivo') ||
      pNorm.includes('gripe') ||
      pNorm.includes('gripal') ||
      pNorm.includes('virose') ||
      pNorm.includes('dentista') ||
      pNorm.includes('odonto') ||
      pNorm.includes('consulta') ||
      pNorm.includes('atestado') ||
      pNorm.includes('justificativa') ||
      pNorm.includes('cid') ||
      pNorm.includes('pendente') ||
      pNorm.includes('recusad')
    ) {
      this.responderAnaliseMotivos(pNorm);
      return;
    }

    // 4. Alunos com 100% de presença
    if (pNorm.includes('100%') || pNorm.includes('nenhuma falta') || pNorm.includes('assidu')) {
      const perfeitos = this.alunos.filter((a) => (a.frequencia ?? 100) === 100);
      this.mensagens.push({
        autor: 'bot',
        texto: `<b>${perfeitos.length} aluno(s)</b> mantiveram <b>100% de presença</b> em <b>${this.nomeTurma}</b> neste período.`,
        hora: this.agora(),
      });
      return;
    }

    // 5. Alunos em risco (< 70%)
    if (pNorm.includes('risco') || pNorm.includes('70%') || pNorm.includes('reprov')) {
      const emRisco = this.alunos.filter((a) => (a.frequencia ?? 100) < 70);
      if (emRisco.length === 0) {
        this.mensagens.push({
          autor: 'bot',
          texto: `Nenhum aluno em <b>${this.nomeTurma}</b> está abaixo de 70% de frequência.`,
          hora: this.agora(),
        });
      } else {
        const lista = emRisco
          .map((a) => `• <b>${a.nome}</b> (Mat. ${a.matricula || 'N/I'}) — <b>${a.frequencia}%</b> (${a.faltas} falta(s))`)
          .join('<br>');
        this.mensagens.push({
          autor: 'bot',
          texto: `<b>${emRisco.length} aluno(s) em risco (< 70%)</b> em <b>${this.nomeTurma}</b>:<br><br>${lista}`,
          hora: this.agora(),
        });
      }
      return;
    }

    // 6. Relatório Descritivo da Turma
    const slugTurma = this.nomeTurma.replace(/\s+/g, '_');
    if (querDescritivo || pNorm.includes('situacao') || pNorm.includes('geral') || pNorm.includes('resumo')) {
      const textoHtml = this.gerarTextoDescritivoHtml();
      const nomeBase = `Relatorio_Descritivo_${slugTurma}_${this.mesReferencia}`;
      this.mensagens.push({
        autor: 'bot',
        texto: textoHtml,
        hora: this.agora(),
        acoes: [
          { rotulo: '📄 Baixar PDF (Descritivo)', formato: 'pdf', apenasDescritivo: true, nomeBase },
          { rotulo: '📝 Baixar Word (Descritivo)', formato: 'docx', apenasDescritivo: true, nomeBase },
        ],
      });
      if (querPdf) this.baixarPdf(`${nomeBase}.pdf`, true);
      if (querWord) this.baixarDocx(`${nomeBase}.docx`, true);
      return;
    }

    // 7. Relatório Tabela Oficial da Turma
    if (querPdf || querWord || querTabela || pNorm.includes('relatorio') || pNorm.includes('baixar')) {
      const nomeBase = `Relatorio_Frequencia_${slugTurma}_${this.mesReferencia}`;
      this.mensagens.push({
        autor: 'bot',
        texto: `Preparei o relatório da turma <b>${this.nomeTurma}</b> (${this.alunos.length} alunos). Escolha o formato desejado:`,
        hora: this.agora(),
        acoes: [
          { rotulo: '📄 PDF (Tabela)', formato: 'pdf', apenasDescritivo: false, nomeBase },
          { rotulo: '📝 Word (Tabela)', formato: 'docx', apenasDescritivo: false, nomeBase },
          { rotulo: '📄 PDF (Descritivo)', formato: 'pdf', apenasDescritivo: true, nomeBase: `Descritivo_${slugTurma}` },
          { rotulo: '📝 Word (Descritivo)', formato: 'docx', apenasDescritivo: true, nomeBase: `Descritivo_${slugTurma}` },
        ],
      });
      if (querPdf) this.baixarPdf(`${nomeBase}.pdf`, false);
      if (querWord) this.baixarDocx(`${nomeBase}.docx`, false);
      return;
    }

    this.mensagens.push({
      autor: 'bot',
      texto:
        'Não identifiquei o comando exato. Tente pedir:<br>• <i>"Relatório do aluno matrícula 123456"</i><br>• <i>"Quantos alunos faltaram por sintomas gripais?"</i><br>• <i>"Relatório descritivo em PDF da turma"</i>',
      hora: this.agora(),
    });
  }

  private buscarAlunoGlobalPorMatriculaOuNome(
    matricula: string,
    nome: string,
    querDescritivo: boolean,
    querPdf: boolean,
    querWord: boolean,
  ): void {
    this.http
      .get<any>(
        `http://localhost:3000/frequencia/turma/TODAS?mes=${this.mesReferencia}&busca=${encodeURIComponent(matricula || nome)}`,
        { headers: this.getHeaders() },
      )
      .subscribe({
        next: (res) => {
          const lista = res?.alunos || [];
          const aluno = lista[0];
          if (!aluno) {
            this.mensagens.push({
              autor: 'bot',
              texto: `Não encontrei nenhum estudante com a matrícula/termo <b>"${matricula || nome}"</b>.`,
              hora: this.agora(),
            });
          } else {
            this.ultimoAlunoConsultado = aluno;
            this.responderRelatorioAluno(aluno, querDescritivo, querPdf, querWord);
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.mensagens.push({
            autor: 'bot',
            texto: 'Não foi possível consultar o cadastro global de alunos no momento.',
            hora: this.agora(),
          });
          this.cdr.detectChanges();
        },
      });
  }

  private obterTurmaAluno(aluno: any): string {
    if (Array.isArray(aluno?.turmas) && aluno.turmas.length > 0) {
      return aluno.turmas.join(', ');
    }
    if (aluno?.turma) {
      return aluno.turma;
    }
    return this.nomeTurma !== 'Todas as turmas' ? this.nomeTurma : 'Não informada';
  }

  private responderRelatorioAluno(
    aluno: any,
    querDescritivo: boolean,
    querPdf: boolean,
    querWord: boolean,
  ): void {
    const slugAluno = String(aluno.nome || 'Aluno').replace(/\s+/g, '_');
    const nomeBase = `Relatorio_${slugAluno}_${this.mesReferencia}`;
    const ocorrenciasAluno = this.ocorrenciasPeriodo.filter(
      (o) => String(o.alunoId) === String(aluno.id) || String(o.matricula) === String(aluno.matricula),
    );

    const resumoOcorrencias =
      ocorrenciasAluno.length > 0
        ? `<br>• <b>Justificativas/Atestados:</b> ${ocorrenciasAluno.length} registro(s) (${ocorrenciasAluno.map((o) => o.motivo).join(', ')})`
        : '<br>• <b>Justificativas/Atestados:</b> Nenhum envio no período';

    const situacao =
      (aluno.frequencia ?? 100) < 70
        ? '<span style="color:#dc2626;font-weight:700;">⚠️ Em Risco (< 70%)</span>'
        : '<span style="color:#16a34a;font-weight:700;">✅ Frequência Regular</span>';

    this.mensagens.push({
      autor: 'bot',
      texto:
        `Encontrei o cadastro de <b>${aluno.nome}</b>:<br>` +
        `• <b>Matrícula:</b> ${aluno.matricula || 'N/I'} | <b>Turma:</b> ${this.obterTurmaAluno(aluno)}<br>` +
        `• <b>Presenças:</b> ${aluno.presencas ?? 0} | <b>Faltas:</b> ${aluno.faltas ?? 0} | <b>Abonos:</b> ${aluno.abonos ?? 0}<br>` +
        `• <b>Frequência:</b> ${aluno.frequencia ?? 100}% (${situacao})` +
        `${resumoOcorrencias}<br><br>` +
        `Escolha como deseja baixar o relatório individual:`,
      hora: this.agora(),
      acoes: [
        { rotulo: '📄 PDF (Tabela)', formato: 'pdf', apenasDescritivo: false, nomeBase, alunoAlvo: aluno },
        { rotulo: '📄 PDF (Descritivo)', formato: 'pdf', apenasDescritivo: true, nomeBase: `${nomeBase}_Descritivo`, alunoAlvo: aluno },
        { rotulo: '📝 Word (Tabela)', formato: 'docx', apenasDescritivo: false, nomeBase, alunoAlvo: aluno },
        { rotulo: '📝 Word (Descritivo)', formato: 'docx', apenasDescritivo: true, nomeBase: `${nomeBase}_Descritivo`, alunoAlvo: aluno },
      ],
    });

    if (querPdf) this.baixarPdf(`${nomeBase}.pdf`, querDescritivo, aluno);
    if (querWord) this.baixarDocx(`${nomeBase}.docx`, querDescritivo, aluno);
  }

  private responderAnaliseMotivos(pNorm: string): void {
    const lista = this.ocorrenciasPeriodo || [];
    if (lista.length === 0) {
      this.mensagens.push({
        autor: 'bot',
        texto: `Não há atestados ou justificativas registradas em <b>${this.nomeTurma}</b> para o período <b>${this.mesReferencia}</b>.`,
        hora: this.agora(),
      });
      return;
    }

    // Filtro por palavra-chave específica (ex: gripe, gripal, odonto, consulta, pendente, recusada)
    const palavrasChave = [
      { termo: 'grip', label: 'sintomas gripais / virose' },
      { termo: 'virose', label: 'sintomas gripais / virose' },
      { termo: 'odonto', label: 'consulta odontológica' },
      { termo: 'dentist', label: 'consulta odontológica' },
      { termo: 'consulta', label: 'consulta médica/exame' },
      { termo: 'pendent', label: 'status pendente de análise' },
      { termo: 'recusad', label: 'justificativa recusada' },
    ];

    const filtroEncontrado = palavrasChave.find((k) => pNorm.includes(k.termo));

    if (filtroEncontrado) {
      const filtrados = lista.filter((o) => {
        const blob = this.normalizarTexto(`${o.motivo} ${o.detalhe} ${o.status}`);
        return blob.includes(filtroEncontrado.termo);
      });

      const alunosUnicos = Array.from(new Set(filtrados.map((f) => `${f.alunoNome} (${f.turma})`)));

      if (filtrados.length === 0) {
        this.mensagens.push({
          autor: 'bot',
          texto: `Nenhum registro encontrado para <b>${filtroEncontrado.label}</b> no período <b>${this.mesReferencia}</b>.`,
          hora: this.agora(),
        });
      } else {
        this.mensagens.push({
          autor: 'bot',
          texto:
            `Foram encontrados <b>${filtrados.length} registro(s)</b> de <b>${alunosUnicos.length} aluno(s)</b> relacionados a <b>${filtroEncontrado.label}</b>:<br><br>` +
            alunosUnicos.map((n) => `• ${n}`).join('<br>'),
          hora: this.agora(),
        });
      }
      return;
    }

    // Resumo geral agrupado por motivo
    const contagemPorMotivo = new Map<string, number>();
    for (const item of lista) {
      const chave = item.motivo || 'Outros';
      contagemPorMotivo.set(chave, (contagemPorMotivo.get(chave) || 0) + 1);
    }

    const ranking = Array.from(contagemPorMotivo.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([motivo, qtd]) => `• <b>${motivo}:</b> ${qtd} registro(s)`)
      .join('<br>');

    this.mensagens.push({
      autor: 'bot',
      texto: `Resumo de justificativas e atestados em <b>${this.nomeTurma}</b> (${this.mesReferencia}):<br><br>${ranking}`,
      hora: this.agora(),
    });
  }

  executarDownload(acao: AcaoDownload): void {
    if (acao.formato === 'pdf') {
      this.baixarPdf(`${acao.nomeBase}.pdf`, acao.apenasDescritivo, acao.alunoAlvo);
    } else {
      this.baixarDocx(`${acao.nomeBase}.docx`, acao.apenasDescritivo, acao.alunoAlvo);
    }
  }

  private montarParagrafosDescritivos(alunoAlvo?: any): { titulo: string; corpo: string }[] {
    if (alunoAlvo) {
      const freq = alunoAlvo.frequencia ?? 100;
      const ocorrenciasAluno = this.ocorrenciasPeriodo.filter(
        (o) => String(o.alunoId) === String(alunoAlvo.id) || String(o.matricula) === String(alunoAlvo.matricula),
      );
      return [
        {
          titulo: '1. Identificação do Estudante',
          corpo: `Estudante: ${alunoAlvo.nome} | Matrícula: ${alunoAlvo.matricula || 'Não informada'} | Turma: ${this.obterTurmaAluno(alunoAlvo)} | Período de Referência: ${this.mesReferencia}.`,
        },
        {
          titulo: '2. Indicadores de Assiduidade no Período',
          corpo: `No período analisado, o(a) estudante contabilizou ${alunoAlvo.presencas ?? 0} presença(s), ${alunoAlvo.faltas ?? 0} falta(s) não justificada(s) e ${alunoAlvo.abonos ?? 0} falta(s) abonada(s), alcançando ${freq}% de frequência mensal.`,
        },
        {
          titulo: '3. Histórico de Atestados e Justificativas',
          corpo:
            ocorrenciasAluno.length > 0
              ? `Constam ${ocorrenciasAluno.length} ocorrência(s) registrada(s) no sistema OnClass: ${ocorrenciasAluno.map((o) => `${o.motivo} (${o.status})`).join('; ')}.`
              : 'Não houve registro de envio de atestados médicos ou justificativas de ausência pelo estudante neste período.',
        },
        {
          titulo: '4. Parecer da Secretaria Escolar',
          corpo:
            freq < 70
              ? 'Atenção: O índice de frequência encontra-se abaixo do limite preventivo de 70%. Recomenda-se contato imediato com os responsáveis legais para acompanhamento pedagógico e busca ativa.'
              : 'O estudante mantém frequência regular dentro dos parâmetros exigidos pela instituição de ensino. Documento emitido eletronicamente pelo sistema OnClass.',
        },
      ];
    }

    const total = this.alunos.length || 1;
    const media =
      this.resumo?.frequenciaGeral ??
      Math.round(this.alunos.reduce((acc, a) => acc + (a.frequencia ?? 100), 0) / total);
    const totalPresencas = this.alunos.reduce((acc, a) => acc + (a.presencas ?? 0), 0);
    const totalFaltas = this.alunos.reduce((acc, a) => acc + (a.faltas ?? 0), 0);
    const totalAbonos = this.alunos.reduce((acc, a) => acc + (a.abonos ?? 0), 0);
    const cemPorCento = this.alunos.filter((a) => (a.frequencia ?? 100) === 100);
    const regularesComFalta = this.alunos.filter(
      (a) => (a.frequencia ?? 100) >= 70 && (a.frequencia ?? 100) < 100,
    );
    const emRisco = this.alunos.filter((a) => (a.frequencia ?? 100) < 70);

    const paragrafos: { titulo: string; corpo: string }[] = [
      {
        titulo: '1. Panorama Geral da Turma',
        corpo: `No período letivo de ${this.mesReferencia}, a turma "${this.nomeTurma}" contou com ${this.alunos.length} estudante(s) matriculado(s) e ativos. A frequência média consolidada atingiu ${media}%, somando ${totalPresencas} presença(s), ${totalFaltas} falta(s) não justificada(s) e ${totalAbonos} abono(s) deferido(s).`,
      },
      {
        titulo: '2. Situação de Assiduidade Regular',
        corpo:
          cemPorCento.length === this.alunos.length
            ? `Todos os ${this.alunos.length} estudantes mantiveram 100% de presença durante todo o período avaliado.`
            : `Do total de discentes, ${cemPorCento.length} obtiveram 100% de frequência e ${regularesComFalta.length} mantiveram índice regular entre 70% e 99%.`,
      },
    ];

    if (emRisco.length > 0) {
      const detalhesRisco = emRisco
        .map((a) => `${a.nome} (matrícula ${a.matricula || 'N/I'}, ${a.frequencia}% de presença e ${a.faltas ?? 0} falta(s))`)
        .join('; ');
      paragrafos.push({
        titulo: '3. Estudantes em Situação de Atenção e Busca Ativa',
        corpo: `Identificou-se que ${emRisco.length} estudante(s) encontram-se abaixo de 70% de frequência: ${detalhesRisco}. Recomenda-se contato imediato com os responsáveis legais.`,
      });
    } else {
      paragrafos.push({
        titulo: '3. Estudantes em Situação de Atenção',
        corpo: 'Não há nenhum estudante com frequência inferior a 70% neste período.',
      });
    }

    paragrafos.push({
      titulo: '4. Considerações Finais',
      corpo: `Diante dos indicadores apurados, a situação da turma "${this.nomeTurma}" é considerada ${
        emRisco.length === 0 ? 'plenamente satisfatória' : 'satisfatória com pontos pontuais de atenção'
      }. Parecer gerado automaticamente pelo sistema OnClass.`,
    });

    return paragrafos;
  }

  private gerarTextoDescritivoHtml(): string {
    const blocos = this.montarParagrafosDescritivos();
    const corpoHtml = blocos.map((b) => `<b>${b.titulo}</b><br>${b.corpo}`).join('<br><br>');
    return `<b>RELATÓRIO DESCRITIVO - ${this.nomeTurma.toUpperCase()}</b><br><br>${corpoHtml}`;
  }

  baixarPdf(nomeArquivo: string, apenasDescritivo: boolean, alunoAlvo?: any): void {
    const listaExportacao = alunoAlvo ? [alunoAlvo] : this.alunos;
    const tituloCabecalho = alunoAlvo
      ? apenasDescritivo
        ? 'PARECER DESCRITIVO INDIVIDUAL DO ESTUDANTE'
        : 'RELATÓRIO INDIVIDUAL DE FREQUÊNCIA ESCOLAR'
      : apenasDescritivo
        ? 'RELATÓRIO DESCRITIVO DA SITUAÇÃO ESCOLAR'
        : 'RELATÓRIO OFICIAL DE FREQUÊNCIA ESCOLAR';
    const subtituloCabecalho = alunoAlvo
      ? `Aluno: ${alunoAlvo.nome}  |  Matrícula: ${alunoAlvo.matricula || 'N/I'}  |  Período: ${this.mesReferencia}`
      : `Turma: ${this.nomeTurma}  |  Período: ${this.mesReferencia}  |  Total de Alunos: ${listaExportacao.length}`;

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const margemEsq = 15;
    const larguraUtil = 180;
    let y = 28;

    doc.setFillColor(0, 30, 84);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(tituloCabecalho, margemEsq, 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(subtituloCabecalho, margemEsq, 21);

    y = 38;
    doc.setTextColor(30, 41, 59);

    if (apenasDescritivo) {
      const blocos = this.montarParagrafosDescritivos(alunoAlvo);
      for (const bloco of blocos) {
        if (y > 265) {
          doc.addPage();
          y = 20;
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(0, 30, 84);
        doc.text(bloco.titulo, margemEsq, y);
        y += 6;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(30, 41, 59);
        const linhas = doc.splitTextToSize(bloco.corpo, larguraUtil);
        doc.text(linhas, margemEsq, y);
        y += linhas.length * 5.2 + 6;
      }
    } else {
      const colunas = [
        { label: '#', x: 15, w: 10 },
        { label: 'Aluno', x: 25, w: 72 },
        { label: 'Matrícula', x: 97, w: 28 },
        { label: 'Pres.', x: 125, w: 16 },
        { label: 'Faltas', x: 141, w: 16 },
        { label: 'Abonos', x: 157, w: 18 },
        { label: 'Freq.', x: 175, w: 20 },
      ];

      const desenharCabecalhoTabela = () => {
        doc.setFillColor(0, 30, 84);
        doc.rect(margemEsq, y, larguraUtil, 8, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        for (const c of colunas) {
          doc.text(c.label, c.x + 1.5, y + 5.5);
        }
        y += 8;
      };

      desenharCabecalhoTabela();

      listaExportacao.forEach((al, idx) => {
        if (y > 275) {
          doc.addPage();
          y = 20;
          desenharCabecalhoTabela();
        }

        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margemEsq, y, larguraUtil, 7, 'F');
        }

        doc.setDrawColor(226, 232, 240);
        doc.line(margemEsq, y + 7, margemEsq + larguraUtil, y + 7);

        const freq = al.frequencia ?? 100;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59);

        const nomeCurto = String(al.nome || '-').slice(0, 36);
        doc.text(String(idx + 1), colunas[0].x + 1.5, y + 4.8);
        doc.text(nomeCurto, colunas[1].x + 1.5, y + 4.8);
        doc.text(String(al.matricula || '-'), colunas[2].x + 1.5, y + 4.8);
        doc.text(String(al.presencas ?? 0), colunas[3].x + 1.5, y + 4.8);
        doc.text(String(al.faltas ?? 0), colunas[4].x + 1.5, y + 4.8);
        doc.text(String(al.abonos ?? 0), colunas[5].x + 1.5, y + 4.8);

        doc.setFont('helvetica', 'bold');
        if (freq < 70) {
          doc.setTextColor(220, 38, 38);
        }
        doc.text(`${freq}%`, colunas[6].x + 1.5, y + 4.8);
        y += 7;
      });
    }

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Emitido em ${new Date().toLocaleDateString('pt-BR')} - Portal da Secretaria (Sistema OnClass)`,
      margemEsq,
      290,
    );

    doc.save(nomeArquivo);
  }

  async baixarDocx(nomeArquivo: string, apenasDescritivo: boolean, alunoAlvo?: any): Promise<void> {
    const listaExportacao = alunoAlvo ? [alunoAlvo] : this.alunos;
    const tituloCabecalho = alunoAlvo
      ? apenasDescritivo
        ? 'PARECER DESCRITIVO INDIVIDUAL DO ESTUDANTE'
        : 'RELATÓRIO INDIVIDUAL DE FREQUÊNCIA ESCOLAR'
      : apenasDescritivo
        ? 'RELATÓRIO DESCRITIVO DA SITUAÇÃO ESCOLAR'
        : 'RELATÓRIO OFICIAL DE FREQUÊNCIA ESCOLAR';
    const subtituloCabecalho = alunoAlvo
      ? `Aluno: ${alunoAlvo.nome}  |  Matrícula: ${alunoAlvo.matricula || 'N/I'}  |  Período: ${this.mesReferencia}`
      : `Turma: ${this.nomeTurma}  |  Período: ${this.mesReferencia}  |  Total de Alunos: ${listaExportacao.length}`;

    const secaoFilhos: any[] = [
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: tituloCabecalho,
            bold: true,
            size: 28,
            color: '001E54',
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 240 },
        children: [
          new TextRun({
            text: subtituloCabecalho,
            size: 21,
            color: '475569',
          }),
        ],
      }),
    ];

    if (apenasDescritivo) {
      const blocos = this.montarParagrafosDescritivos(alunoAlvo);
      for (const bloco of blocos) {
        secaoFilhos.push(
          new Paragraph({
            spacing: { before: 140, after: 60 },
            children: [new TextRun({ text: bloco.titulo, bold: true, size: 24, color: '001E54' })],
          }),
          new Paragraph({
            spacing: { after: 140 },
            alignment: AlignmentType.JUSTIFIED,
            children: [new TextRun({ text: bloco.corpo, size: 22, color: '1E293B' })],
          }),
        );
      }
    } else {
      const cabecalhoTabela = new TableRow({
        tableHeader: true,
        children: ['#', 'Aluno', 'Matrícula', 'Presenças', 'Faltas', 'Abonos', 'Frequência'].map(
          (titulo) =>
            new TableCell({
              shading: { fill: '001E54' },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: titulo, bold: true, color: 'FFFFFF', size: 20 })],
                }),
              ],
            }),
        ),
      });

      const linhasAlunos = listaExportacao.map((al, index) => {
        const valores = [
          String(index + 1),
          String(al.nome || '-'),
          String(al.matricula || '-'),
          String(al.presencas ?? 0),
          String(al.faltas ?? 0),
          String(al.abonos ?? 0),
          `${al.frequencia ?? 100}%`,
        ];

        return new TableRow({
          children: valores.map(
            (val, colIdx) =>
              new TableCell({
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                  bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                  left: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                  right: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                },
                children: [
                  new Paragraph({
                    alignment: colIdx === 1 ? AlignmentType.LEFT : AlignmentType.CENTER,
                    children: [new TextRun({ text: val, size: 20, bold: colIdx === 6 })],
                  }),
                ],
              }),
          ),
        });
      });

      secaoFilhos.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [cabecalhoTabela, ...linhasAlunos],
        }),
      );
    }

    const doc = new Document({ sections: [{ children: secaoFilhos }] });
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nomeArquivo;
    link.click();
    URL.revokeObjectURL(url);
  }
}