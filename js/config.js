// =========================================
// CONFIGURACIÓN CENTRALIZADA PSILORIGEN
// =========================================
// Edita aquí las fechas disponibles del calendario y el número de WhatsApp.
// Formato de fechas: 'YYYY-MM-DD'

const PSILORIGEN_CONFIG = {
    // Número de WhatsApp (formato internacional, sin +)
    whatsapp: '18094579494',

    // Fechas disponibles para reservar (formato YYYY-MM-DD)
    fechasDisponibles: [
        '2026-12-08',
        '2026-12-09',
        '2026-12-10',
        '2026-12-15',
        '2026-12-16',
        '2026-12-17'
    ],

    // Mes/año inicial del calendario (0 = Enero, 11 = Diciembre)
    mesInicial: 11,
    anioInicial: 2026,

    // URL del Google Apps Script para formularios
    scriptURL: 'https://script.google.com/macros/s/AKfycbwFldwkBpUDF8OIRhYnaHLWpXP6IfJ_Fn_hfMnlmunqlqRmNWytjQQQcGgWaUzjxcmG/exec',

    // =========================================
    // CONFIGURACIÓN DEL EVENTO: CÍRCULO DE GRATITUD
    // =========================================
    evento: {
        nombre: 'Círculo de Gratitud',
        fecha: 'Domingo, 27 de diciembre',
        horario: '6:00 p.m. – 11:00 p.m.',
        aporte: 2000,
        moneda: 'RD$',
        cuposTotales: 20,       // Cupos máximos del evento
        cuposReservados: 0,     // Se actualiza manualmente o desde el backend
        fechaISO: '2026-12-27'  // Para bloquear en calendario general si se desea
    }
};