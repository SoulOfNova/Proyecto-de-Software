import { OcrParserService } from './ocr-parser.service';

/**
 * Pruebas de las cinco certificaciones de Colpensiones usadas en el prototipo.
 * Cada texto es lo que entrega la lectura del PDF (texto nativo u OCR).
 */
const CASOS = [
  {
    nombre: "PRUEBA 1 (texto nativo, un préstamo)",
    texto: "CERTIFICACION PENSIÓN\nDIRECCIÓN DE NÓMINA DE PENSIONADOS\nGERENCIA DE DETERMINACIÓN DE DERECHOS\nRADICADO 2023_3131203\nQue revisada la nómina de Pensionados de la Administradora Colombiana de Pensiones\nCOLPENSIONES, al señor(a) ENRIQUE HERRERA SANDOVAL identificado(a) con Cédula de\nCiudadanía No. 3131203 y número de Afiliación 903131203100, esta Administradora mediante\nresolución No. 49297 de 2024 le concedió pensión de P DE VEJEZ L 797/03 Vitalicia registrando\nfecha de ingreso a nómina Marzo de 2024.\nLa prestación fue reconocida, en razón a 13 mesadas anuales, pagadas mensualmente y una\nadicional en el mes de noviembre.\nQue para la NOMINA de Junio de 2026 en la Entidad 32-BANCO CAJA SOCIAL S.A. - 526-LA\nDORADA CR 3 14 01 CR 3 LA DORADA No. de Cuenta 24132887302, al pensionado(a) HERRERA\nSANDOVAL se giraron los siguientes valores:\nDEVENGADOS DEDUCIDOS\nVALOR PENSION $ 2,903,888.00 SALUD NUEVA EPS S.A. $ 290,400.00\nDESCUENTOS PRESTAMO\nPATRIMONIO AUTONOMO ACTIVOS Y\nFINANZAS\n$ 550,062.00\nTOTAL DEVENGADOS $ 2,903,888.00 TOTAL DEDUCIDOS $ 840,462.00\nNETO GIRADO $ 2,063,426.00\nEstado: ACTIVO.\nSe expide a solicitud del interesado(a) en Bogotá , el día 31 de julio de 2026.\nDORIS PATARROYO PATARROYO\nDirectora de Nómina de Pensionados\nCertificado generado por sede electrónica\n\f",
    esperado: { valorPension: 2903888, salud: 290400, totalDeducidos: 840462, netoGirado: 2063426, base: 756682, compras: 1, liberadas: 550062, total: 1306744 }
  },
  {
    nombre: "PRUEBA 2 (escaneado por OCR, nombre después del monto)",
    texto: "® El futuro Presidencia\nes de todos de la Republica\n\nColpensiones\n\nRADICADO 2023_ 14244255\n\nGERENCIA DE DETERMINACION DE DERECHOS\nDIRECCION DE NOMINA DE PENSIONADOS\n\nCERTIFICACION PENSION\n\nQue revisada la nédmina de Pensionados de la Administradora Colombiana de Pensiones\nCOLPENSIONES, al sefior(a) WALTER CASTELLANOS HERRERA identificado(a) con Cédula de\nCiudadania No. 14244255 y numero de Afiliaci6n 914244255100, esta Administradora mediante\nresolucion No. 215569 de 2025 le concedié pensién de P DE VEJEZ L 797/03 Vitalicia registrando\nfecha de ingreso a nédmina Agosto de 2025.\n\nLa prestacién fue reconocida, en razén a 13 mesadas anuales, pagadas mensualmente y una\nadicional en el mes de noviembre.\n\nQue para la NOMINA de Agosto de 2026 en la Entidad 32-BANCO CAJA SOCIAL S.A. - 463-\nIBAGUE EL JORDAN CR 5 61 20 No. de Cuenta 24149569246, al pensionado(a) CASTELLANOS\nHERRERA se giraron los siguientes valores:\n\nDEVENGADOS DEDUCIDOS\n\nVALOR PENSION $ 1,923,038.00 |] SALUD NUEVA EPS S.A. $ 192,400.00\nDESCUENTOS PRESTAMO $ 44,679.00\nPATRIMONIO AUTONOMO AVISTA\nDESCUENTOS PRESTAMO AVISTA $ 820,491.00\nCOLOMBIA S.A.S BIC\n\nTOTAL DEVENGADOS $ 1,923,038.00 | TOTAL DEDUCIDOS $ 1,057,570.00\nNETO GIRADO $ 865,468.00\n\nEstado: ACTIVO.\nSe expide a solicitud del interesado(a) en Bogota , el dia 06 de octubre de 2026.\n\nCARMEN PATRICIA GARRIDO RODRIGUEZ\nDirectora de Nomina de Pensionados (A)\n\nCertificado generado por sede electronica\n\nSu futuro lo construimos entre los dos\n",
    esperado: { valorPension: 1923038, salud: 192400, totalDeducidos: 1057570, netoGirado: 865468, base: 149, compras: 2, liberadas: 865170, total: 865319 }
  },
  {
    nombre: "PRUEBA 3 (sin préstamos)",
    texto: "CERTIFICACION PENSIÓN\nDIRECCIÓN DE NÓMINA DE PENSIONADOS\nGERENCIA DE DETERMINACIÓN DE DERECHOS\nRADICADO 2023_14217001\nQue revisada la nómina de Pensionados de la Administradora Colombiana de Pensiones\nCOLPENSIONES, al señor(a) GERMAN JIMENEZ FONSECA identificado(a) con Cédula de\nCiudadanía No. 14217001 y número de Afiliación 914217001100, esta Administradora mediante\nresolución No. 299468 de 2014 le concedió pensión de P DE VEJEZ-758 REG TRAN-HOMBRE\nVitalicia registrando fecha de ingreso a nómina Septiembre de 2014.\nLa prestación fue reconocida, en razón a 13 mesadas anuales, pagadas mensualmente y una\nadicional en el mes de noviembre.\nQue para la NOMINA de Octubre de 2026 en la Entidad 7-BANCOLOMBIA - 108-BOGOTA CR 71D\n6 94 SUR L 1431 PLAZA D AMERICAS No. de Cuenta 99633632100, al pensionado(a) JIMENEZ\nFONSECA se giraron los siguientes valores:\nDEVENGADOS DEDUCIDOS\nVALOR PENSION $ 5,947,890.00 SALUD SANITAS $ 713,800.00\nTOTAL DEVENGADOS $ 5,947,890.00 TOTAL DEDUCIDOS $ 713,800.00\nNETO GIRADO $ 5,234,090.00\nEstado: ACTIVO.\nSe expide a solicitud del interesado(a) en Bogotá , el día 03 de noviembre de 2026.\nCARMEN PATRICIA GARRIDO RODRIGUEZ\nDirectora de Nómina de Pensionados (A)\nCertificado generado por sede electrónica\n\f",
    esperado: { valorPension: 5947890, salud: 713800, totalDeducidos: 713800, netoGirado: 5234090, base: 2617045, compras: 0, liberadas: 0, total: 2617045 }
  },
  {
    nombre: "PRUEBA 4 (tres préstamos con el mismo nombre y una afiliación)",
    texto: "CERTIFICACION PENSIÓN\nDIRECCIÓN DE NÓMINA DE PENSIONADOS\nGERENCIA DE DETERMINACIÓN DE DERECHOS\nRADICADO 2023_51763841\nQue revisada la nómina de Pensionados de la Administradora Colombiana de Pensiones\nCOLPENSIONES, al señor(a) LUZ MIRIAM GUIZA NOVA identificado(a) con Cédula de Ciudadanía\nNo. 51763841 y número de Afiliación 951763841100, esta Administradora mediante resolución No.\n204997 de 2024 le concedió pensión de P DE VEJEZ L 797/03 Vitalicia registrando fecha de ingreso\na nómina Julio de 2024.\nLa prestación fue reconocida, en razón a 13 mesadas anuales, pagadas mensualmente y una\nadicional en el mes de noviembre.\nQue para la NOMINA de Octubre de 2026 en la Entidad 7-BANCOLOMBIA - 264-FUSAGASUGA CL\n8 25 42 FUSAGASUGA No. de Cuenta 26470496991, al pensionado(a) GUIZA NOVA se giraron los\nsiguientes valores:\nDEVENGADOS DEDUCIDOS\nVALOR PENSION $ 1,750,905.00 SALUD EPS FAMISANAR $ 70,100.00\nDESCUENTOS AFILIACION\nCOLSUBSIDIO\n$ 35,100.00\nDESCUENTOS PRESTAMO BANCO\nCAJA SOCIAL\n$ 106,896.00\nDESCUENTOS PRESTAMO BANCIEN\nS.A Y/O BAN100 S.A\n$ 361,982.00\nDESCUENTOS PRESTAMO BANCIEN\nS.A Y/O BAN100 S.A\n$ 182,872.00\nDESCUENTOS PRESTAMO BANCIEN\nS.A Y/O BAN100 S.A\n$ 150,546.00\nTOTAL DEVENGADOS $ 1,750,905.00 TOTAL DEDUCIDOS $ 907,496.00\nNETO GIRADO $ 843,409.00\n\fEstado: ACTIVO.\nSe expide a solicitud del interesado(a) en Bogotá , el día 31 de octubre de 2026.\nCARMEN PATRICIA GARRIDO RODRIGUEZ\nDirectora de Nómina de Pensionados (A)\nCertificado generado por sede electrónica\n\f",
    esperado: { valorPension: 1750905, salud: 70100, totalDeducidos: 907496, netoGirado: 843409, base: 3006, compras: 4, liberadas: 802296, total: 805302 }
  },
  {
    nombre: "PRUEBA 5 (tabla partida en dos páginas, seis préstamos)",
    texto: "CERTIFICACION PENSIÓN\nDIRECCIÓN DE NÓMINA DE PENSIONADOS\nGERENCIA DE DETERMINACIÓN DE DERECHOS\nRADICADO 2023_11374731\nQue revisada la nómina de Pensionados de la Administradora Colombiana de Pensiones\nCOLPENSIONES, al señor(a) ABEL SUAREZ BOLIVAR identificado(a) con Cédula de Ciudadanía\nNo. 11374731 y número de Afiliación 911374731100, esta Administradora mediante resolución No.\n35092 de 2015 le concedió pensión de P DE VEJEZ-758 REG TRAN-HOMBRE Vitalicia registrando\nfecha de ingreso a nómina Febrero de 2015.\nLa prestación fue reconocida, en razón a 13 mesadas anuales, pagadas mensualmente y una\nadicional en el mes de noviembre.\nQue para la NOMINA de Octubre de 2026 en la Entidad 2-BANCO POPULAR - 353-FUSAGASUGA\nAV LAS PALMAS CL 8 3 56 OF No. de Cuenta 500805292148, al pensionado(a) SUAREZ BOLIVAR\nse giraron los siguientes valores:\nDEVENGADOS DEDUCIDOS\nVALOR PENSION $ 2,152,730.00 SALUD EPS FAMISANAR $ 215,300.00\nDESCUENTOS PRESTAMO BANCO\nPOPULAR S. A.\n$ 349,980.00\nDESCUENTOS PRESTAMO\nPATRIMONIO AUTONOMO AVISTA\n$ 2,902.00\nDESCUENTOS PRESTAMO\nPATRIMONIO AUTONOMO AVISTA\n$ 101,936.00\nDESCUENTOS PRESTAMO\nPATRIMONIO AUTONOMO AVISTA\n$ 298,148.00\nDESCUENTOS PRESTAMO P.A.\nESEFECTIVO\n$ 48,000.00\n\fDEVENGADOS DEDUCIDOS\nDESCUENTOS PRESTAMO P.A.\nESEFECTIVO\n$ 165,000.00\nTOTAL DEVENGADOS $ 2,152,730.00 TOTAL DEDUCIDOS $ 1,181,266.00\nNETO GIRADO $ 971,464.00\nEstado: ACTIVO.\nSe expide a solicitud del interesado(a) en Bogotá , el día 04 de noviembre de 2026.\nCARMEN PATRICIA GARRIDO RODRIGUEZ\nDirectora de Nómina de Pensionados (A)\nCertificado generado por sede electrónica\n\f",
    esperado: { valorPension: 2152730, salud: 215300, totalDeducidos: 1181266, netoGirado: 971464, base: 2749, compras: 6, liberadas: 965966, total: 968715 }
  },
];

