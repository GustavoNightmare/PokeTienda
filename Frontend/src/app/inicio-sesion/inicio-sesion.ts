import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ValidarUsuario } from '../servicios/validar-usuario';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-inicio-sesion',
  styleUrl: './inicio-sesion.css',
  templateUrl: './inicio-sesion.html',
})
export class InicioSesion {
  private readonly fb = inject(FormBuilder);
  private readonly usuarioService = inject(ValidarUsuario);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly errorLogin = signal('');
  protected readonly formulario = this.fb.nonNullable.group({
    usuario: ['', [Validators.required, Validators.pattern(/\S/)]],
    contrasena: ['', [Validators.required]],
  });

  protected invalido(campo: 'usuario' | 'contrasena'): boolean {
    const control = this.formulario.controls[campo];
    return control.touched && control.invalid;
  }

  protected usarCuentaDemo(usuario: string, contrasena: string): void {
    this.formulario.setValue({ usuario, contrasena });
    this.errorLogin.set('');
  }

  protected iniciar(): void {
    this.errorLogin.set('');
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;

    const { usuario, contrasena } = this.formulario.getRawValue();
    const res = this.usuarioService.iniciarSesion(usuario, contrasena);
    if (!res.ok) {
      this.errorLogin.set(res.error ?? 'No se pudo iniciar sesión.');
      return;
    }

    // Si un guard nos envió aquí, volvemos a la página que el usuario quería ver.
    const volverA = this.route.snapshot.queryParamMap.get('volverA');
    const destinoPorRol = res.usuario?.rol === 'admin' ? '/admin' : '/catalogo';
    this.router.navigateByUrl(volverA?.startsWith('/') ? volverA : destinoPorRol);
  }
}
