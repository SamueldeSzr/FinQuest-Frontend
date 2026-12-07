import { Component, inject, signal } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FundoPaisagem } from '../../components/fundo-paisagem/fundo-paisagem';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-cadastro',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, FundoPaisagem],
  templateUrl: './cadastro.html',
  styleUrl: './cadastro.css'
})
export class Cadastro {
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  private authService = inject(AuthService);

  form: FormGroup = this.fb.group({
    nomePlayer: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(30)]],
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required, Validators.minLength(8)]]
  });

  carregando = signal(false);
  erro = signal('');
  etapa = signal<'form' | 'sucesso'>('form');
  verSenha = signal(false);

  /** Medidor simples: tamanho + mistura de tipos de caractere */
  forca() {
    const s: string = this.senhaCtrl.value ?? '';
    let nota = 0;
    if (s.length >= 8) nota++;
    if (s.length >= 12) nota++;
    if (/[a-z]/.test(s) && /[A-Z]/.test(s)) nota++;
    if (/\d/.test(s) && /[^A-Za-z0-9]/.test(s)) nota++;
    if (s.length < 8) nota = Math.min(nota, 1);
    const tabela = [
      { rotulo: 'muito fraca', cor: 'bg-fq-rosa',     dica: 'use pelo menos 8 caracteres' },
      { rotulo: 'fraca',       cor: 'bg-fq-rosa',     dica: 'misture maiúsculas e minúsculas' },
      { rotulo: 'média',       cor: 'bg-fq-moeda',   dica: 'junte número e símbolo' },
      { rotulo: 'boa',         cor: 'bg-fq-grama', dica: 'dá pra deixar ainda mais longa' },
      { rotulo: 'forte',       cor: 'bg-fq-grama', dica: 'ótima senha' },
    ];
    return { nota, ...tabela[nota] };
  }

  get nomeCtrl() { return this.form.get('nomePlayer')!; }
  get emailCtrl() { return this.form.get('email')!; }
  get senhaCtrl() { return this.form.get('senha')!; }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.carregando.set(true);
    this.erro.set('');

    const { nomePlayer, email, senha } = this.form.value;

    this.http.post(`${environment.apiUrl}/jogadores/cadastrar`, { nomePlayer, email, senha }).subscribe({
      next: () => {
        // Conta criada — faz login automaticamente
        this.authService.login(email, senha).subscribe({
          next: () => {
            this.carregando.set(false);
            this.router.navigate(['/dashboard']);
          },
          error: () => {
            this.carregando.set(false);
            this.router.navigate(['/login']);
          }
        });
      },
      error: (err) => {
        this.carregando.set(false);
        if (err.status === 0) {
          this.erro.set('Não conseguimos falar com o servidor. Ele pode estar acordando: espere uns 30 segundos e tente de novo.');
        } else if (err.status === 400) {
          this.erro.set('Algum campo está inválido. Confira os dados e tente de novo.');
        } else if (err.status === 409 || (err.error && String(err.error).toLowerCase().includes('unique'))) {
          this.erro.set('Este e-mail já tem conta. Tente entrar com ele.');
        } else {
          this.erro.set('Não deu pra criar a conta agora. Tente de novo.');
        }
      }
    });
  }
}
