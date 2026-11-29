import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-action-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop" *ngIf="aberto" (click)="fechar.emit()">
      <div class="modal-card" (click)="$event.stopPropagation()">
        <h3>{{ titulo }}</h3>
        <small class="sub">{{ subtitulo }}</small>

        <div class="destaque-box" *ngIf="destaque">{{ destaque }}</div>

        <ng-container *ngIf="mostrarMensagem">
          <label *ngIf="labelCampo">{{ labelCampo }}</label>
          <textarea rows="4" [(ngModel)]="mensagem"></textarea>
        </ng-container>

        <p class="nota" *ngIf="notaRodape">{{ notaRodape }}</p>

        <div class="modal-actions">
          <button *ngIf="textoCancelar" type="button" class="btn-cancel" (click)="fechar.emit()">{{ textoCancelar }}</button>
          <button type="button" class="btn-confirm" [class.full]="!textoCancelar" (click)="confirmar.emit(mensagem)">
            {{ textoConfirmar }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
    .modal-card { background: #fff; border-radius: 16px; padding: 24px; width: 100%; max-width: 440px; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.15); }
    h3 { margin: 0; font-size: 1.25rem; color: #001e54; }
    .sub { color: #64748b; font-size: 0.85rem; margin-top: -6px; }
    .destaque-box { background: #eef4f8; padding: 14px; border-radius: 10px; font-weight: 600; font-size: 0.88rem; color: #001e54; }
    label { font-size: 0.82rem; font-weight: 700; color: #1e293b; }
    textarea { width: 100%; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px; font-family: inherit; font-size: 0.88rem; resize: vertical; box-sizing: border-box; }
    .nota { font-size: 0.78rem; color: #64748b; margin: 0; }
    .modal-actions { display: flex; gap: 10px; margin-top: 6px; }
    button { flex: 1; padding: 10px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 0.88rem; }
    .btn-cancel { background: #fff; border: 1px solid #cbd5e1; color: #334155; }
    .btn-confirm { background: #001e54; border: none; color: #fff; }
  `]
})
export class ActionModalComponent {
  @Input() aberto = false;
  @Input() titulo = '';
  @Input() subtitulo = '';
  @Input() destaque = '';
  @Input() mostrarMensagem = false;
  @Input() labelCampo = '';
  @Input() mensagem = '';
  @Input() notaRodape = '';
  @Input() textoCancelar = 'Cancelar';
  @Input() textoConfirmar = 'Confirmar';
  @Output() fechar = new EventEmitter<void>();
  @Output() confirmar = new EventEmitter<string>();
}