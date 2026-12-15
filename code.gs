// =========================================
// PSILORIGEN - BACKEND AUTOMATIZADO (2 FLUJOS)
// =========================================
// Crea automáticamente pestañas y columnas según los datos recibidos.
// Tipos soportados:
//   - reserva / contacto  -> Pestaña "Citas_Meditacion" / "Contacto"
//   - evento_circulo_gratitud -> Pestaña "Evento_Circulo_Gratitud"
// =========================================

const SPREADSHEET_ID = ''; // Déjalo vacío si el script está vinculado a la hoja

const CONFIG_EVENTO = {
  nombre: 'Círculo de Gratitud - 27 Dic 2026',
  cuposTotales: 20
};

// Mapeo de tipo de formulario -> nombre de pestaña
function obtenerNombreHoja(tipo) {
  if (!tipo) return 'General';
  const t = String(tipo).toLowerCase().trim();

  if (t.includes('evento') || t.includes('circulo') || t.includes('gratitud')) {
    return 'Evento_Circulo_Gratitud';
  }
  if (t.includes('reserva')) {
    return 'Citas_Meditacion';
  }
  if (t.includes('contacto')) {
    return 'Contacto';
  }
  return 'General';
}

// Devuelve la hoja; si no existe, la crea automáticamente
function obtenerOCrearHoja(nombreHoja) {
  const ss = SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();

  let sheet = ss.getSheetByName(nombreHoja);
  if (!sheet) {
    sheet = ss.insertSheet(nombreHoja);
  }
  return sheet;
}

// =========================================
// POST: Recibe formularios
// =========================================
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    const data = e.parameter || {};
    const tipo = data.tipo || 'general';
    const nombreHoja = obtenerNombreHoja(tipo);
    const sheet = obtenerOCrearHoja(nombreHoja);

    // 1. Obtener o crear encabezados dinámicamente
    let lastColumn = sheet.getLastColumn();
    let headers = [];

    if (lastColumn === 0 || sheet.getLastRow() === 0) {
      headers = Object.keys(data);
      if (!headers.includes('fecha_registro')) headers.unshift('fecha_registro');
      if (!headers.includes('id_registro')) headers.unshift('id_registro');

      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    } else {
      headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];

      Object.keys(data).forEach(function (key) {
        if (!headers.includes(key) && key !== 'fecha_registro' && key !== 'id_registro') {
          headers.push(key);
          sheet.getRange(1, headers.length).setValue(key).setFontWeight('bold');
        }
      });
    }

    // 2. Construir la fila respetando el orden de los encabezados
    const idRegistro = Utilities.getUuid().substring(0, 8).toUpperCase();
    const fechaRegistro = Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone(),
      'yyyy-MM-dd HH:mm:ss'
    );

    const newRow = headers.map(function (header) {
      if (header === 'fecha_registro') return fechaRegistro;
      if (header === 'id_registro') return idRegistro;

      let val = data[header];
      if (val === undefined || val === null) return '';
      if (Array.isArray(val)) return val.join(', ');
      return String(val).trim();
    });

    // 3. Guardar fila
    sheet.appendRow(newRow);

    // 4. Si es evento, calcular cupos restantes reales
    let cuposRestantes = null;
    if (nombreHoja === 'Evento_Circulo_Gratitud') {
      cuposRestantes = calcularCuposRestantes(sheet, headers);
    }

    // 5. Responder al frontend
    return ContentService
      .createTextOutput(JSON.stringify({
        result: 'success',
        id: idRegistro,
        hoja: nombreHoja,
        cuposRestantes: cuposRestantes
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        result: 'error',
        message: error.message
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

// =========================================
// GET: Consultar cupos disponibles del evento
// =========================================
function doGet(e) {
  try {
    const accion = (e && e.parameter && e.parameter.accion) || '';

    if (accion === 'cupos_evento') {
      const ss = SPREADSHEET_ID
        ? SpreadsheetApp.openById(SPREADSHEET_ID)
        : SpreadsheetApp.getActiveSpreadsheet();

      const sheet = ss.getSheetByName('Evento_Circulo_Gratitud');
      if (!sheet || sheet.getLastRow() <= 1) {
        return jsonResponse({
          result: 'success',
          cuposTotales: CONFIG_EVENTO.cuposTotales,
          cuposReservados: 0,
          cuposRestantes: CONFIG_EVENTO.cuposTotales
        });
      }

      const lastColumn = sheet.getLastColumn();
      const headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
      const cuposRestantes = calcularCuposRestantes(sheet, headers);
      const reservados = CONFIG_EVENTO.cuposTotales - cuposRestantes;

      return jsonResponse({
        result: 'success',
        cuposTotales: CONFIG_EVENTO.cuposTotales,
        cuposReservados: reservados,
        cuposRestantes: cuposRestantes
      });
    }

    return jsonResponse({ result: 'success', message: 'PsilOrigen API activa' });

  } catch (error) {
    return jsonResponse({ result: 'error', message: error.message });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// =========================================
// CÁLCULO DE CUPOS DEL EVENTO
// =========================================
function calcularCuposRestantes(sheet, headers) {
  if (sheet.getLastRow() <= 1) return CONFIG_EVENTO.cuposTotales;

  const idxCantidad = headers.indexOf('cantidad');
  const dataRange = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();

  let totalPersonas = 0;
  dataRange.forEach(function (row) {
    let cant = 1;
    if (idxCantidad !== -1) {
      const parsed = parseInt(row[idxCantidad], 10);
      if (!isNaN(parsed) && parsed > 0) cant = parsed;
    }
    totalPersonas += cant;
  });

  return Math.max(0, CONFIG_EVENTO.cuposTotales - totalPersonas);
}

// =========================================
// PRUEBAS MANUALES (Opcional)
// =========================================
function testReserva() {
  doPost({
    parameter: {
      tipo: 'reserva',
      fecha_meditacion: '2026-12-10',
      horario_meditacion: '7:00 AM - 12:00 PM',
      motivacion: 'estres, busqueda',
      buscando: 'calma',
      explorar: 'miedos',
      intencion_final: 'Conectar conmigo mismo',
      nombre: 'María López',
      whatsapp: '+1 809 555 1111',
      tipo_reserva: 'individual',
      metodo_aporte: 'transferencia'
    }
  });
}

function testEvento() {
  doPost({
    parameter: {
      tipo: 'evento_circulo_gratitud',
      evento: 'Círculo de Gratitud - 27 Dic 2026',
      nombre: 'Carlos Pérez',
      whatsapp: '+1 809 555 2222',
      email: 'carlos@ejemplo.com',
      cantidad: '2',
      metodo_aporte: 'efectivo',
      notas: 'Vamos en pareja'
    }
  });
}