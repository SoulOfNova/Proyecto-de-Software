import { Injectable } from '@angular/core';

export interface ItemCompra {
  id: number;
  entidad: string;
  valorCuota: number;
  /** true = Coop Belén compra esta cartera y la cuota se libera */
  seleccionada: boolean;
}

export interface ItemDescuento {
  concepto: string;
  valor: number;
}

export interface DatosPensionado {
  valorPension: number | null;
  salud: number | null;
  totalDeducidos: number | null;
  netoGirado: number | null;
  capacidadBaseLey1527: number | null;
  comprasCartera: ItemCompra[];
  /** Descuentos que no son préstamos (afiliaciones, etc.): no se pueden comprar */
  otrosDescuentos: ItemDescuento[];
  totalCuotasLiberadas: number;
  capacidadTotalConCompra: number | null;
}

export interface PasosLey1527 {
  ingresoNetoBase: number;
  capacidadMaximaLegal: number;
  descuentosLibranzaActuales: number;
  capacidadBaseLibre: number;
}

@Injectable({
  providedIn: 'root'
})
export class OcrParserService {

  /**
   * Un monto es "$ 1,234,567.00" o, si el OCR perdió el "$", un número con
   * separadores de miles / decimales. Los números sueltos (cuentas, radicados,
   * años) no cuentan como monto.
   */
  private static readonly MONTO =
    /\$\s*\d(?:[\d.,]*\d)?|\b\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?\b|\b\d+[.,]\d{2}\b/g;

  /** Palabras que abren un renglón de la tabla (se toma la última antes del monto). */
  private static readonly CLAVE =
    /VALOR\s*PENSION|TOTAL\s*DEVENGADOS|TOTAL\s*DEDUCIDOS|NETO\s*GIRADO|SALUD|DESCUENTOS?\s+PR[A-Z]?ST[A-Z]*|DESCUENTOS?\s+[A-Z]+/g;

  /** Dónde termina el texto de una entidad que el OCR dejó después del monto. */
  private static readonly CORTE =
    /DESCUENTO|SALUD|TOTAL|NETO|ESTADO|VALOR|DEVENGADOS|DEDUCIDOS|SE EXPIDE|SU FUTURO|COLPENSIONES|CERTIFICADO|§/;

  /** Máximo de palabras que se recuperan después de un monto. */
  private static readonly MAX_PALABRAS_DESPUES = 5;

  private limpiarNumero(monto: string | undefined): number | null {
    if (!monto) return null;

    let texto = monto.replace(/\$/g, '').trim();

    // Centavos (",00" o ".00"): se descartan antes de quitar la puntuación de miles
    texto = texto.replace(/[.,]\d{2}$/, '');

    const digitos = texto.replace(/\D/g, '');
    const numero = parseInt(digitos, 10);

    return isNaN(numero) ? null : numero;
  }

