import { Component } from '@angular/core';
import { RelatoriosViewComponent } from '../../../shared/components/relatorios-view/relatorios-view';

@Component({
  selector: 'app-relatorios-prof',
  standalone: true,
  imports: [RelatoriosViewComponent],
  template: `<app-relatorios-view perfil="PROFESSOR"></app-relatorios-view>`
})
export class RelatoriosProfComponent {}