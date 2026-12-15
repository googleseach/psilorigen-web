// =========================================
// PSILORIGEN - SCRIPT UNIFICADO
// =========================================

const CONFIG = (typeof PSILORIGEN_CONFIG !== 'undefined')
    ? PSILORIGEN_CONFIG
    : {
        whatsapp: '18094579494',
        fechasDisponibles: [
            '2026-12-08', '2026-12-09', '2026-12-10',
            '2026-12-15', '2026-12-16', '2026-12-17'
        ],
        mesInicial: 11,
        anioInicial: 2026,
        scriptURL: 'https://script.google.com/macros/s/AKfycbwFldwkBpUDF8OIRhYnaHLWpXP6IfJ_Fn_hfMnlmunqlqRmNWytjQQQcGgWaUzjxcmG/exec',
        evento: {
            nombre: 'Círculo de Gratitud',
            fecha: 'Domingo, 27 de diciembre',
            horario: '6:00 p.m. – 11:00 p.m.',
            aporte: 2000,
            moneda: 'RD$',
            cuposTotales: 20,
            cuposReservados: 0,
            fechaISO: '2026-12-27'
        }
    };

// =========================================
// MENÚ HAMBURGUESA
// =========================================
function toggleMenu() {
    var button = document.querySelector('.menu-toggle');
    var menu = document.getElementById('menuNav');
    if (button && menu) {
        var isOpen = menu.classList.toggle('open');
        button.classList.toggle('open');
        button.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }
}

// =========================================
// FORMULARIO DE CONTACTO
// =========================================
const formContacto = document.getElementById('contactoForm');
if (formContacto) {
    formContacto.addEventListener('submit', function (e) {
        e.preventDefault();
        const btn = formContacto.querySelector('button[type="submit"]');
        const originalText = btn.textContent;
        btn.textContent = 'Enviando...';
        btn.disabled = true;

        fetch(CONFIG.scriptURL, { method: 'POST', body: new FormData(formContacto) })
            .then(function () {
                alert('✅ ¡Mensaje enviado! Te responderemos pronto.');
                formContacto.reset();
                btn.textContent = originalText;
                btn.disabled = false;
            })
            .catch(function () {
                alert('¡Error al enviar! Por favor intenta de nuevo o escríbenos por WhatsApp.');
                btn.textContent = originalText;
                btn.disabled = false;
            });
    });
}

// =========================================
// FORMULARIO DE RESERVA (WIZARD)
// =========================================
const reservaForm = document.getElementById('reservaForm');
if (reservaForm) {
    reservaForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const submitBtn = reservaForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Enviando...';
        submitBtn.disabled = true;

        fetch(CONFIG.scriptURL, { method: 'POST', body: new FormData(reservaForm) })
            .then(function () {
                const modal = document.getElementById('successModal');
                if (modal) modal.classList.add('show');
                reservaForm.reset();
                resetWizard();
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            })
            .catch(function () {
                alert('¡Error al enviar! Por favor intenta de nuevo o escríbenos por WhatsApp.');
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            });
    });
}

function resetWizard() {
    document.querySelectorAll('.wizard-step').forEach(function (s) {
        s.classList.remove('active');
    });
    const firstStep = document.querySelector('.wizard-step[data-step="1"]');
    if (firstStep) firstStep.classList.add('active');

    const progressBar = document.getElementById('progressBar');
    if (progressBar) progressBar.style.width = '0%';

    document.querySelectorAll('.opcion-card.selected').forEach(function (el) {
        el.classList.remove('selected');
    });
    document.querySelectorAll('.dia.seleccionado').forEach(function (el) {
        el.classList.remove('seleccionado');
    });
    document.querySelectorAll('.horario-btn.seleccionado').forEach(function (el) {
        el.classList.remove('seleccionado');
    });

    diaSeleccionado = null;
    const fechaInput = document.getElementById('fechaSeleccionada');
    const horarioInput = document.getElementById('horarioSeleccionado');
    if (fechaInput) fechaInput.value = '';
    if (horarioInput) horarioInput.value = '';

    const horariosBox = document.getElementById('horariosDisponibles');
    if (horariosBox) horariosBox.style.display = 'none';

    const btnNext = document.querySelector('.wizard-step[data-step="1"] .btn-wizard-next');
    if (btnNext) btnNext.disabled = true;

    if (typeof wizardState !== 'undefined') wizardState.currentStep = 0;
}

