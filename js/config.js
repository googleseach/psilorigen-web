// =========================================
// CONFIGURACIÓN CENTRALIZADA PSILORIGEN
// =========================================
const PSILORIGEN_CONFIG = {
    whatsapp: '18094579494',

    fechasDisponibles: [
        '2026-12-08',
        '2026-12-09',
        '2026-12-10',
        '2026-12-15',
        '2026-12-16',
        '2026-12-17'
    ],

    mesInicial: 11,
    anioInicial: 2026,

    // ⚠️ REEMPLAZA ESTA URL POR LA NUEVA DE TU IMPLEMENTACIÓN ACTUALIZADA
    scriptURL: 'https://script.google.com/macros/s/AKfycbwFldwkBpUDF8OIRhYnaHLWpXP6IfJ_Fn_hfMnlmunqlqRmNWytjQQQcGgWaUzjxcmG/exec',

    evento: {
        nombre: 'Círculo de Gratitud',
        fecha: 'Domingo, 27 de diciembre',
        horario: '6:00 p.m. – 11:00 p.m.',
        aporte: 2000,
        moneda: 'RD$',
        cuposTotales: 20,
        cuposReservados: 0, // Valor inicial; se actualiza dinámicamente desde el backend
        fechaISO: '2026-12-27'
    }
};