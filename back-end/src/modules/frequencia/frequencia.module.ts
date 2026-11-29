import { Module } from '@nestjs/common';
import { FrequenciaService } from './frequencia.service.js';
import { FrequenciaController } from './frequencia.controller.js';

@Module({
  controllers: [FrequenciaController],
  providers: [FrequenciaService],
})
export class FrequenciaModule {}
