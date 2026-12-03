import { Directive, HostListener, input } from '@angular/core';

@Directive({ selector: 'input[entradaValidada]' })
export class EntradaValidada {
  readonly entradaValidada = input.required<'nombre' | 'entero' | 'usuario'>();

  private permitido(texto: string): boolean {
    switch (this.entradaValidada()) {
      case 'nombre': return /^[\p{L}\p{M} '\u2019-]*$/u.test(texto);
      case 'entero': return /^\d*$/.test(texto);
      case 'usuario': return /^[a-zA-Z0-9_.-]*$/.test(texto);
    }
  }

  @HostListener('beforeinput', ['$event'])
  antesDeEscribir(evento: InputEvent): void {
    if (!evento.isComposing && evento.data && !this.permitido(evento.data)) {
      evento.preventDefault();
    }
  }

  @HostListener('paste', ['$event'])
  alPegar(evento: ClipboardEvent): void {
    const texto = evento.clipboardData?.getData('text');
    if (texto && !this.permitido(texto)) evento.preventDefault();
  }
}
