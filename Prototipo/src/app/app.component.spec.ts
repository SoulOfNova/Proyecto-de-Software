import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { OcrParserService } from './ocr-parser.service';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have the 'Prototipo' title`, () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.title).toEqual('Prototipo');
  });

  it('should render title', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Coop Belén');
  });

  it('recalcula la capacidad al marcar y desmarcar una compra de cartera', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    const parser = TestBed.inject(OcrParserService);

    app.datosJson = parser.procesarTextoDocumento(
      'VALOR PENSION $ 1,923,038.00 SALUD EPS $ 192,400.00 ' +
      'DESCUENTOS PRESTAMO AVISTA $ 44,679.00 DESCUENTOS PRESTAMO AVISTA COLOMBIA $ 820,491.00 ' +
      'TOTAL DEDUCIDOS $ 1,057,570.00 NETO GIRADO $ 865,468.00'
    );
    expect(app.datosJson.capacidadTotalConCompra).toBe(865319);

    app.alternarCompra(app.datosJson.comprasCartera[1]);
    expect(app.datosJson.totalCuotasLiberadas).toBe(44679);
    expect(app.datosJson.capacidadTotalConCompra).toBe(149 + 44679);
    expect(app.comprasSeleccionadas).toBe(1);

    app.seleccionarTodas(false);
    expect(app.datosJson.capacidadTotalConCompra).toBe(149);
  });

  it('quitarArchivo limpia texto, confianza y datos', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;

    app.textoExtraido = 'algo';
    app.confianza = 90;
    app.quitarArchivo();

    expect(app.textoExtraido).toBe('');
    expect(app.confianza).toBe(0);
    expect(app.datosJson).toBeNull();
  });
});
