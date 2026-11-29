import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

export interface MenuItem {
  label: string;
  rota: string;
  icone: 'inicio' | 'analises' | 'frequencia' | 'relatorio';
  perfis: string[];
  badge?: number;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  @Input() aberta = false;
  @Input() perfil: 'SECRETARIA' | 'PROFESSOR' | 'ADMIN' | 'ALUNO' = 'SECRETARIA';
  @Output() fechar = new EventEmitter<void>();

  constructor(private router: Router) {}

  itensMenu: MenuItem[] = [
    // --- PERFIL SECRETARIA / ADMIN ---
    {
      label: 'Página Inicial',
      rota: '/secretaria/dashboard',
      icone: 'inicio',
      perfis: ['SECRETARIA', 'ADMIN'],
    },
    {
      label: 'Análises',
      rota: '/secretaria/analises-manuais',
      icone: 'analises',
      perfis: ['SECRETARIA', 'ADMIN'],
    },
    {
      label: 'Acompanhamento de Frequência',
      rota: '/secretaria/acompanhamento',
      icone: 'frequencia',
      perfis: ['SECRETARIA', 'ADMIN'],
    },
    {
      label: 'Relatório',
      rota: '/secretaria/relatorios',
      icone: 'relatorio',
      perfis: ['SECRETARIA', 'ADMIN'],
    },

    // --- PERFIL PROFESSOR ---
    {
      label: 'Página Inicial',
      rota: '/professor/dashboard',
      icone: 'inicio',
      perfis: ['PROFESSOR'],
    },
    {
      label: 'Acompanhamento de Frequência',
      rota: '/professor/acompanhamento',
      icone: 'frequencia',
      perfis: ['PROFESSOR'],
    },
    {
      label: 'Relatório',
      rota: '/professor/relatorios',
      icone: 'relatorio',
      perfis: ['PROFESSOR'],
    },

    // --- PERFIL ALUNO ---
    {
      label: 'Página Inicial',
      rota: '/aluno/dashboard',
      icone: 'inicio',
      perfis: ['ALUNO'],
    },
    {
      label: 'Acompanhamento de Frequência',
      rota: '/aluno/acompanhamento',
      icone: 'frequencia',
      perfis: ['ALUNO'],
    },
  ];

  get menuFiltrado(): MenuItem[] {
    return this.itensMenu.filter((item) => item.perfis.includes(this.perfil));
  }

  onFechar(): void {
    this.fechar.emit();
  }

  sair(): void {
    localStorage.clear();
    sessionStorage.clear();
    this.fechar.emit();
    this.router.navigate(['/login']);
  }
}