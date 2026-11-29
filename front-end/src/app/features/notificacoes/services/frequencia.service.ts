import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class FrequenciaService {
  private readonly apiUrl = 'http://localhost:3000';

  constructor(private http: HttpClient) {}

 private getHeaders(): HttpHeaders {
    const token =
      typeof window !== 'undefined' && typeof localStorage !== 'undefined'
        ? localStorage.getItem('token') || ''
        : '';

    return new HttpHeaders({
      Authorization: token ? `Bearer ${token}` : '',
    });
  }
  
  // 1. Turmas disponíveis conforme o perfil (Secretaria: todas | Professor: apenas suas turmas)
 listarTurmas(perfil: 'SECRETARIA' | 'PROFESSOR', usuarioId = ''): Observable<any[]> {
    const params = new HttpParams().set('role', perfil).set('usuarioId', usuarioId);
    return this.http.get<any[]>(`${this.apiUrl}/frequencia/turmas`, {
      headers: this.getHeaders(),
      params
    });
  }

  // 2. Grade de chamada e KPIs de uma turma/mês
  buscarFrequenciaTurma(turmaId: string | number, mes: string, busca = ''): Observable<any> {
    const params = new HttpParams().set('mes', mes).set('busca', busca);
    return this.http.get<any>(`${this.apiUrl}/frequencia/turma/${turmaId}`, { params });
  }

  // 3. Dossiê individual de um aluno (usado na Secretaria, Professor e direto pelo Aluno logado)
  buscarDossieAluno(alunoId: string | number, mes: string): Observable<any> {
    const params = new HttpParams().set('mes', mes);
    return this.http.get<any>(`${this.apiUrl}/frequencia/aluno/${alunoId}`, { params });
  }

  // 4. Histórico de relatórios baixados (Exclusivo Secretaria)
  listarLogsRelatorios(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/relatorios/historico-downloads`);
  }
  // 5. Notificações sininho
  enviarNotificacaoAviso(payload: any): Observable<any> {
  return this.http.post(`${this.apiUrl}/notificar-aluno`, payload, { headers: this.getHeaders() });
}
}