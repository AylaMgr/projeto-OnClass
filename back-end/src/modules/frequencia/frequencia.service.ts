import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service.js';

@Injectable()
export class FrequenciaService {
  constructor(private prisma: PrismaService) {}

  private isStatusAprovado(status?: string | null): boolean {
    const st = (status || '').toUpperCase();
    return st.includes('APROVAD');
  }

  private isStatusRecusado(status?: string | null): boolean {
    const st = (status || '').toUpperCase();
    return st.includes('REJEITAD') || st.includes('RECUSAD');
  }

  private isAvisoSistema(status?: string | null): boolean {
    const st = (status || '').toUpperCase();
    return st.startsWith('AVISO_');
  }

  private extrairIsoData(valor: string | Date): string {
    if (typeof valor === 'string') {
      const limpo = valor.trim();
      if (/^\d{4}-\d{2}-\d{2}/.test(limpo)) return limpo.slice(0, 10);
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(limpo)) {
        const [d, m, a] = limpo.split('/');
        return `${a}-${m}-${d}`;
      }
    }
    const dt = new Date(valor);
    const ano = dt.getUTCFullYear();
    const mes = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dia = String(dt.getUTCDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  // Helper: verifica se uma data (YYYY-MM-DD) está dentro do intervalo de um atestado ou notificação
  private dataEstaNoIntervalo(
    dataIso: string,
    inicioStr: string | Date | null,
    dias = 1,
    fimDate?: Date | null,
  ): boolean {
    if (!inicioStr) return false;
    const alvo = new Date(`${dataIso}T12:00:00Z`).getTime();

    const inicioIso = this.extrairIsoData(inicioStr);
    const inicio = new Date(`${inicioIso}T00:00:00Z`).getTime();

    let fim: number;
    if (fimDate) {
      const fimIso = this.extrairIsoData(fimDate);
      fim = new Date(`${fimIso}T23:59:59Z`).getTime();
    } else {
      const qtdDias = Math.max(1, Number(dias) || 1);
      fim = inicio + (qtdDias - 1) * 86400000 + 86399000;
    }

    return alvo >= inicio && alvo <= fim;
  }

  // Avalia o status consolidado de um dia letivo ('A' | 'R' | 'F' | 'P')
  private calcularStatusDia(
    dataIso: string,
    atestadosAluno: Array<{ dataInicio: any; diasAfastado: number | null; status: string; criadoEm?: any }>,
    notifAluno: Array<{ dataInicio: any; dataFim: any; status: string }>,
  ): 'A' | 'R' | 'F' | 'P' {
    const justificativasValidas = notifAluno.filter((n) => !this.isAvisoSistema(n.status));

    // 1. Falta Abonada (Aprovada pelo OnClass / Secretaria / Professor)
    const temAbono =
      atestadosAluno.some(
        (a) =>
          this.isStatusAprovado(a.status) &&
          this.dataEstaNoIntervalo(dataIso, a.dataInicio || a.criadoEm, a.diasAfastado || 1),
      ) ||
      justificativasValidas.some(
        (n) => this.isStatusAprovado(n.status) && this.dataEstaNoIntervalo(dataIso, n.dataInicio, 1, n.dataFim),
      );

    if (temAbono) return 'A';

    // 2. Justificativa Recusada (marca automaticamente o período como falta mantida após recusa)
    const temRecusa =
      atestadosAluno.some(
        (a) => this.isStatusRecusado(a.status) && this.dataEstaNoIntervalo(dataIso, a.dataInicio, a.diasAfastado || 1),
      ) ||
      justificativasValidas.some(
        (n) => this.isStatusRecusado(n.status) && this.dataEstaNoIntervalo(dataIso, n.dataInicio, 1, n.dataFim),
      );

    if (temRecusa) return 'R';

    // 3. Falta registrada aguardando análise
    const temFaltaPendente =
      atestadosAluno.some(
        (a) =>
          !this.isStatusAprovado(a.status) &&
          !this.isStatusRecusado(a.status) &&
          this.dataEstaNoIntervalo(dataIso, a.dataInicio, a.diasAfastado || 1),
      ) ||
      justificativasValidas.some(
        (n) =>
          !this.isStatusAprovado(n.status) &&
          !this.isStatusRecusado(n.status) &&
          this.dataEstaNoIntervalo(dataIso, n.dataInicio, 1, n.dataFim),
      );

    if (temFaltaPendente) return 'F';

    return 'P';
  }

  // 1. Lista turmas reais
  async listarTurmas(usuarioId?: string, role?: string) {
    if (role === 'PROFESSOR' && usuarioId) {
      const prof = await this.prisma.usuario.findUnique({ where: { id: usuarioId } });
      return (prof?.turmas || []).map((t) => ({ id: t, nome: t }));
    }

    const usuarios = await this.prisma.usuario.findMany({
      where: { role: 'ALUNO' },
      select: { turmas: true },
    });

    const unicas = Array.from(new Set(usuarios.flatMap((u) => u.turmas || []))).filter(Boolean);
    const lista = unicas.map((t) => ({ id: t, nome: t }));
    if (role === 'SECRETARIA') {
      return [{ id: 'TODAS', nome: 'Todas as turmas' }, ...lista];
    }
    return lista;
  }

  // 2. Grade de chamada da turma (rápida e sem carregar arquivoBase64)
  async buscarFrequenciaTurma(turmaName: string, mes: string, busca = '') {
    const [anoStr, mesStr] = mes.split('-');
    const ano = Number(anoStr) || 2026;
    const mesNum = Number(mesStr) || 11;

    const filtroTurma =
      turmaName && turmaName !== 'TODAS' && !busca.trim()
        ? { turmas: { has: turmaName } }
        : {};

    const alunos = await this.prisma.usuario.findMany({
      where: {
        role: 'ALUNO',
        ...filtroTurma,
        ...(busca.trim()
          ? {
              OR: [
                { nome: { contains: busca.trim(), mode: 'insensitive' } },
                { matricula: { contains: busca.trim(), mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { nome: 'asc' },
    });

    const professor = await this.prisma.usuario.findFirst({
      where: { role: 'PROFESSOR', turmas: { has: turmaName } },
    });

    const diasLetivos = this.obterDiasUteisDoMes(ano, mesNum);
    const totalDias = diasLetivos.length;
    const alunoIds = alunos.map((a) => a.id);

    // No buscarFrequenciaTurma (linha ~125):
    const [todosAtestados, todasNotificacoes] = await Promise.all([
      this.prisma.atestado.findMany({
        where: { alunoId: { in: alunoIds } },
        select: { alunoId: true, dataInicio: true, diasAfastado: true, status: true, criadoEm: true },
      }),
      this.prisma.notificacao.findMany({
        where: { alunoId: { in: alunoIds } },
        select: { alunoId: true, dataInicio: true, dataFim: true, status: true },
      }),
    ]);

    let totalPresencas = 0;
    let totalFaltas = 0;
    let totalAbonos = 0;

    const alunosFormatados = alunos.map((aluno) => {
      const atestadosAluno = todosAtestados.filter((a) => a.alunoId === aluno.id);
      const notifAluno = todasNotificacoes.filter((n) => n.alunoId === aluno.id);

      const diasStatus = diasLetivos.map((diaStr) => {
        const dataDia = `${ano}-${String(mesNum).padStart(2, '0')}-${diaStr}`;
        return this.calcularStatusDia(dataDia, atestadosAluno, notifAluno);
      });

      const p = diasStatus.filter((s) => s === 'P').length;
      const f = diasStatus.filter((s) => s === 'F' || s === 'R').length;
      const a = diasStatus.filter((s) => s === 'A').length;
      const frequencia = totalDias > 0 ? Math.round(((p + a) / totalDias) * 100) : 100;

      totalPresencas += p;
      totalFaltas += f;
      totalAbonos += a;

      return {
        id: aluno.id,
        nome: aluno.nome,
        matricula: aluno.matricula || 'Sem matrícula',
        frequencia,
        presencas: p,
        faltas: f,
        abonos: a,
        dias: diasStatus,
      };
    });

    const totalRegistros = alunosFormatados.length * totalDias;
    const frequenciaGeral =
      totalRegistros > 0 ? Number((((totalPresencas + totalAbonos) / totalRegistros) * 100).toFixed(1)) : 100;
    const pctAbonos = totalRegistros > 0 ? Number(((totalAbonos / totalRegistros) * 100).toFixed(2)) : 0;
    const pctFaltas = totalRegistros > 0 ? Number(((totalFaltas / totalRegistros) * 100).toFixed(2)) : 0;
    const alunosEmRisco = alunosFormatados.filter((a) => a.frequencia < 70).length;

    return {
      professora: professor?.nome || 'Docente responsável',
      diasLetivos,
      alunos: alunosFormatados,
      resumo: {
        frequenciaGeral,
        presencas: totalPresencas,
        totalRegistros,
        abonos: totalAbonos,
        pctAbonos,
        faltas: totalFaltas,
        pctFaltas,
        alunosEmRisco,
      },
    };
  }

  // 3. Dossiê individual do aluno (com status 'A' abonado, 'R' recusado, 'F' falta e 'P' presente)
  async buscarDossieAluno(alunoId: string, mes: string) {
    const aluno = await this.prisma.usuario.findUnique({ where: { id: alunoId } });
    if (!aluno) throw new NotFoundException('Aluno não encontrado');

    const turmaPrincipal = aluno.turmas?.[0] || 'Turma não vinculada';
    const professor = await this.prisma.usuario.findFirst({
      where: { role: 'PROFESSOR', turmas: { has: turmaPrincipal } },
    });

    const [anoStr, mesStr] = mes.split('-');
    const ano = Number(anoStr) || 2026;
    const mesNum = Number(mesStr) || 11;

    const [atestados, notificacoes] = await Promise.all([
      this.prisma.atestado.findMany({
        where: { alunoId },
        select: {
          id: true,
          dataInicio: true,
          diasAfastado: true,
          status: true,
          criadoEm: true,
          medico: true,
        },
        orderBy: { criadoEm: 'desc' },
      }),
      this.prisma.notificacao.findMany({
        where: { alunoId },
        select: {
          id: true,
          motivo: true,
          descricao: true,
          dataInicio: true,
          dataFim: true,
          status: true,
          dataEnvio: true,
          administrador: true,
        },
        orderBy: { dataEnvio: 'desc' },
      }),
    ]);

    const totalDiasNoMes = new Date(ano, mesNum, 0).getDate();
    const calendario: Array<{ numero: string; dataIso: string; sigla: string; status: string }> = [];
    let presencas = 0;
    let faltas = 0;
    let abonos = 0;

    for (let d = 1; d <= totalDiasNoMes; d++) {
      const dataObj = new Date(ano, mesNum - 1, d);
      const diaSemana = dataObj.getDay();
      const numStr = String(d).padStart(2, '0');
      const dataIso = `${ano}-${String(mesNum).padStart(2, '0')}-${numStr}`;

      if (diaSemana === 0 || diaSemana === 6) {
        calendario.push({ numero: numStr, dataIso, sigla: '-', status: '' });
        continue;
      }

      const statusDia = this.calcularStatusDia(dataIso, atestados, notificacoes);

      if (statusDia === 'A') {
        abonos++;
        calendario.push({ numero: numStr, dataIso, sigla: 'A', status: 'A' });
      } else if (statusDia === 'R') {
        faltas++;
        calendario.push({ numero: numStr, dataIso, sigla: 'R', status: 'R' });
      } else if (statusDia === 'F') {
        faltas++;
        calendario.push({ numero: numStr, dataIso, sigla: 'F', status: 'F' });
      } else {
        presencas++;
        calendario.push({ numero: numStr, dataIso, sigla: 'P', status: 'P' });
      }
    }

    const totalDiasLetivos = presencas + faltas + abonos;
    const frequencia = totalDiasLetivos > 0 ? Math.round(((presencas + abonos) / totalDiasLetivos) * 100) : 100;

    const justificativas = [
      ...atestados.map((a) => {
        const dt = new Date(a.criadoEm);
        const dataFmt = a.dataInicio ? a.dataInicio.split('-').reverse().join('/') : dt.toLocaleDateString('pt-BR');
        return {
          administrador: this.isStatusAprovado(a.status) ? 'IA OnClass' : 'Secretaria',
          documento: `Atestado Médico (${a.diasAfastado || 1} dia(s))`,
          data: dataFmt,
          periodo: `${dataFmt} (${a.diasAfastado || 1} dia(s))`,
          descricao: `Atestado médico enviado para ${aluno.nome}. Status: ${a.status}.`,
          horario: dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          situacao: a.status,
        };
      }),
      ...notificacoes
        .filter((n) => !this.isAvisoSistema(n.status))
        .map((n) => {
          const dt = new Date(n.dataEnvio);
          const iniFmt = this.extrairIsoData(n.dataInicio).split('-').reverse().join('/');
          const fimFmt = this.extrairIsoData(n.dataFim).split('-').reverse().join('/');
          return {
            administrador: n.administrador || 'Secretaria',
            documento: n.motivo,
            data: iniFmt,
            periodo: `${iniFmt} até ${fimFmt}`,
            descricao: n.descricao || n.motivo,
            horario: dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            situacao: n.status,
          };
        }),
    ];

    return {
      nome: aluno.nome,
      matricula: aluno.matricula || 'Não informada',
      turma: turmaPrincipal,
      professora: professor?.nome || 'Docente responsável',
      frequencia,
      presencas,
      totalDias: totalDiasLetivos,
      faltas,
      abonos,
      pctFaltas: totalDiasLetivos > 0 ? Math.round((faltas / totalDiasLetivos) * 100) : 0,
      pctAbonos: totalDiasLetivos > 0 ? Math.round((abonos / totalDiasLetivos) * 100) : 0,
      alertaTexto: `${frequencia}% de presença no mês com ${faltas} falta(s) não abonada(s).`,
      calendario,
      justificativas,
    };
  }

  private obterDiasUteisDoMes(ano: number, mes: number): string[] {
    const total = new Date(ano, mes, 0).getDate();
    const dias: string[] = [];
    for (let d = 1; d <= total; d++) {
      const dow = new Date(ano, mes - 1, d).getDay();
      if (dow !== 0 && dow !== 6) dias.push(String(d).padStart(2, '0'));
    }
    return dias;
  }

  async criarAvisoFrequencia(body: { alunoId?: string; turma?: string; titulo: string; mensagem: string; tipo: string }) {
    if (body.alunoId) {
      return this.prisma.notificacao.create({
        data: {
          alunoId: body.alunoId,
          motivo: body.titulo,
          descricao: body.mensagem,
          dataInicio: new Date(),
          dataFim: new Date(),
          status: 'AVISO_SECRETARIA',
          administrador: 'Secretaria',
        },
      });
    }

    const alunos = await this.prisma.usuario.findMany({
      where: {
        role: 'ALUNO',
        ...(body.turma && body.turma !== 'TODAS' ? { turmas: { has: body.turma } } : {}),
      },
      select: { id: true },
    });

    return Promise.all(
      alunos.map((al) =>
        this.prisma.notificacao.create({
          data: {
            alunoId: al.id,
            motivo: body.titulo,
            descricao: body.mensagem,
            dataInicio: new Date(),
            dataFim: new Date(),
            status: 'AVISO_SECRETARIA',
            administrador: 'Secretaria',
          },
        }),
      ),
    );
  }
}