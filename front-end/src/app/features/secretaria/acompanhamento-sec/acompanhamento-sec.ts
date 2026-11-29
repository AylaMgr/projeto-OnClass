import { Component } from '@angular/core';
import { AcompanhamentoViewComponent } from '../../../shared/components/acompanhamento-view/acompanhamento-view';

@Component({
  selector: 'app-acompanhamento-sec',
  standalone: true,
  imports: [AcompanhamentoViewComponent],
  template: `<app-acompanhamento-view perfil="SECRETARIA"></app-acompanhamento-view>`
})
export class AcompanhamentoSecComponent {}