  /** Mayúsculas, sin tildes, homóglifos griegos corregidos y todo en una sola línea. */
  private normalizar(texto: string): string {
    return texto
      .replace(/\u039C/g, 'M')   // Μ griega
      .replace(/\u039F/g, 'O')   // Ο griega
      .replace(/\u0391/g, 'A')   // Α griega
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/---\s*PAGINA\s*\d+[^-]*---/g, ' § ')
      .replace(/[\u00A0\u2007\u202F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private limpiarEntidad(texto: string): string {
    return texto
      .replace(/[^A-Z0-9\s./&-]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[\s.\-/&]+/, '')
      .replace(/[\s\-/&]+$/, '')
      .trim();
  }

  private textoDespuesDelMonto(texto: string, desde: number, hasta: number | undefined): string {
    let despues = texto.slice(desde, hasta ?? texto.length);
    const corte = despues.search(OcrParserService.CORTE);
    if (corte >= 0) despues = despues.slice(0, corte);
    return despues.trim().split(' ').slice(0, OcrParserService.MAX_PALABRAS_DESPUES).join(' ');
  }

  public procesarTextoDocumento(textoOriginal: string): DatosPensionado {
    const texto = this.normalizar(textoOriginal);

    let valorPension: number | null = null;
    let totalDevengados: number | null = null;
    let salud: number | null = null;
    let totalDeducidos: number | null = null;
    let netoGirado: number | null = null;

    const comprasCartera: ItemCompra[] = [];
    const otrosDescuentos: ItemDescuento[] = [];

    const montos = [...texto.matchAll(OcrParserService.MONTO)];
    let finAnterior = 0;

    montos.forEach((m, i) => {
      const inicio = m.index ?? 0;
      const etiqueta = texto.slice(finAnterior, inicio);
      finAnterior = inicio + m[0].length;

      const valor = this.limpiarNumero(m[0]);
      if (valor === null) return;

      // Última palabra clave antes del monto = el renglón al que pertenece
      const claves = [...etiqueta.matchAll(OcrParserService.CLAVE)];
      const clave = claves[claves.length - 1];
      if (!clave) return;

      const nombreClave = clave[0].replace(/\s+/g, ' ');
      const restoEtiqueta = etiqueta.slice((clave.index ?? 0) + clave[0].length);

      if (/^VALOR ?PENSION/.test(nombreClave)) {
        if (valorPension === null) valorPension = valor;
      } else if (/^TOTAL ?DEVENGADOS/.test(nombreClave)) {
        if (totalDevengados === null) totalDevengados = valor;
      } else if (/^TOTAL ?DEDUCIDOS/.test(nombreClave)) {
        if (totalDeducidos === null) totalDeducidos = valor;
      } else if (/^NETO ?GIRADO/.test(nombreClave)) {
        if (netoGirado === null) netoGirado = valor;
      } else if (nombreClave === 'SALUD') {
        if (salud === null) salud = valor;
      } else if (/^DESCUENTOS?/.test(nombreClave)) {
        // Si el OCR dejó parte del nombre después del monto, se recupera aquí
        const despues = this.textoDespuesDelMonto(texto, finAnterior, montos[i + 1]?.index);

        if (/^DESCUENTOS? PR/.test(nombreClave)) {
          if (valor > 0) {
            comprasCartera.push({
              id: comprasCartera.length + 1,
              entidad: this.limpiarEntidad(`${restoEtiqueta} ${despues}`) || 'DESCUENTO PRESTAMO',
              valorCuota: valor,
              seleccionada: true
            });
          }
        } else if (valor > 0) {
          const tipo = nombreClave.replace(/^DESCUENTOS? /, '');
          otrosDescuentos.push({
            concepto: this.limpiarEntidad(`${tipo} ${restoEtiqueta} ${despues}`) || 'OTRO DESCUENTO',
            valor
          });
        }
      }
    });

    return this.recalcular({
      valorPension: valorPension ?? totalDevengados,
      salud,
      totalDeducidos,
      netoGirado,
      capacidadBaseLey1527: null,
      comprasCartera,
      otrosDescuentos,
      totalCuotasLiberadas: 0,
      capacidadTotalConCompra: null
    });
  }

  /**
   * Pasos de la Ley 1527 (HU-03, CA-3.1). Devuelve null si faltan datos.
   */
  public calcularPasos(datos: DatosPensionado): PasosLey1527 | null {
    if (datos.valorPension === null || datos.totalDeducidos === null) return null;

    const salud = datos.salud ?? 0;
    const ingresoNetoBase = datos.valorPension - salud;
    const capacidadMaximaLegal = Math.floor(ingresoNetoBase / 2);
    const descuentosLibranzaActuales = datos.totalDeducidos - salud;

    return {
      ingresoNetoBase,
      capacidadMaximaLegal,
      descuentosLibranzaActuales,
      capacidadBaseLibre: capacidadMaximaLegal - descuentosLibranzaActuales
    };
  }

  /**
   * Recalcula capacidades según las compras de cartera seleccionadas.
   * Se llama al procesar el documento y cada vez que el analista marca o desmarca una compra.
   * La capacidad base puede ser negativa (el pensionado ya supera el 50 %):
   * en ese caso las cuotas liberadas primero cubren el déficit.
   */
  public recalcular(datos: DatosPensionado): DatosPensionado {
    datos.totalCuotasLiberadas = datos.comprasCartera
      .filter(c => c.seleccionada)
      .reduce((suma, c) => suma + c.valorCuota, 0);

    const pasos = this.calcularPasos(datos);
    datos.capacidadBaseLey1527 = pasos ? pasos.capacidadBaseLibre : null;
    datos.capacidadTotalConCompra = datos.capacidadBaseLey1527 !== null
      ? datos.capacidadBaseLey1527 + datos.totalCuotasLiberadas
      : null;

    return datos;
  }

  /**
   * Cruces entre rubros para detectar lecturas erróneas del OCR.
   * Devuelve mensajes de aviso (lista vacía = todo cuadra).
   */
  public validarCoherencia(datos: DatosPensionado): string[] {
    const avisos: string[] = [];

    if (datos.totalDeducidos !== null) {
      const suma =
        (datos.salud ?? 0) +
        datos.comprasCartera.reduce((s, c) => s + c.valorCuota, 0) +
        datos.otrosDescuentos.reduce((s, d) => s + d.valor, 0);

      if (suma !== datos.totalDeducidos) {
        avisos.push(
          'La suma de los rubros detectados no coincide con el Total deducidos del documento. ' +
          'Revisa que no falte o sobre algún descuento.'
        );
      }
    }

    if (datos.valorPension !== null && datos.totalDeducidos !== null && datos.netoGirado !== null) {
      if (datos.valorPension - datos.totalDeducidos !== datos.netoGirado) {
        avisos.push('Pensión menos deducidos no coincide con el Neto girado del documento.');
      }
    }

    return avisos;
  }
}
