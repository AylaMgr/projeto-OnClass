import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  HostListener,
  ElementRef,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

export interface ItemSininho {
  id: string;
  tipo: string;
  prioridade?: 'ALTA' | 'NORMAL';
  categoria?: string;
  dataEvento?: string;
  titulo: string;
  mensagem: string;
  dataHora?: string;
  rotaDestino?: string;
}

@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <header class="wl-top-bar">
      <!-- Lado Esquerdo: Menu / Voltar + Identificação -->
      <div class="wl-header-left">
        @if (mostrarMenu) {
          <button
            type="button"
            class="wl-icon-btn"
            title="Abrir menu"
            (click)="menuClick.emit()">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
        } @else if (mostrarVoltar) {
          <button type="button" class="wl-icon-btn" (click)="voltarClick.emit()" [title]="backTitle">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
          </button>
        }

        @if (logoUrl) {
          <img [src]="logoUrl" alt="Logo" class="wl-logo" />
        }

        <div class="wl-header-info">
          <h1>{{ titulo }}</h1>
          <small>{{ subtitulo }}</small>
        </div>
      </div>

      <!-- Centro: Campo de Pesquisa -->
      @if (mostrarPesquisa) {
        <div class="wl-search-wrapper">
          <input
            type="text"
            [ngModel]="termoPesquisa"
            (ngModelChange)="termoPesquisaChange.emit($event)"
            [placeholder]="placeholder" />
        </div>
      }

      <!-- Lado Direito: Sininho Interativo + Ações Customizadas -->
      <div class="wl-header-right">
        <div class="wl-bell-wrapper">
          <button
            type="button"
            class="wl-icon-btn wl-bell-btn"
            (click)="alternarPainelNotificacoes()"
            title="Notificações e Alertas">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            @if (naoLidasCount > 0) {
              <span class="wl-bell-badge">{{ naoLidasCount > 9 ? '9+' : naoLidasCount }}</span>
            }
          </button>

          @if (painelAberto) {
            <div class="wl-notif-dropdown">
              <div class="wl-notif-header">
                <div>
                  <strong>Notificações</strong>
                  <small>{{ perfilAtualLabel }}</small>
                </div>
                <div class="wl-notif-header-actions">
                  <button type="button" class="wl-link-btn" (click)="marcarTodasComoLidas()" *ngIf="naoLidasCount > 0">
                    Marcar lidas
                  </button>
                  <button type="button" class="wl-link-btn" (click)="carregarNotificacoes()" title="Atualizar">
                    ↻
                  </button>
                </div>
              </div>

              @if (feedbackDisparo) {
                <div class="wl-notif-toast">{{ feedbackDisparo }}</div>
              }

              <div class="wl-notif-body">
                @if (carregandoNotificacoes) {
                  <div class="wl-notif-empty">Carregando alertas...</div>
                } @else if (notificacoes.length === 0) {
                  <div class="wl-notif-empty">Nenhum aviso ou pendência no momento.</div>
                } @else {
                  @for (item of notificacoes; track item.id) {
                    <div
                      class="wl-notif-item"
                      [class.unread]="!isLida(item.id)"
                      [class.sinistro]="item.tipo === 'SINISTRO_COLETIVO'"
                      (click)="abrirNotificacao(item)">
                      <div class="wl-notif-item-top">
                        <span class="wl-notif-title">{{ item.titulo }}</span>
                        <span class="wl-notif-time">{{ formatarHora(item.dataHora) }}</span>
                      </div>
                      <p class="wl-notif-msg">{{ item.mensagem }}</p>

                      @if (item.tipo === 'SINISTRO_COLETIVO' && podeDispararSinistro) {
                        <button
                          type="button"
                          class="wl-sinistro-action-btn"
                          [disabled]="disparandoSinistroId === item.id"
                          (click)="dispararAlertaSinistro($event, item)">
                          {{ disparandoSinistroId === item.id ? 'Enviando...' : '📢 Notificar todos os alunos agora' }}
                        </button>
                      }
                    </div>
                  }
                }
              </div>
            </div>
          }
        </div>

        <ng-content></ng-content>
      </div>
    </header>
  `,
  styles: [`
    .wl-top-bar {
      background-color: var(--navbar-bg, #001F54) !important;
      color: #ffffff;
      height: 64px;
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
      transition: background-color 0.3s ease;
      position: relative;
      z-index: 1000;
    }

    .wl-header-left,
    .wl-header-right {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .wl-logo {
      height: 32px;
      width: auto;
      object-fit: contain;
      border-radius: 4px;
    }

    .wl-icon-btn {
      background: transparent;
      border: none;
      color: #ffffff;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 6px;
      border-radius: 8px;
      transition: background-color 0.2s ease;
    }

    .wl-icon-btn:hover {
      background-color: rgba(255, 255, 255, 0.14);
    }

    .wl-bell-wrapper {
      position: relative;
    }

    .wl-bell-btn {
      position: relative;
    }

    .wl-bell-badge {
      position: absolute;
      top: 1px;
      right: 1px;
      min-width: 17px;
      height: 17px;
      padding: 0 4px;
      border-radius: 999px;
      background: #ef4444;
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1.5px solid var(--navbar-bg, #001F54);
    }

    .wl-notif-dropdown {
      position: absolute;
      right: 0;
      top: 44px;
      width: 360px;
      max-width: calc(100vw - 24px);
      background: #ffffff;
      color: #1e293b;
      border-radius: 14px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 18px 38px rgba(15, 23, 42, 0.22);
      overflow: hidden;
      z-index: 1100;
    }

    .wl-notif-header {
      padding: 12px 16px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .wl-notif-header strong {
      display: block;
      font-size: 14px;
      color: #0f172a;
    }

    .wl-notif-header small {
      display: block;
      font-size: 11px;
      color: #64748b;
    }

    .wl-notif-header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .wl-link-btn {
      background: transparent;
      border: none;
      color: #2563eb;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      padding: 2px 6px;
      border-radius: 6px;
    }

    .wl-link-btn:hover {
      background: #eff6ff;
    }

    .wl-notif-toast {
      padding: 8px 14px;
      background: #dcfce7;
      color: #166534;
      font-size: 12px;
      font-weight: 600;
      border-bottom: 1px solid #bbf7d0;
    }

    .wl-notif-body {
      max-height: 390px;
      overflow-y: auto;
    }

    .wl-notif-empty {
      padding: 28px 16px;
      text-align: center;
      font-size: 13px;
      color: #64748b;
    }

    .wl-notif-item {
      padding: 12px 16px;
      border-bottom: 1px solid #f1f5f9;
      cursor: pointer;
      transition: background-color 0.15s ease;
    }

    .wl-notif-item:hover {
      background: #f8fafc;
    }

    .wl-notif-item.unread {
      background: #eff6ff;
    }

    .wl-notif-item.sinistro {
      background: #fef2f2;
      border-left: 4px solid #dc2626;
    }

    .wl-notif-item-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 4px;
    }

    .wl-notif-title {
      font-size: 12.5px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.3;
    }

    .wl-notif-time {
      font-size: 10.5px;
      color: #64748b;
      white-space: nowrap;
    }

    .wl-notif-msg {
      margin: 0;
      font-size: 12px;
      color: #475569;
      line-height: 1.4;
    }

    .wl-sinistro-action-btn {
      margin-top: 8px;
      width: 100%;
      padding: 7px 10px;
      border: none;
      border-radius: 8px;
      background: #dc2626;
      color: #ffffff;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .wl-sinistro-action-btn:hover:not(:disabled) {
      background: #b91c1c;
    }

    .wl-sinistro-action-btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    .wl-header-info {
      display: flex;
      flex-direction: column;
      line-height: 1.25;
    }

    .wl-header-info h1 {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: #ffffff;
    }

    .wl-header-info small {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.82);
    }

    .wl-search-wrapper {
      flex: 1;
      max-width: 460px;
      margin: 0 20px;
    }

    .wl-search-wrapper input {
      width: 100%;
      height: 36px;
      border-radius: 999px;
      border: none;
      background-color: #ffffff;
      padding: 0 18px;
      font-size: 13px;
      color: #1e293b;
      text-align: center;
      outline: none;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }

    .wl-search-wrapper input::placeholder {
      color: #64748b;
    }
  `],
})
export class TopBarComponent implements OnInit {
  @Input() mostrarMenu = false;
  @Output() menuClick = new EventEmitter<void>();
  @Input() titulo = '';
  @Input() subtitulo = '';
  @Input() logoUrl?: string;
  @Input() placeholder = 'Pesquisar...';
  @Input() backTitle = 'Voltar';
  @Input() mostrarVoltar = true;
  @Input() mostrarPesquisa = true;
  @Input() termoPesquisa = '';

  @Output() termoPesquisaChange = new EventEmitter<string>();
  @Output() voltarClick = new EventEmitter<void>();
  @Output() notificacoesClick = new EventEmitter<void>();

  painelAberto = false;
  carregandoNotificacoes = false;
  notificacoes: ItemSininho[] = [];
  lidasIds = new Set<string>();
  disparandoSinistroId: string | null = null;
  feedbackDisparo = '';

  constructor(
    private readonly http: HttpClient,
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly elRef: ElementRef,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.carregarLidasStorage();
    this.carregarNotificacoes();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.painelAberto && !this.elRef.nativeElement.contains(event.target)) {
      this.painelAberto = false;
    }
  }

  private obterDadosUsuario(): any {
    const authAny = this.authService as any;
    if (typeof authAny.getUsuario === 'function') return authAny.getUsuario() || {};
    if (typeof authAny.getUser === 'function') return authAny.getUser() || {};
    if (authAny.currentUser) return authAny.currentUser;

    try {
      const userJson = localStorage.getItem('usuario') || localStorage.getItem('user');
      if (userJson) return JSON.parse(userJson);

      const token = this.authService.getToken();
      if (token && token.split('.').length === 3) {
        return JSON.parse(atob(token.split('.')[1]));
      }
    } catch {
      // ignora erro de parse
    }
    return {};
  }

  get perfilAtual(): string {
    const u = this.obterDadosUsuario();
    return String(u.role || 'ALUNO').toUpperCase();
  }

  get perfilAtualLabel(): string {
    if (this.perfilAtual === 'SECRETARIA') return 'Secretaria Escolar';
    if (this.perfilAtual === 'PROFESSOR') return 'Portal do Professor';
    return 'Portal do Aluno';
  }

  get podeDispararSinistro(): boolean {
    return this.perfilAtual === 'SECRETARIA' || this.perfilAtual === 'PROFESSOR' || this.perfilAtual === 'ADMIN';
  }

  get naoLidasCount(): number {
    return this.notificacoes.filter((n) => !this.lidasIds.has(n.id)).length;
  }

  private getStorageKey(): string {
    const u = this.obterDadosUsuario();
    return `onclass_notif_lidas_${u.id || u.sub || this.perfilAtual}`;
  }

  private carregarLidasStorage(): void {
    try {
      const salvo = localStorage.getItem(this.getStorageKey());
      if (salvo) {
        this.lidasIds = new Set<string>(JSON.parse(salvo));
      }
    } catch {
      this.lidasIds = new Set<string>();
    }
  }

  private salvarLidasStorage(): void {
    try {
      localStorage.setItem(this.getStorageKey(), JSON.stringify(Array.from(this.lidasIds)));
    } catch {
      // ignora erro de quota
    }
  }

  isLida(id: string): boolean {
    return this.lidasIds.has(id);
  }

  marcarTodasComoLidas(): void {
    for (const item of this.notificacoes) {
      this.lidasIds.add(item.id);
    }
    this.salvarLidasStorage();
  }

  alternarPainelNotificacoes(): void {
    this.painelAberto = !this.painelAberto;
    this.notificacoesClick.emit();
    if (this.painelAberto) {
      this.carregarNotificacoes();
    }
  }

  carregarNotificacoes(): void {
    const token = this.authService.getToken();
    if (!token) return;

    this.carregandoNotificacoes = true;
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });

    this.http.get<any>('http://localhost:3000/notificacoes/painel', { headers }).subscribe({
      next: (res) => {
        this.notificacoes = res?.itens || [];
        this.carregandoNotificacoes = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.carregandoNotificacoes = false;
        this.cdr.detectChanges();
      },
    });
  }

  abrirNotificacao(item: ItemSininho): void {
    this.lidasIds.add(item.id);
    this.salvarLidasStorage();
    this.painelAberto = false;
    if (item.rotaDestino) {
      this.router.navigateByUrl(item.rotaDestino);
    }
  }

  dispararAlertaSinistro(event: MouseEvent, item: ItemSininho): void {
    event.stopPropagation();
    const token = this.authService.getToken();
    if (!token) return;

    this.disparandoSinistroId = item.id;
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });

    const payload = {
      titulo: item.titulo.replace('⚠️ Alerta de Sinistro:', '⚠️ Comunicado Preventivo:'),
      mensagem:
        'Identificamos ocorrências coletivas na cidade hoje. Caso sua ausência tenha sido causada por esse evento, registre sua justificativa no portal.',
      categoria: item.categoria,
      dataEvento: item.dataEvento,
    };

    this.http
      .post<any>('http://localhost:3000/notificacoes/disparar-alerta-sinistro', payload, { headers })
      .subscribe({
        next: (res) => {
          this.disparandoSinistroId = null;
          this.lidasIds.add(item.id);
          this.salvarLidasStorage();
          this.feedbackDisparo = res?.mensagem || 'Alerta preventivo enviado aos alunos!';
          this.cdr.detectChanges();
          setTimeout(() => {
            this.feedbackDisparo = '';
            this.cdr.detectChanges();
          }, 4000);
        },
        error: () => {
          this.disparandoSinistroId = null;
          this.cdr.detectChanges();
        },
      });
  }

  formatarHora(dataIso?: string): string {
    if (!dataIso) return '';
    const dt = new Date(dataIso);
    if (isNaN(dt.getTime())) return '';
    return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  }
}