// =========================================
// CALENDARIO
// =========================================
let mesActual = CONFIG.mesInicial;
let anioActual = CONFIG.anioInicial;
let diaSeleccionado = null;
let wizardState = { currentStep: 0 };

const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
               'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const fechasDisponibles = CONFIG.fechasDisponibles;

function renderCalendario() {
    const grid = document.getElementById('calendarioGrid');
    if (!grid) return;

    const mesEl = document.getElementById('mesActual');
    if (mesEl) mesEl.textContent = meses[mesActual] + ' ' + anioActual;

    grid.innerHTML = '';

    const primerDia = new Date(anioActual, mesActual, 1).getDay();
    const diasEnMes = new Date(anioActual, mesActual + 1, 0).getDate();

    for (let i = 0; i < primerDia; i++) {
        const empty = document.createElement('div');
        empty.className = 'dia';
        empty.style.visibility = 'hidden';
        grid.appendChild(empty);
    }

    for (let dia = 1; dia <= diasEnMes; dia++) {
        const div = document.createElement('div');
        div.className = 'dia';
        div.textContent = dia;

        const mesF = (mesActual + 1) < 10 ? '0' + (mesActual + 1) : (mesActual + 1);
        const diaF = dia < 10 ? '0' + dia : dia;
        const fechaString = anioActual + '-' + mesF + '-' + diaF;

        if (fechasDisponibles.includes(fechaString)) {
            div.classList.add('disponible');
            div.onclick = function () { seleccionarDia(this, dia, fechaString); };
        } else {
            div.classList.add('ocupado');
        }
        grid.appendChild(div);
    }
}

function cambiarMes(dir) {
    mesActual += dir;
    if (mesActual < 0) { mesActual = 11; anioActual--; }
    if (mesActual > 11) { mesActual = 0; anioActual++; }
    renderCalendario();
}

function seleccionarDia(el, dia, fechaString) {
    document.querySelectorAll('.dia.seleccionado').forEach(function (d) {
        d.classList.remove('seleccionado');
    });
    el.classList.add('seleccionado');
    diaSeleccionado = dia;

    const fechaInput = document.getElementById('fechaSeleccionada');
    if (fechaInput) fechaInput.value = fechaString;

    const horariosBox = document.getElementById('horariosDisponibles');
    if (horariosBox) horariosBox.style.display = 'block';

    actualizarBotonNext();
}

function seleccionarHorario(el, horario) {
    document.querySelectorAll('.horario-btn.seleccionado').forEach(function (b) {
        b.classList.remove('seleccionado');
    });
    el.classList.add('seleccionado');

    const horarioInput = document.getElementById('horarioSeleccionado');
    if (horarioInput) horarioInput.value = horario;

    actualizarBotonNext();
}

function actualizarBotonNext() {
    const btnNext = document.querySelector('.wizard-step[data-step="1"] .btn-wizard-next');
    const fechaInput = document.getElementById('fechaSeleccionada');
    const horarioInput = document.getElementById('horarioSeleccionado');
    if (btnNext && fechaInput && horarioInput) {
        btnNext.disabled = !(fechaInput.value && horarioInput.value);
    }
}

