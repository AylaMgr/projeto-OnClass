import { Routes } from '@angular/router';

// Autenticação
import { LoginComponent } from './features/login/login';

// Aluno
import { Dashboard } from './features/aluno/dashboardAluno/dashboard';
import { AcompanhamentoAlunoComponent } from './features/aluno/acompanhamento-aluno/acompanhamento-aluno';

// Professor
import { DashboardP } from './features/professor/dashboardProf/dashboardP';
import { SolicitacoesProf } from './features/professor/solicitacoesProf/solicitacoesP';
import { AcompanhamentoProfComponent } from './features/professor/acompanhamento-prof/acompanhamento-prof';
import { RelatoriosProfComponent } from './features/professor/relatorios-prof/relatorios-prof';

// Secretaria
import { Dashboards } from './features/secretaria/dashboardSec/dashboardS';
import { SolicitacoesSec } from './features/secretaria/solicitacoesSec/solicitacoesS';
import { AnalisesManuais } from './features/secretaria/analisesManuais/analisesManuais';
import { AcompanhamentoSecComponent } from './features/secretaria/acompanhamento-sec/acompanhamento-sec';
import { RelatoriosSecComponent } from './features/secretaria/relatorios-sec/relatorios-sec';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },

  // Rotas do Aluno
  { path: 'aluno/dashboard', component: Dashboard },
  {path: 'aluno/acompanhamento', component: AcompanhamentoAlunoComponent },

  // Rotas do Professor
  { path: 'professor/dashboard', component: DashboardP },
  { path: 'professor/solicitacoes/:id', component: SolicitacoesProf },
  {path: 'professor/acompanhamento', component: AcompanhamentoProfComponent},
  {path: 'professor/relatorios', component: RelatoriosProfComponent},

  // Rotas da Secretaria
  { path: 'secretaria/dashboard', component: Dashboards },
  { path: 'secretaria/recebidos', component: AnalisesManuais },
  { path: 'secretaria/analises-manuais', component: AnalisesManuais },
  { path: 'secretaria/solicitacoes', component: SolicitacoesSec },
  { path: 'secretaria/solicitacao/:id', component: SolicitacoesSec },
  { path: 'secretaria/acompanhamento', component: AcompanhamentoSecComponent},
  { path: 'secretaria/relatorios', component: RelatoriosSecComponent},

  // Redirecionamentos
  { path: 'dashboard-aluno', redirectTo: 'aluno/dashboard', pathMatch: 'full' },
  { path: 'dashboard-secretaria', redirectTo: 'secretaria/dashboard', pathMatch: 'full' },
  { path: 'dashboard-professor', redirectTo: 'professor/dashboard', pathMatch: 'full' },
  { path: 'dashboardProfessor', redirectTo: 'professor/dashboard', pathMatch: 'full' },

  // Redirecionamento da URL antiga /admin-ti
  { path: 'admin-ti', redirectTo: 'admin', pathMatch: 'full' },

  // Nova rota centralizada do Admin Console
  {
    path: 'admin',
    loadChildren: () => import('./admin-console/admin.routes').then(m => m.ADMIN_ROUTES)
  }
];