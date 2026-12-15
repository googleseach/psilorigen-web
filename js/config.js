// =========================================
// PSILORIGEN - BACKEND AUTOMATIZADO (2 FLUJOS + CORREO)
// =========================================
// Crea automáticamente pestañas y columnas según los datos recibidos.
// Envía un correo de notificación a psilorigen@gmail.com por cada registro.
// =========================================

const SPREADSHEET_ID = ''; // Déjalo vacío si el script está vinculado a la hoja
const CORREO_NOTIFICACION = 'psilorigen@gmail.com';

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

    // 4. Calcular cupos si es evento
    let cuposRestantes = null;
    if (nombreHoja === 'Evento_Circulo_Gratitud') {
      cuposRestantes = calcularCuposRestantes(sheet, headers);
    }

    // 5. Enviar notificación por correo (sin bloquear la respuesta si falla)
    try {
      enviarNotificacionPorCorreo({
        tipo: tipo,
        nombreHoja: nombreHoja,
        idRegistro: idRegistro,
        fechaRegistro: fechaRegistro,
        data: data,
        cuposRestantes: cuposRestantes
      });

      // Confirmación al cliente si dejó email (solo evento)
      if (nombreHoja === 'Evento_Circulo_Gratitud' && data.email) {
        enviarConfirmacionClienteEvento(data, cuposRestantes);
      }
    } catch (mailError) {
      console.error('Error enviando correo: ' + mailError.message);
    }

    // 6. Responder al frontend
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
// ENVÍO DE CORREO DE NOTIFICACIÓN INTERNA
// =========================================
function enviarNotificacionPorCorreo(info) {
  const tipo = info.tipo || '';
  const hoja = info.nombreHoja || '';
  const d = info.data || {};

  let asunto = '';
  let titulo = '';
  let color = '#102C1D';

  if (hoja === 'Evento_Circulo_Gratitud') {
    asunto = '🔥 Nueva reserva: Círculo de Gratitud';
    titulo = 'Nueva reserva para el Círculo de Gratitud';
    color = '#BD8A32';
  } else if (hoja === 'Citas_Meditacion') {
    asunto = '🌿 Nueva cita de meditación';
    titulo = 'Nueva cita de meditación';
  } else if (hoja === 'Contacto') {
    asunto = '💬 Nuevo mensaje de contacto';
    titulo = 'Nuevo mensaje de contacto';
  } else {
    asunto = '📩 Nuevo registro en PsilOrigen';
    titulo = 'Nuevo registro';
  }

  // Construir filas legibles
  let filas = '';
  Object.keys(d).forEach(function (key) {
    if (key === 'tipo' || !d[key]) return;
    const etiqueta = formatearEtiqueta(key);
    const valor = formatearValor(key, d[key]);
    filas += `
      <tr>
        <td style="padding:10px 14px; border-bottom:1px solid #eee; font-family:Arial,sans-serif; font-size:12px; color:#666; text-transform:uppercase; letter-spacing:1px; width:38%; vertical-align:top;">${etiqueta}</td>
        <td style="padding:10px 14px; border-bottom:1px solid #eee; font-family:Arial,sans-serif; font-size:15px; color:#17231B; vertical-align:top;">${valor}</td>
      </tr>`;
  });

  const cuposHTML = (typeof info.cuposRestantes === 'number')
    ? `<div style="margin-top:20px; padding:14px 18px; background:#F5EBDD; border-left:4px solid #BD8A32; border-radius:6px; font-family:Arial,sans-serif; font-size:14px; color:#102C1D;">
         <strong>Cupos restantes del evento:</strong> ${info.cuposRestantes}
       </div>`
    : '';

  const html = `
  <div style="max-width:600px; margin:0 auto; background:#FDFBF7; border:1px solid #e6dccb; border-radius:12px; overflow:hidden;">
    <div style="background:${color}; padding:24px 28px; text-align:center;">
      <h1 style="margin:0; font-family:Georgia,serif; font-size:22px; color:#F5EBDD; font-weight:normal;">${titulo}</h1>
      <p style="margin:6px 0 0 0; font-family:Arial,sans-serif; font-size:11px; color:#F5EBDD; letter-spacing:2px; text-transform:uppercase; opacity:0.85;">PsilOrigen · ${hoja}</p>
    </div>
    <div style="padding:22px 28px;">
      <p style="font-family:Arial,sans-serif; font-size:13px; color:#666; margin:0 0 16px 0;">
        Registro <strong>#${info.idRegistro}</strong> · ${info.fechaRegistro}
      </p>
      <table style="width:100%; border-collapse:collapse;">
        ${filas}
      </table>
      ${cuposHTML}
    </div>
    <div style="padding:16px 28px; background:#F5EBDD; text-align:center; font-family:Arial,sans-serif; font-size:11px; color:#102C1D;">
      Este mensaje fue generado automáticamente desde www.psilorigen.com
    </div>
  </div>`;

  MailApp.sendEmail({
    to: CORREO_NOTIFICACION,
    subject: asunto,
    htmlBody: html
  });
}

