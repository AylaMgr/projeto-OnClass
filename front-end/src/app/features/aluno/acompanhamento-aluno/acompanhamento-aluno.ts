import { Component } from '@angular/core';
import { AcompanhamentoViewComponent } from '../../../shared/components/acompanhamento-view/acompanhamento-view';

@Component({
  selector: 'app-acompanhamento-aluno',
  standalone: true,
  imports: [AcompanhamentoViewComponent],
  template: `<app-acompanhamento-view perfil="ALUNO"></app-acompanhamento-view>`
})
export class AcompanhamentoAlunoComponent {}