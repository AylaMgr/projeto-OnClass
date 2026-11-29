import { PartialType } from '@nestjs/swagger';
import { CreateFrequenciaDto } from './create-frequencia.dto.js';

export class UpdateFrequenciaDto extends PartialType(CreateFrequenciaDto) {}
