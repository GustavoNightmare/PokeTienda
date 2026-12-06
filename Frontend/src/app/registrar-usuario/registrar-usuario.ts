import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ValidarUsuario } from '../servicios/validar-usuario';
import { EntradaValidada } from '../entrada-validada';
import { NOMBRE_PERSONA, NOMBRE_USUARIO, SOLO_DIGITOS } from '../validaciones-formulario';

@Component({
  imports: [ReactiveFormsModule, RouterLink, EntradaValidada],
  selector: 'app-registrar-usuario',
  styleUrl: './registrar-usuario.css',
  templateUrl: './registrar-usuario.html',
})
export class RegistrarUsuario {
  private readonly usuarioService = inject(ValidarUsuario);

  protected readonly completado = signal(false);
  protected readonly errorRegistro = signal('');
  protected readonly enviando = signal(false);
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    usuario: ['', [Validators.required, Validators.pattern(NOMBRE_USUARIO)]],
    contrasena: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128), Validators.pattern(/\S/)]],
    confirmacion: ['', Validators.required],
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100), Validators.pattern(NOMBRE_PERSONA)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    edad: ['', [Validators.required, Validators.min(0), Validators.max(120), Validators.pattern(SOLO_DIGITOS)]],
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

  protected async registrar(): Promise<void> {
    this.completado.set(false);
    this.errorRegistro.set('');
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid || this.enviando()) return;

    const datos = this.formulario.getRawValue();
    this.enviando.set(true);
    const res = await this.usuarioService.registrar({
      usuario: datos.usuario,
      contrasena: datos.contrasena,
      nombre: datos.nombre,
      correo: datos.correo,
      edad: Number(datos.edad),
    });
    this.enviando.set(false);

    if (!res.ok) {
      this.errorRegistro.set(res.error ?? 'No se pudo completar el registro.');
      return;
    }

    this.formulario.reset();
    this.completado.set(true);
  }
}
