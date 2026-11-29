import { Component } from '@angular/core';
import { RelatoriosViewComponent } from '../../../shared/components/relatorios-view/relatorios-view';

@Component({
  selector: 'app-relatorios-sec',
  standalone: true,
  imports: [RelatoriosViewComponent],
  template: `<app-relatorios-view perfil="SECRETARIA"></app-relatorios-view>`
})
export class RelatoriosSecComponent {}