// =========================================
// CONFIRMACIÓN AL CLIENTE (EVENTO)
// =========================================
function enviarConfirmacionClienteEvento(d, cuposRestantes) {
  if (!d.email) return;

  const nombre = d.nombre || 'Hola';
  const cantidad = d.cantidad || '1';
  const metodo = d.metodo_aporte || '';

  const html = `
  <div style="max-width:600px; margin:0 auto; background:#FDFBF7; border:1px solid #e6dccb; border-radius:12px; overflow:hidden;">
    <div style="background:#102C1D; padding:26px 28px; text-align:center;">
      <h1 style="margin:0; font-family:Georgia,serif; font-size:22px; color:#F5EBDD; font-weight:normal;">✨ Reserva recibida</h1>
      <p style="margin:6px 0 0 0; font-family:Arial,sans-serif; font-size:11px; color:#BD8A32; letter-spacing:2px; text-transform:uppercase;">Círculo de Gratitud</p>
    </div>
    <div style="padding:26px 28px; font-family:Arial,sans-serif; color:#17231B; font-size:15px; line-height:1.6;">
      <p>Hola <strong>${nombre}</strong>,</p>
      <p>Gracias por reservar tu lugar en el <strong>Círculo de Gratitud</strong>. Hemos recibido tu intención y tu lugar está apartado.</p>
      <table style="width:100%; border-collapse:collapse; margin:18px 0;">
        <tr><td style="padding:8px 0; color:#666; font-size:12px; text-transform:uppercase; letter-spacing:1px;">Fecha</td><td style="padding:8px 0;">Domingo, 27 de diciembre</td></tr>
        <tr><td style="padding:8px 0; color:#666; font-size:12px; text-transform:uppercase; letter-spacing:1px;">Horario</td><td style="padding:8px 0;">6:00 p.m. – 11:00 p.m.</td></tr>
        <tr><td style="padding:8px 0; color:#666; font-size:12px; text-transform:uppercase; letter-spacing:1px;">Personas</td><td style="padding:8px 0;">${cantidad}</td></tr>
        <tr><td style="padding:8px 0; color:#666; font-size:12px; text-transform:uppercase; letter-spacing:1px;">Aporte</td><td style="padding:8px 0;">RD$2,000 por persona · ${metodo}</td></tr>
      </table>
      <p>En breve te contactaremos por WhatsApp para confirmar los detalles y el método de aporte.</p>
      <p style="margin-top:24px; font-family:Georgia,serif; font-style:italic; color:#526B36; text-align:center;">Gracias por ser parte de este camino.</p>
    </div>
    <div style="padding:16px 28px; background:#F5EBDD; text-align:center; font-family:Arial,sans-serif; font-size:11px; color:#102C1D;">
      PsilOrigen · Explora · Conecta · Integra · www.psilorigen.com
    </div>
  </div>`;

  MailApp.sendEmail({
    to: d.email,
    subject: '✨ Tu reserva en el Círculo de Gratitud · PsilOrigen',
    htmlBody: html
  });
}

// =========================================
// HELPERS DE FORMATO
// =========================================
function formatearEtiqueta(key) {
  const mapa = {
    nombre: 'Nombre',
    whatsapp: 'WhatsApp',
    email: 'Correo electrónico',
    mensaje: 'Mensaje',
    cantidad: 'Cantidad de personas',
    metodo_aporte: 'Método de aporte',
    notas: 'Notas',
    evento: 'Evento',
    fecha_meditacion: 'Fecha de meditación',
    horario_meditacion: 'Horario',
    motivacion: 'Motivación',
    buscando: 'Buscando',
    explorar: 'Explorar',
    intencion_final: 'Intención',
    tipo_reserva: 'Tipo de reserva'
  };
  if (mapa[key]) return mapa[key];
  return key.replace(/_/g, ' ').replace(/\b\w/g, function (l) { return l.toUpperCase(); });
}

function formatearValor(key, val) {
  if (Array.isArray(val)) val = val.join(', ');
  let s = String(val);
  // Convertir saltos de línea en <br> para el HTML del correo
  s = s.replace(/\n/g, '<br>');
  // Escapar HTML básico para evitar inyección
  s = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/&lt;br&gt;/g, '<br>');
  return s;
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
// PRUEBAS MANUALES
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

function testCorreo() {
  MailApp.sendEmail({
    to: CORREO_NOTIFICACION,
    subject: '✅ Prueba de correo PsilOrigen',
    htmlBody: '<p>Si recibes este correo, el envío automático está funcionando correctamente.</p>'
  });
}