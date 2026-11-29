import { Component } from '@angular/core';
import { AcompanhamentoViewComponent } from '../../../shared/components/acompanhamento-view/acompanhamento-view';

@Component({
  selector: 'app-acompanhamento-prof',
  standalone: true,
  imports: [AcompanhamentoViewComponent],
  template: `<app-acompanhamento-view perfil="PROFESSOR"></app-acompanhamento-view>`
})
export class AcompanhamentoProfComponent {}