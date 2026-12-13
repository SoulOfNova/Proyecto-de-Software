import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { createWorker } from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';

import {
  OcrParserService,
  DatosPensionado,
  ItemCompra,
  PasosLey1527
} from './ocr-parser.service';
import { DragDropDirective } from './directives/drag-drop.directive';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

type TabActiva = 'analisis' | 'texto' | 'json';
type OcrWorker = Awaited<ReturnType<typeof createWorker>>;

export interface Alerta {
  nivel: 'error' | 'aviso';
  texto: string;
}

/** Por debajo de este valor se detiene el cálculo y se pide revisión manual */
const CONFIANZA_MINIMA = 70;
const TIPOS_PERMITIDOS = ['application/pdf', 'image/png', 'image/jpeg'];
const EXTENSIONES_PERMITIDAS = /\.(pdf|png|jpe?g)$/i;

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule, MatProgressBarModule, DragDropDirective],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'Prototipo';

  private parserService = inject(OcrParserService);
  private formatoPesos = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
  });

  archivoSeleccionado: File | null = null;
  uploadProgress: number | null = null;
  textoExtraido: string = '';
  confianza: number = 0;

  datosJson: DatosPensionado | null = null;
  tabActiva: TabActiva = 'analisis';

  errorMensaje = '';
  alertas: Alerta[] = [];
  /** true = confianza baja o faltan campos obligatorios: no se muestra el cálculo */
  bloqueado = false;
  /** Segundos que tardó el último documento (meta: menos de 5 s) */
  tiempoProcesamiento: number | null = null;

  // ───────────── Carga de archivos ─────────────

  async onFileDropped(files: FileList): Promise<void> {
    if (!files || files.length === 0) return;
    await this.procesarArchivo(files[0]);
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    await this.procesarArchivo(input.files[0]);
  }

  private esArchivoPermitido(archivo: File): boolean {
    return TIPOS_PERMITIDOS.includes(archivo.type) || EXTENSIONES_PERMITIDAS.test(archivo.name);
  }

  private async procesarArchivo(archivo: File): Promise<void> {
    this.limpiarResultados();

    if (!this.esArchivoPermitido(archivo)) {
      this.quitarArchivo();
      this.errorMensaje = 'Formato no soportado. Sube un archivo PDF, PNG, JPG o JPEG.';
      return;
    }

    this.archivoSeleccionado = archivo;
    const inicio = performance.now();

    try {
      if (archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name)) {
        await this.procesarPdfMultipagina(archivo);
      } else {
        await this.procesarImagen(archivo);
      }
      this.tiempoProcesamiento = (performance.now() - inicio) / 1000;
    } catch (error) {
      console.error('Error al procesar el archivo: ', error);
      this.quitarArchivo();
      this.errorMensaje = 'No se pudo leer el documento. Prueba con otro archivo o con una imagen más nítida.';
    } finally {
      this.uploadProgress = null;
    }
  }

  private async procesarPdfMultipagina(archivoPdf: File): Promise<void> {
    this.uploadProgress = 5;

    const arrayBuffer = await archivoPdf.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const totalPaginas = pdf.numPages;

    let textoAcumulado = '';
    let sumaConfianzas = 0;
    let paginasLeidas = 0;

    // El worker de OCR solo se crea si alguna página es escaneada:
    // los PDF con texto nativo no pagan el costo de cargar Tesseract.
    let worker: OcrWorker | null = null;

    try {
      for (let numPagina = 1; numPagina <= totalPaginas; numPagina++) {
        const pagina = await pdf.getPage(numPagina);

        const textoNativo = await pagina.getTextContent();
        const lineasTexto = textoNativo.items
          .map((item: any) => item.str)
          .join('\n');

        if (lineasTexto.trim().length > 50) {
          textoAcumulado += `--- PÁGINA ${numPagina} (Texto Nativo) ---\n\n${lineasTexto}\n\n`;
          sumaConfianzas += 100;
          paginasLeidas++;
        } else {
          worker ??= await createWorker('spa', 1);

          const imagenBase64 = await this.prepararPaginaParaOcr(pagina);
          const resultado = await worker.recognize(imagenBase64);

          textoAcumulado += `--- PÁGINA ${numPagina} (OCR HD + Clean) ---\n\n${resultado.data.text}\n\n`;
          sumaConfianzas += resultado.data.confidence;
          paginasLeidas++;
        }

        this.uploadProgress = Math.round((numPagina / totalPaginas) * 100);
      }
    } finally {
      await worker?.terminate();
    }

    this.finalizarAnalisis(textoAcumulado, Math.round(sumaConfianzas / (paginasLeidas || 1)));
  }

  /** Renderiza a 3.5×, binariza (<140) y borra líneas verticales largas de la tabla. */
  private async prepararPaginaParaOcr(pagina: any): Promise<string> {
    const viewport = pagina.getViewport({ scale: 3.5 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;

    canvas.height = viewport.height;
    canvas.width = viewport.width;

    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, canvas.width, canvas.height);

    await pagina.render({ canvasContext: context, viewport } as any).promise;

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const width = canvas.width;
    const height = canvas.height;

    for (let i = 0; i < data.length; i += 4) {
      const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
      const v = avg < 140 ? 0 : 255;
      data[i] = data[i + 1] = data[i + 2] = v;
    }

    const lineThreshold = Math.floor(height * 0.05);
    for (let x = 0; x < width; x++) {
      let count = 0;
      for (let y = 0; y < height; y++) {
        const idx = (y * width + x) * 4;
        if (data[idx] === 0) {
          count++;
        } else {
          if (count > lineThreshold) {
            for (let k = y - count; k < y; k++) {
              const eraseIdx = (k * width + x) * 4;
              data[eraseIdx] = data[eraseIdx + 1] = data[eraseIdx + 2] = 255;
            }
          }
          count = 0;
        }
      }
    }

    context.putImageData(imageData, 0, 0);
    return canvas.toDataURL('image/png');
  }

  async procesarImagen(imagen: File): Promise<void> {
    this.uploadProgress = 10;

    const worker = await createWorker('spa', 1, {
      logger: m => {
        if (m.status === 'recognizing text' && m.progress) {
          this.uploadProgress = Math.round(m.progress * 100);
        }
      }
    });

    try {
      const resultado = await worker.recognize(imagen);
      this.finalizarAnalisis(resultado.data.text, Math.round(resultado.data.confidence));
    } finally {
      await worker.terminate();
    }
  }

  // ───────────── Análisis y alertas ─────────────

  private finalizarAnalisis(texto: string, confianza: number): void {
    this.textoExtraido = texto;
    this.confianza = confianza;
    this.datosJson = this.parserService.procesarTextoDocumento(texto);
    this.evaluarCalidad(this.datosJson);
    this.tabActiva = 'analisis';
  }

  /** Tolerancia a fallos (Actividad 2, sección C): confianza < 70 % o campos obligatorios ausentes. */
  private evaluarCalidad(datos: DatosPensionado): void {
    const alertas: Alerta[] = [];

    const faltantes: string[] = [];
    if (datos.valorPension === null) faltantes.push('Valor pensión');
    if (datos.salud === null) faltantes.push('Salud');
    if (datos.totalDeducidos === null) faltantes.push('Total deducidos');

    if (this.confianza < CONFIANZA_MINIMA) {
      alertas.push({
        nivel: 'error',
        texto: `La confianza de lectura (${this.confianza} %) está por debajo del ${CONFIANZA_MINIMA} %. ` +
               'Se detuvo el cálculo automático: pide una revisión manual a un analista.'
      });
    }

    if (faltantes.length > 0) {
      alertas.push({
        nivel: 'error',
        texto: `No se detectaron campos obligatorios: ${faltantes.join(', ')}. ` +
               'Se detuvo el cálculo automático: pide una revisión manual a un analista.'
      });
    }

    this.bloqueado = alertas.length > 0;

    if (!this.bloqueado) {
      for (const aviso of this.parserService.validarCoherencia(datos)) {
        alertas.push({ nivel: 'aviso', texto: aviso });
      }
    }

    this.alertas = alertas;
  }

  // ───────────── Selección de compras de cartera ─────────────

  alternarCompra(item: ItemCompra): void {
    item.seleccionada = !item.seleccionada;
    this.recalcular();
  }

  seleccionarTodas(valor: boolean): void {
    this.datosJson?.comprasCartera.forEach(c => (c.seleccionada = valor));
    this.recalcular();
  }

  private recalcular(): void {
    if (this.datosJson) {
      this.datosJson = this.parserService.recalcular(this.datosJson);
    }
  }

  get comprasSeleccionadas(): number {
    return this.datosJson?.comprasCartera.filter(c => c.seleccionada).length ?? 0;
  }

  get pasosLey(): PasosLey1527 | null {
    return this.datosJson ? this.parserService.calcularPasos(this.datosJson) : null;
  }

  // ───────────── Presentación ─────────────

  pesos(valor: number | null | undefined): string {
    return valor === null || valor === undefined ? '—' : this.formatoPesos.format(valor);
  }

  get nivelConfianza(): 'ok' | 'medio' | 'bajo' | 'ninguno' {
    if (this.confianza <= 0) return 'ninguno';
    if (this.confianza >= 85) return 'ok';
    return this.confianza >= CONFIANZA_MINIMA ? 'medio' : 'bajo';
  }

  // ───────────── Limpieza de estado (HU-04) ─────────────

  private limpiarResultados(): void {
    this.errorMensaje = '';
    this.alertas = [];
    this.bloqueado = false;
    this.tiempoProcesamiento = null;
    this.textoExtraido = '';
    this.confianza = 0;
    this.datosJson = null;
  }

  quitarArchivo(): void {
    this.archivoSeleccionado = null;
    this.uploadProgress = null;
    this.limpiarResultados();
    this.tabActiva = 'analisis';

    const inputElement = document.getElementById('file') as HTMLInputElement;
    if (inputElement) {
      inputElement.value = '';
    }
  }
}