describe('OcrParserService', () => {
  let service: OcrParserService;

  beforeEach(() => {
    service = new OcrParserService();
  });

  CASOS.forEach(({ nombre, texto, esperado }) => {
    it(`extrae y calcula correctamente: ${nombre}`, () => {
      const datos = service.procesarTextoDocumento(texto);

      expect(datos.valorPension).toBe(esperado.valorPension);
      expect(datos.salud).toBe(esperado.salud);
      expect(datos.totalDeducidos).toBe(esperado.totalDeducidos);
      expect(datos.netoGirado).toBe(esperado.netoGirado);
      expect(datos.capacidadBaseLey1527).toBe(esperado.base);
      expect(datos.comprasCartera.length).toBe(esperado.compras);
      expect(datos.totalCuotasLiberadas).toBe(esperado.liberadas);
      expect(datos.capacidadTotalConCompra).toBe(esperado.total);
      expect(service.validarCoherencia(datos)).toEqual([]);
    });
  });

  it('no trata la afiliación a Colsubsidio como compra de cartera', () => {
    const datos = service.procesarTextoDocumento(CASOS[3].texto);

    expect(datos.otrosDescuentos.length).toBe(1);
    expect(datos.otrosDescuentos[0].valor).toBe(35100);
    expect(datos.comprasCartera.some(c => c.entidad.includes('COLSUBSIDIO'))).toBeFalse();
  });

  it('conserva préstamos con el mismo nombre como compras independientes', () => {
    const datos = service.procesarTextoDocumento(CASOS[4].texto);
    const avista = datos.comprasCartera.filter(c => c.entidad.includes('AVISTA'));

    expect(avista.map(c => c.valorCuota)).toEqual([2902, 101936, 298148]);
    expect(new Set(datos.comprasCartera.map(c => c.id)).size).toBe(datos.comprasCartera.length);
  });

  it('suma solo las cuotas de las compras seleccionadas', () => {
    const datos = service.procesarTextoDocumento(CASOS[3].texto);

    datos.comprasCartera[0].seleccionada = false; // BANCO CAJA SOCIAL: 106.896
    service.recalcular(datos);

    expect(datos.totalCuotasLiberadas).toBe(802296 - 106896);
    expect(datos.capacidadTotalConCompra).toBe(3006 + 802296 - 106896);
  });

  it('sin ninguna compra seleccionada la capacidad final es la base', () => {
    const datos = service.procesarTextoDocumento(CASOS[4].texto);

    datos.comprasCartera.forEach(c => (c.seleccionada = false));
    service.recalcular(datos);

    expect(datos.totalCuotasLiberadas).toBe(0);
    expect(datos.capacidadTotalConCompra).toBe(datos.capacidadBaseLey1527);
  });

  it('descarta los centavos sin multiplicar el valor (CA-2.1)', () => {
    const datos = service.procesarTextoDocumento(
      'VALOR PENSION $ 1.000.000,00 SALUD EPS $ 120.000,00 TOTAL DEDUCIDOS $ 120.000,00 NETO GIRADO $ 880.000,00'
    );

    expect(datos.valorPension).toBe(1000000);
    expect(datos.salud).toBe(120000);
  });

  it('reconoce PRESTAMO escrito con homóglifos del OCR', () => {
    const datos = service.procesarTextoDocumento(
      'VALOR PENSION $ 2,000,000.00 SALUD EPS $ 240,000.00 DESCUENTOS PRÉSTAΜO BANCO X $ 300,000.00 TOTAL DEDUCIDOS $ 540,000.00'
    );

    expect(datos.comprasCartera.length).toBe(1);
    expect(datos.comprasCartera[0].valorCuota).toBe(300000);
  });

  it('la capacidad base puede ser negativa y las compras cubren el déficit', () => {
    const datos = service.procesarTextoDocumento(
      'VALOR PENSION $ 1,000,000.00 SALUD EPS $ 120,000.00 DESCUENTOS PRESTAMO BANCO X $ 600,000.00 TOTAL DEDUCIDOS $ 720,000.00 NETO GIRADO $ 280,000.00'
    );

    // ⌊(1.000.000 − 120.000) / 2⌋ − (720.000 − 120.000) = −160.000
    expect(datos.capacidadBaseLey1527).toBe(-160000);
    expect(datos.capacidadTotalConCompra).toBe(440000);
  });

  it('avisa cuando los rubros no suman el total deducido', () => {
    const datos = service.procesarTextoDocumento(
      'VALOR PENSION $ 2,000,000.00 SALUD EPS $ 240,000.00 TOTAL DEDUCIDOS $ 900,000.00 NETO GIRADO $ 1,100,000.00'
    );

    expect(service.validarCoherencia(datos).length).toBeGreaterThan(0);
  });
});
