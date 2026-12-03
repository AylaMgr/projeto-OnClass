import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
  BorderStyle
} from 'docx';
import { jsPDF } from 'jspdf';

interface MensagemBot {
  autor: 'bot' | 'user';
  texto: string;
  hora: string;
  arquivoGerado?: {
    nomeBase: string;
    apenasDescritivo: boolean;
    formatoPreferido?: 'pdf' | 'docx';
  };
}

@Component({
  selector: 'app-relatorio-bot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <button type="button" class="bot-fab" (click)="aberto = !aberto" title="Assistente de Relatórios">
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
            <small>Filtro atual: {{ nomeTurma }} ({{ alunos.length }} alunos)</small>
          </div>
        </div>
        <button type="button" class="bot-close" (click)="aberto = false">✕</button>
      </div>

      <div class="bot-chips">
        <button type="button" (click)="usarSugestao('Quero um relatório descritivo em PDF da situação geral dessa turma')">
          📕 Descritivo PDF
        </button>
        <button type="button" (click)="usarSugestao('Quero a tabela da turma em PDF')">
          📊 Tabela PDF
        </button>
        <button type="button" (click)="usarSugestao('Quero um relatório descritivo em Word dessa turma')">
          📝 Descritivo Word
        </button>
        <button type="button" (click)="usarSugestao('Quais alunos estão em risco de reprovação por falta?')">
          ⚠️ Alunos em risco
        </button>
      </div>

      <div class="bot-messages">
        <div *ngFor="let m of mensagens" class="msg-row" [class.user]="m.autor === 'user'">
          <div class="msg-bubble">
            <div class="msg-text" [innerHTML]="m.texto"></div>

            <div class="download-actions" *ngIf="m.arquivoGerado">
              <button
                type="button"
                class="btn-download-pdf"
                (click)="baixarPdf(m.arquivoGerado.nomeBase + '.pdf', m.arquivoGerado.apenasDescritivo)">
                📕 Baixar PDF
              </button>
              <button
                type="button"
                class="btn-download-word"
                (click)="baixarDocx(m.arquivoGerado.nomeBase + '.docx', m.arquivoGerado.apenasDescritivo)">
                📘 Baixar Word (.docx)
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
          placeholder="Ex: Baixar o relatório descritivo em PDF..."
          autocomplete="off" />
        <button type="submit" [disabled]="!entrada.trim()">Enviar</button>
      </form>
    </div>
  `,
  styles: [`
    .bot-fab {
      position: fixed; right: 24px; bottom: 24px; z-index: 1200;
      background: #001e54; color: #fff; border: none; border-radius: 999px;
      padding: 12px 18px; display: flex; align-items: center; gap: 8px;
      font-weight: 600; font-size: 0.88rem;
      box-shadow: 0 8px 24px rgba(0, 30, 84, 0.25); cursor: pointer;
    }
    .bot-fab:hover { background: #003087; }
    .bot-window {
      position: fixed; right: 24px; bottom: 82px; width: 410px; max-width: calc(100vw - 32px);
      height: 530px; max-height: calc(100vh - 110px); background: #fff;
      border: 1px solid #cbd5e1; border-radius: 16px;
      box-shadow: 0 16px 40px rgba(15, 23, 42, 0.2);
      display: flex; flex-direction: column; z-index: 1200; overflow: hidden;
    }
    .bot-header {
      background: #001e54; color: #fff; padding: 14px 16px;
      display: flex; justify-content: space-between; align-items: center;
    }
    .bot-title { display: flex; align-items: center; gap: 10px; }
    .bot-avatar { font-size: 1.4rem; }
    .bot-title strong { display: block; font-size: 0.92rem; }
    .bot-title small { color: #cbd5e1; font-size: 0.75rem; }
    .bot-close { background: none; border: none; color: #fff; font-size: 1.1rem; cursor: pointer; }
    .bot-chips {
      display: flex; gap: 6px; padding: 8px 12px; background: #f1f5f9;
      border-bottom: 1px solid #e2e8f0; overflow-x: auto;
    }
    .bot-chips button {
      white-space: nowrap; background: #fff; border: 1px solid #cbd5e1;
      border-radius: 999px; padding: 5px 10px; font-size: 0.75rem;
      color: #001e54; font-weight: 600; cursor: pointer;
    }
    .bot-chips button:hover { background: #e0e7ff; }
    .bot-messages {
      flex: 1; padding: 14px; overflow-y: auto; display: flex;
      flex-direction: column; gap: 10px; background: #f8fafc;
    }
    .msg-row { display: flex; justify-content: flex-start; }
    .msg-row.user { justify-content: flex-end; }
    .msg-bubble {
      max-width: 88%; background: #fff; border: 1px solid #e2e8f0;
      border-radius: 12px; padding: 10px 12px; font-size: 0.84rem;
      line-height: 1.45; color: #1e293b;
    }
    .msg-row.user .msg-bubble { background: #0066ff; color: #fff; border-color: #0066ff; }
    .msg-time { display: block; font-size: 0.68rem; opacity: 0.7; margin-top: 6px; text-align: right; }

    .download-actions {
      display: flex;
      gap: 6px;
      margin-top: 10px;
      flex-wrap: wrap;
    }
    .btn-download-pdf {
      flex: 1; background: #dc2626; color: #fff; border: none; border-radius: 8px;
      padding: 8px 10px; font-size: 0.78rem; font-weight: 600; cursor: pointer;
    }
    .btn-download-pdf:hover { background: #b91c1c; }
    .btn-download-word {
      flex: 1; background: #1d4ed8; color: #fff; border: none; border-radius: 8px;
      padding: 8px 10px; font-size: 0.78rem; font-weight: 600; cursor: pointer;
    }
    .btn-download-word:hover { background: #1e40af; }

    .bot-input-area {
      display: flex; gap: 8px; padding: 10px; border-top: 1px solid #e2e8f0; background: #fff;
    }
    .bot-input-area input { flex: 1; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; font-size: 0.84rem; }
    .bot-input-area button {
      background: #001e54; color: #fff; border: none; border-radius: 8px;
      padding: 8px 14px; font-weight: 600; font-size: 0.84rem; cursor: pointer;
    }
    .bot-input-area button:disabled { opacity: 0.5; cursor: not-allowed; }
  `]
})
export class RelatorioBotComponent {
  @Input() nomeTurma = 'Todas as turmas';
  @Input() mesReferencia = '2026-11';
  @Input() alunos: any[] = [];
  @Input() resumo: any = null;

  aberto = false;
  entrada = '';

  mensagens: MensagemBot[] = [
    {
      autor: 'bot',
      texto: 'Olá! Selecione a turma desejada no topo da tela e peça:<br>• <b>"Quero um relatório descritivo em PDF"</b><br>• <b>"Baixar tabela da turma em PDF ou Word"</b>',
      hora: this.agora()
    }
  ];

  private agora(): string {
    return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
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

    const p = pergunta.toLowerCase();

    if (!this.alunos || this.alunos.length === 0) {
      this.mensagens.push({
        autor: 'bot',
        texto: 'Não há alunos carregados no filtro atual. Escolha uma turma no seletor acima e tente novamente.',
        hora: this.agora()
      });
      return;
    }

    const querPdf = p.includes('pdf');
    const querWord = p.includes('word') || p.includes('doc');
    const slugTurma = this.nomeTurma.replace(/\s+/g, '_');

    // 1. Relatório descritivo / parecer da situação geral (PDF ou Word)
    if (
      p.includes('descritivo') ||
      p.includes('situação') ||
      p.includes('situacao') ||
      p.includes('parecer') ||
      p.includes('geral') ||
      p.includes('resumo')
    ) {
      const textoHtml = this.gerarTextoDescritivoHtml();
      const nomeBase = `Relatorio_Descritivo_${slugTurma}_${this.mesReferencia}`;

      this.mensagens.push({
        autor: 'bot',
        texto: textoHtml,
        hora: this.agora(),
        arquivoGerado: {
          nomeBase,
          apenasDescritivo: true,
          formatoPreferido: querPdf ? 'pdf' : querWord ? 'docx' : 'pdf'
        }
      });

      if (querPdf) {
        this.baixarPdf(`${nomeBase}.pdf`, true);
      }
      return;
    }

    // 2. Planilha/tabela oficial (PDF, Word ou comando genérico de baixar/arquivo)
    if (querPdf || querWord || p.includes('tabela') || p.includes('arquivo') || p.includes('baixar') || p.includes('relatório') || p.includes('relatorio')) {
      const nomeBase = `Relatorio_Frequencia_${slugTurma}_${this.mesReferencia}`;

      this.mensagens.push({
        autor: 'bot',
        texto: `Preparei o relatório oficial de frequência da turma <b>${this.nomeTurma}</b> (${this.alunos.length} alunos). Escolha o formato abaixo para baixar:`,
        hora: this.agora(),
        arquivoGerado: {
          nomeBase,
          apenasDescritivo: false,
          formatoPreferido: querPdf ? 'pdf' : 'docx'
        }
      });

      if (querPdf) {
        this.baixarPdf(`${nomeBase}.pdf`, false);
      }
      return;
    }

    // 3. Alunos em risco
    if (p.includes('risco') || p.includes('falta') || p.includes('70%')) {
      const emRisco = this.alunos.filter(a => (a.frequencia ?? 100) < 70);
      if (emRisco.length === 0) {
        this.mensagens.push({
          autor: 'bot',
          texto: `Nenhum aluno em <b>${this.nomeTurma}</b> está abaixo de 70% de frequência.`,
          hora: this.agora()
        });
      } else {
        const lista = emRisco.map(a => `• <b>${a.nome}</b> (${a.frequencia}% — ${a.faltas} falta(s))`).join('<br>');
        this.mensagens.push({
          autor: 'bot',
          texto: `<b>${emRisco.length} aluno(s) em risco</b> em <b>${this.nomeTurma}</b>:<br><br>${lista}`,
          hora: this.agora()
        });
      }
      return;
    }

    this.mensagens.push({
      autor: 'bot',
      texto: `Filtro atual: <b>${this.nomeTurma}</b> (${this.alunos.length} alunos). Você pode pedir:<br>• <b>"Baixar relatório descritivo em PDF"</b><br>• <b>"Baixar tabela da turma em PDF"</b>`,
      hora: this.agora()
    });
  }

  private montarParagrafosDescritivos(): { titulo: string; corpo: string }[] {
    const total = this.alunos.length;
    const media =
      this.resumo?.frequenciaGeral ??
      Math.round(this.alunos.reduce((acc, a) => acc + (a.frequencia ?? 100), 0) / total);

    const totalPresencas = this.alunos.reduce((acc, a) => acc + (a.presencas ?? 0), 0);
    const totalFaltas = this.alunos.reduce((acc, a) => acc + (a.faltas ?? 0), 0);
    const totalAbonos = this.alunos.reduce((acc, a) => acc + (a.abonos ?? 0), 0);

    const cemPorCento = this.alunos.filter(a => (a.frequencia ?? 100) === 100);
    const regularesComFalta = this.alunos.filter(a => (a.frequencia ?? 100) >= 70 && (a.frequencia ?? 100) < 100);
    const emRisco = this.alunos.filter(a => (a.frequencia ?? 100) < 70);

    const paragrafos: { titulo: string; corpo: string }[] = [
      {
        titulo: '1. Panorama Geral da Turma',
        corpo: `No período letivo de ${this.mesReferencia}, a turma "${this.nomeTurma}" contou com ${total} estudante(s) matriculado(s) e ativos. A frequência média consolidada da turma atingiu ${media}%, somando ${totalPresencas} registros de presença, ${totalFaltas} falta(s) não justificada(s) e ${totalAbonos} abono(s) deferido(s) pela secretaria.`
      },
      {
        titulo: '2. Situação de Assiduidade Regular',
        corpo:
          cemPorCento.length === total
            ? `Todos os ${total} estudantes da turma mantiveram assiduidade integral (100% de presença) durante todo o período avaliado, demonstrando excelente engajamento escolar sem ocorrências de ausência.`
            : `Do total de discentes, ${cemPorCento.length} estudante(s) obtiveram 100% de frequência e ${regularesComFalta.length} estudante(s) mantiveram índice regular entre 70% e 99%, cumprindo o mínimo legal exigido para aprovação por assiduidade.`
      }
    ];

    if (emRisco.length > 0) {
      const detalhesRisco = emRisco
        .map(a => `${a.nome} (matrícula ${a.matricula || 'não informada'}, com ${a.frequencia}% de presença e ${a.faltas ?? 0} falta(s))`)
        .join('; ');

      paragrafos.push({
        titulo: '3. Estudantes em Situação de Atenção e Busca Ativa',
        corpo: `Identificou-se que ${emRisco.length} estudante(s) encontram-se abaixo do patamar mínimo de 70% de frequência: ${detalhesRisco}. Recomenda-se que a secretaria escolar realize contato imediato com os responsáveis legais para averiguação dos motivos e registro de acompanhamento preventivo.`
      });
    } else {
      paragrafos.push({
        titulo: '3. Estudantes em Situação de Atenção',
        corpo: `Não há nenhum estudante com frequência inferior a 70% nesta turma no período analisado, não sendo necessária abertura de protocolo de busca ativa por evasão ou excesso de faltas.`
      });
    }

    paragrafos.push({
      titulo: '4. Considerações Finais',
      corpo: `Diante dos indicadores apurados, a situação geral da turma "${this.nomeTurma}" é considerada ${
        emRisco.length === 0 ? 'plenamente satisfatória' : 'satisfatória com pontos pontuais de atenção'
      }. Este parecer foi gerado automaticamente pelo sistema OnClass para fins de arquivamento e acompanhamento pedagógico.`
    });

    return paragrafos;
  }

  private gerarTextoDescritivoHtml(): string {
    const blocos = this.montarParagrafosDescritivos();
    const corpoHtml = blocos.map(b => `<b>${b.titulo}</b><br>${b.corpo}`).join('<br><br>');
    return `<b>RELATÓRIO DESCRITIVO — ${this.nomeTurma.toUpperCase()}</b><br><br>${corpoHtml}`;
  }

  baixarPdf(nomeArquivo: string, apenasDescritivo: boolean): void {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const margemEsq = 15;
    const larguraUtil = 180;
    let y = 20;

    // Cabeçalho institucional
    doc.setFillColor(0, 30, 84);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(
      apenasDescritivo ? 'RELATÓRIO DESCRITIVO DA SITUAÇÃO ESCOLAR' : 'RELATÓRIO OFICIAL DE FREQUÊNCIA ESCOLAR',
      margemEsq,
      13
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(
      `Turma: ${this.nomeTurma}   |   Período: ${this.mesReferencia}   |   Total de Alunos: ${this.alunos.length}`,
      margemEsq,
      21
    );

    y = 38;
    doc.setTextColor(30, 41, 59);

    if (apenasDescritivo) {
      const blocos = this.montarParagrafosDescritivos();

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
      // Cabeçalho da tabela PDF
      const colunas = [
        { label: '#', x: 15, w: 10 },
        { label: 'Aluno', x: 25, w: 72 },
        { label: 'Matrícula', x: 97, w: 28 },
        { label: 'Pres.', x: 125, w: 16 },
        { label: 'Faltas', x: 141, w: 16 },
        { label: 'Abonos', x: 157, w: 18 },
        { label: 'Freq.', x: 175, w: 20 }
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

      this.alunos.forEach((al, idx) => {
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

    // Rodapé
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Emitido em ${new Date().toLocaleDateString('pt-BR')} — Portal da Secretaria (Sistema OnClass)`,
      margemEsq,
      290
    );

    doc.save(nomeArquivo);
  }

  async baixarDocx(nomeArquivo: string, apenasDescritivo: boolean): Promise<void> {
    const secaoFilhos: any[] = [
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: apenasDescritivo
              ? 'RELATÓRIO DESCRITIVO DA SITUAÇÃO ESCOLAR'
              : 'RELATÓRIO OFICIAL DE FREQUÊNCIA ESCOLAR',
            bold: true,
            size: 30,
            color: '001E54'
          })
        ]
      }),
      new Paragraph({
        spacing: { after: 240 },
        children: [
          new TextRun({
            text: `Turma: ${this.nomeTurma}   |   Período: ${this.mesReferencia}   |   Total de Alunos: ${this.alunos.length}`,
            size: 21,
            color: '475569'
          })
        ]
      })
    ];

    if (apenasDescritivo) {
      const blocos = this.montarParagrafosDescritivos();
      for (const bloco of blocos) {
        secaoFilhos.push(
          new Paragraph({
            spacing: { before: 140, after: 60 },
            children: [new TextRun({ text: bloco.titulo, bold: true, size: 24, color: '001E54' })]
          }),
          new Paragraph({
            spacing: { after: 140 },
            alignment: AlignmentType.JUSTIFIED,
            children: [new TextRun({ text: bloco.corpo, size: 22, color: '1E293B' })]
          })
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
                  children: [new TextRun({ text: titulo, bold: true, color: 'FFFFFF', size: 20 })]
                })
              ]
            })
        )
      });

      const linhasAlunos = this.alunos.map((al, index) => {
        const valores = [
          String(index + 1),
          String(al.nome || '-'),
          String(al.matricula || '-'),
          String(al.presencas ?? 0),
          String(al.faltas ?? 0),
          String(al.abonos ?? 0),
          `${al.frequencia ?? 100}%`
        ];

        return new TableRow({
          children: valores.map((val, colIdx) =>
            new TableCell({
              borders: {
                top: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                left: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                right: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' }
              },
              children: [
                new Paragraph({
                  alignment: colIdx === 1 ? AlignmentType.LEFT : AlignmentType.CENTER,
                  children: [new TextRun({ text: val, size: 20, bold: colIdx === 6 })]
                })
              ]
            })
          )
        });
      });

      secaoFilhos.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [cabecalhoTabela, ...linhasAlunos]
        })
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