import {
  DadosAnaliseSolicitacao,
  ItemChecklistIa,
} from './analise-solicitacao-card/analise-solicitacao-card';

export function MapearParaCardsAnalise(
  origem: any,
  dadosAlunoFallback?: { nome?: string; matricula?: string; curso?: string },
): DadosAnaliseSolicitacao {
  const desc = String(origem.descricao || origem.justificativa || '');

  // Extrai metadados concatenados na descricao quando o registro vem do banco (Secretaria/Professor)
  const matchNome = desc.match(/Nome Lido:\s*([^|]+)/i);
  const nomeExtraidoDesc = matchNome ? matchNome[1].trim() : '';

  const matchAfastamento = desc.match(/Afastamento:\s*([^|]+)/i);
  const afastamentoExtraidoDesc = matchAfastamento ? matchAfastamento[1].trim() : '';

  const matchCrm = desc.match(/CRM\s*[:\-]?\s*([0-9A-Z\-\/]+)/i);
  const crmExtraidoDesc = matchCrm ? matchCrm[1].trim() : '';

  const textoParecerLimpo = desc.includes('| Nome Lido:')
    ? desc.split('| Nome Lido:')[0].trim()
    : '';

  const possuiAnexo =
    typeof origem.possuiAnexo === 'boolean'
      ? origem.possuiAnexo
      : Boolean(
          origem.arquivoUrl ||
            origem.anexoUrl ||
            origem.arquivoSalvo ||
            origem.arquivoNome ||
            origem.atestadoId ||
            origem.tipo === 'ATESTADO' ||
            origem.confiancaIa !== undefined ||
            origem.sugestaoAcao,
        );

  const nomeEncontradoFinal =
    origem.nomeEncontrado ||
    origem.nomeLido ||
    (nomeExtraidoDesc && nomeExtraidoDesc !== 'N/I' ? nomeExtraidoDesc : '');

  const medicoFinal =
    (origem.nomeMedico && origem.nomeMedico !== 'N/I' ? origem.nomeMedico : '') ||
    (origem.medico && origem.medico !== 'N/I' ? origem.medico : '');

  const crmFinal =
    (origem.crmMedico && origem.crmMedico !== 'N/I' ? origem.crmMedico : '') ||
    (origem.crm && origem.crm !== 'N/I' ? origem.crm : '') ||
    crmExtraidoDesc;

  const statusUpper = String(origem.status || '').toUpperCase();
  const aprovadoPorIaOuSecretaria =
    origem.sugestaoAcao === 'APROVAR' ||
    statusUpper.includes('APROVAD') ||
    statusUpper.includes('DEFINITIVAMENTE') ||
    origem.administrador === 'IA OnClass';

  const nomeOk =
    origem.nomeConfere ??
    (Boolean(nomeEncontradoFinal && nomeEncontradoFinal !== 'N/I') || aprovadoPorIaOuSecretaria);

  const dateOk = Boolean(
    origem.dataInicio ||
      origem.temDiasAfastamento ||
      origem.periodo ||
      (afastamentoExtraidoDesc && afastamentoExtraidoDesc !== 'N/I'),
  );

  const crmOk = Boolean(
    crmFinal ||
      (origem.assinaturaMedica && !String(origem.assinaturaMedica).includes('Não Verificada')) ||
      aprovadoPorIaOuSecretaria,
  );

  const assinaturaOk = Boolean(
    medicoFinal || crmOk || aprovadoPorIaOuSecretaria,
  );

  const checklist: ItemChecklistIa[] = [
    {
      label: 'Assinatura Médica',
      detalhe: assinaturaOk
        ? `Identificada (${medicoFinal || origem.assinaturaMedica || 'Verificada pela IA'})`
        : 'Não detectada ou ilegível',
      valido: assinaturaOk,
    },
    {
      label: 'Número CRM',
      detalhe: crmOk
        ? `Identificado (${crmFinal || 'Validado no documento'})`
        : 'Ausente no cabeçalho/corpo',
      valido: crmOk,
    },
    {
      label: 'Data do Atestado',
      detalhe: dateOk
        ? `Identificada (${origem.periodo || origem.datasAfastamento || afastamentoExtraidoDesc || formaterIsoBr(origem.dataInicio)})`
        : 'Não identificada',
      valido: dateOk,
    },
    {
      label: 'Nome do Paciente',
      detalhe: nomeOk
        ? `Compatível (${nomeEncontradoFinal || dadosAlunoFallback?.nome || origem.alunoNome || 'Aluno'})`
        : `Divergente (${nomeEncontradoFinal || 'Não identificado'})`,
      valido: Boolean(nomeOk),
    },
  ];

  const itensValidos = checklist.filter((i) => i.valido).length;
  const confiancaCalculada = Math.round((itensValidos / checklist.length) * 100);
  const confiancaIa =
    typeof origem.confiancaIa === 'number' ? origem.confiancaIa : confiancaCalculada;

  const aprovadoIa =
    aprovadoPorIaOuSecretaria || confiancaIa >= 75;

  const parecerTipo: 'aprovado' | 'atencao' | 'rejeitado' = aprovadoIa
    ? 'aprovado'
    : confiancaIa >= 50
      ? 'atencao'
      : 'rejeitado';

  const statusParecerIa = aprovadoIa
    ? 'Aprovado pela IA'
    : parecerTipo === 'atencao'
      ? 'Revisão necessária'
      : 'Rejeitado pela IA';

  const statusBadgeHeader =
    statusUpper.includes('APROVAD') || statusUpper.includes('DEFINITIVAMENTE')
      ? 'Solicitação Aprovada'
      : statusUpper.includes('RECUSAD') || statusUpper.includes('REJEITAD')
        ? 'Solicitação Recusada'
        : possuiAnexo
          ? 'Aguardando decisão humana'
          : 'Em análise pela Secretaria';

  const periodoFormatado =
    origem.periodo ||
    origem.datasAfastamento ||
    (afastamentoExtraidoDesc && afastamentoExtraidoDesc !== 'N/I' ? afastamentoExtraidoDesc : '') ||
    (origem.dataInicio && origem.dataFim
      ? origem.dataInicio === origem.dataFim
        ? formaterIsoBr(origem.dataInicio)
        : `${formaterIsoBr(origem.dataInicio)} até ${formaterIsoBr(origem.dataFim)}`
      : 'Não informado');

  return {
    id: origem._id || origem.id,
    alunoNome:
      origem.alunoNome ||
      origem.nomeAluno ||
      dadosAlunoFallback?.nome ||
      nomeEncontradoFinal ||
      'Aluno',
    alunoMatricula: origem.alunoMatricula || origem.matricula || dadosAlunoFallback?.matricula,
    alunoCurso: origem.alunoCurso || origem.curso || dadosAlunoFallback?.curso,
    tipoJustificativa: origem.motivo || origem.tipoJustificativa || 'Atestado Médico',
    periodoSolicitado: periodoFormatado,
    possuiAnexo,
    statusBadgeHeader,
    justificativaTexto: textoParecerLimpo || origem.descricao || origem.justificativa,
    confiancaIa,
    statusParecerIa,
    parecerTipo,
    checklist,
    observacaoIa:
      origem.relatorioSecretaria ||
      origem.analiseGemini ||
      origem.parecer ||
      textoParecerLimpo ||
      origem.mensagem,
    exibirAlertaLeitura: confiancaIa < 80,
    arquivoUrl: origem.arquivoUrl || origem.anexoUrl || origem.arquivoSalvo,
  };
}

function formaterIsoBr(iso: string): string {
  const limpa = String(iso).split('T')[0];
  const partes = limpa.split('-');
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : limpa;
}