// =========================================
// LÓGICA DEL WIZARD
// =========================================
document.addEventListener('DOMContentLoaded', function () {
    if (document.getElementById('calendarioGrid')) renderCalendario();

    const steps = document.querySelectorAll('.wizard-step');
    const progressBar = document.getElementById('progressBar');
    if (steps.length === 0) return;

    function updateProgress() {
        if (!progressBar) return;
        const percent = ((wizardState.currentStep) / (steps.length - 1)) * 100;
        progressBar.style.width = percent + '%';
    }

    function showStep(index) {
        steps.forEach(function (step, i) {
            step.classList.remove('active');
            if (i === index) step.classList.add('active');
        });
        updateProgress();
    }

    document.querySelectorAll('.btn-wizard-next').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const current = wizardState.currentStep;

            if (current === 0) {
                const fechaInput = document.getElementById('fechaSeleccionada');
                const horarioInput = document.getElementById('horarioSeleccionado');
                if (!fechaInput.value || !horarioInput.value) {
                    alert('Selecciona día y hora.');
                    return;
                }
            } else if (current === 1 || current === 2 || current === 3) {
                const stepEl = steps[current];
                if (stepEl.querySelectorAll('input[type="checkbox"]:checked').length === 0) {
                    alert('Selecciona al menos una opción.');
                    return;
                }
            } else if (current === 4) {
                const intencion = document.getElementById('intencion_final');
                if (intencion.value.trim() === '') {
                    alert('Escribe tu intención.');
                    return;
                }
            }

            if (current < steps.length - 1) {
                wizardState.currentStep++;
                showStep(wizardState.currentStep);
            }
        });
    });

    document.querySelectorAll('.btn-wizard-prev').forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (wizardState.currentStep > 0) {
                wizardState.currentStep--;
                showStep(wizardState.currentStep);
            }
        });
    });

    document.querySelectorAll('.opcion-card').forEach(function (label) {
        const input = label.querySelector('input');
        if (!input) return;
        input.addEventListener('change', function () {
            if (input.type === 'radio') {
                document.querySelectorAll('input[name="' + input.name + '"]').forEach(function (r) {
                    if (r !== input) r.parentElement.classList.remove('selected');
                });
            }
            if (input.checked) label.classList.add('selected');
            else label.classList.remove('selected');
        });
    });
});

// =========================================
// LOGO FLOTANTE AL SCROLL
// =========================================
window.addEventListener('scroll', function () {
    const logoFlotante = document.getElementById('logo-flotante');
    if (logoFlotante) {
        if (window.scrollY > 150) logoFlotante.classList.add('visible');
        else logoFlotante.classList.remove('visible');
    }
});

// =========================================
// PRELOADER
// =========================================
window.addEventListener('load', function () {
    const preloader = document.getElementById('preloader');
    if (preloader) {
        setTimeout(function () {
            preloader.classList.add('hidden');
            setTimeout(function () { preloader.style.display = 'none'; }, 800);
        }, 500);
    }
});

// =========================================
// ANIMACIONES REVEAL
// =========================================
document.addEventListener('DOMContentLoaded', function () {
    const elementsToReveal = document.querySelectorAll(
        '.tarjeta, .plan, .paso, .caja-reflexion, .bienvenida, h2, .intro, .boton-cta, .tarjeta-cta, .chat-wa-box'
    );
    elementsToReveal.forEach(function (el) { el.classList.add('reveal'); });

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

        document.querySelectorAll('.reveal').forEach(function (el) { observer.observe(el); });
    } else {
        document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('active'); });
    }
});

// =========================================
// MODO ENFOQUE CALENDARIO
// =========================================
document.addEventListener('DOMContentLoaded', function () {
    const calendario = document.querySelector('.calendario');
    const overlay = document.getElementById('focus-overlay');
    if (calendario && overlay) {
        calendario.addEventListener('click', function () {
            document.body.classList.add('focus-active');
            overlay.classList.add('active');
        });
        overlay.addEventListener('click', function () {
            document.body.classList.remove('focus-active');
            overlay.classList.remove('active');
        });
        document.querySelectorAll('.btn-wizard-next').forEach(function (btn) {
            btn.addEventListener('click', function () {
                document.body.classList.remove('focus-active');
                overlay.classList.remove('active');
            });
        });
    }
});

