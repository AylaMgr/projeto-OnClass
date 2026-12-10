import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { FrequenciaService } from './frequencia.service.js';

@Controller('frequencia')
export class FrequenciaController {
  constructor(private readonly frequenciaService: FrequenciaService) {}

  @Get('turmas')
  listarTurmas(@Query('usuarioId') usuarioId?: string, @Query('role') role?: string) {
    return this.frequenciaService.listarTurmas(usuarioId, role);
  }

  @Get('turma/:turmaId')
  buscarFrequenciaTurma(
    @Param('turmaId') turmaId: string,
    @Query('mes') mes = '2026-11',
    @Query('busca') busca = '',
  ) {
    return this.frequenciaService.buscarFrequenciaTurma(decodeURIComponent(turmaId), mes, busca);
  }

  @Get('analise-chatbot')
  analisarChatbot(
    @Query('mes') mes = '2026-11',
    @Query('turmaId') turmaId = 'TODAS',
  ) {
    return this.frequenciaService.obterDadosChatbot(mes, decodeURIComponent(turmaId));
  }

  @Get('aluno/:alunoId')
  buscarDossieAluno(@Param('alunoId') alunoId: string, @Query('mes') mes = '2026-11') {
    return this.frequenciaService.buscarDossieAluno(alunoId, mes);
  }

  @Post('notificar-aluno')
  notificarAluno(@Body() body: any) {
  return this.frequenciaService.criarAvisoFrequencia(body);
}
}