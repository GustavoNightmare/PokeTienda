import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-registrar-usuario',
  styleUrl: './registrar-usuario.css',
  templateUrl: './registrar-usuario.html',
})
export class RegistrarUsuario {
  protected readonly completado = signal(false);
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    usuario: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30), Validators.pattern(/\S/)]],
    contrasena: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128), Validators.pattern(/\S/)]],
    confirmacion: ['', Validators.required],
    nombre: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    edad: [null as number | null, [Validators.required, Validators.min(0), Validators.max(120), Validators.pattern(/^\d+$/)]],
  }, {
    validators: (grupo) => grupo.get('contrasena')?.value === grupo.get('confirmacion')?.value
      ? null : { contrasenasDistintas: true },
  });
  protected readonly campos = this.formulario.controls;

  protected invalido(campo: keyof typeof this.campos): boolean {
    const control = this.campos[campo];
    return control.touched && (control.invalid ||
      (campo === 'confirmacion' && this.formulario.hasError('contrasenasDistintas')));
  }

  protected registrar(): void {
    this.completado.set(false);
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;

    // shortcut: solo valida la demostración; crear la cuenta cuando exista la API de registro.
    this.formulario.reset();
    this.completado.set(true);
  }
}