// =========================================
// MODAL
// =========================================
function closeModal() {
    const modal = document.getElementById('successModal');
    if (modal) modal.classList.remove('show');
}

// =========================================
// EVENTO: CÍRCULO DE GRATITUD (CON CUPOS REALES)
// =========================================
function actualizarCuposUI(disponibles, totales) {
    const cuposDisponiblesEl = document.getElementById('cuposDisponibles');
    const cuposTotalesEl = document.getElementById('cuposTotales');
    const cuposBarraEl = document.getElementById('cuposBarra');

    if (!cuposDisponiblesEl || !cuposTotalesEl || !cuposBarraEl) return;

    const ocupados = Math.max(0, totales - disponibles);
    const porcentajeOcupado = totales > 0 ? (ocupados / totales) * 100 : 0;

    cuposDisponiblesEl.textContent = disponibles;
    cuposTotalesEl.textContent = totales;
    setTimeout(function () {
        cuposBarraEl.style.width = porcentajeOcupado + '%';
    }, 200);

    const eventoForm = document.getElementById('eventoForm');
    if (eventoForm && disponibles <= 0) {
        const submitBtn = eventoForm.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Cupos agotados';
        }
        const cuposBox = document.getElementById('cuposBox');
        if (cuposBox) {
            cuposBox.innerHTML = '<p class="cupos-texto" style="color: var(--dorado); font-weight: bold;">✨ Cupos agotados. Escríbenos por WhatsApp para lista de espera.</p>';
        }
    }
}

function consultarCuposEvento() {
    if (!CONFIG.evento) return;
    const totalFallback = CONFIG.evento.cuposTotales;
    const reservadosFallback = CONFIG.evento.cuposReservados || 0;

    // Pintar primero con los valores de config para evitar parpadeo
    actualizarCuposUI(Math.max(0, totalFallback - reservadosFallback), totalFallback);

    // Consultar cupos reales al backend
    fetch(CONFIG.scriptURL + '?accion=cupos_evento')
        .then(function (r) { return r.json(); })
        .then(function (res) {
            if (res && res.result === 'success') {
                actualizarCuposUI(res.cuposRestantes, res.cuposTotales);
            }
        })
        .catch(function () {
            // Silencioso: se mantiene el fallback
        });
}

document.addEventListener('DOMContentLoaded', function () {
    const eventoForm = document.getElementById('eventoForm');
    if (!eventoForm) return;

    // Cargar cupos reales del evento
    consultarCuposEvento();

    eventoForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const btn = eventoForm.querySelector('button[type="submit"]');
        const originalText = btn.textContent;
        btn.textContent = 'Enviando...';
        btn.disabled = true;

        fetch(CONFIG.scriptURL, { method: 'POST', body: new FormData(eventoForm) })
            .then(function (r) { return r.json(); })
            .then(function (res) {
                if (res && res.result === 'error') {
                    throw new Error(res.message || 'Error del servidor');
                }
                const modal = document.getElementById('successModalEvento');
                if (modal) modal.classList.add('show');
                eventoForm.reset();
                btn.textContent = originalText;
                btn.disabled = false;

                // Actualizar cupos con lo que devolvió el backend
                if (res && typeof res.cuposRestantes === 'number') {
                    actualizarCuposUI(res.cuposRestantes, CONFIG.evento.cuposTotales);
                } else {
                    consultarCuposEvento();
                }
            })
            .catch(function () {
                alert('¡Error al enviar! Por favor intenta de nuevo o escríbenos por WhatsApp.');
                btn.textContent = originalText;
                btn.disabled = false;
            });
    });
});

function closeModalEvento() {
    const modal = document.getElementById('successModalEvento');
    if (modal) modal.classList.remove('show');
}