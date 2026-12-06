function toggleMenu() {
    var button = document.querySelector('.menu-toggle');
    var menu = document.getElementById('menuNav');
    if (button && menu) { button.classList.toggle('open'); menu.classList.toggle('open'); }
}
const scriptURL = 'https://script.google.com/macros/s/AKfycbwFldwkBpUDF8OIRhYnaHLWpXP6IfJ_Fn_hfMnlmunqlqRmNWytjQQQcGgWaUzjxcmG/exec';

// --- Lógica Formulario de Contacto ---
const formContacto = document.getElementById('contactoForm');
if (formContacto) {
    formContacto.addEventListener('submit', e => {
        e.preventDefault();
        const btn = formContacto.querySelector('button[type="submit"]');
        const originalText = btn.textContent; btn.textContent = 'Enviando...'; btn.disabled = true;
        fetch(scriptURL, { method: 'POST', body: new FormData(formContacto) })
            .then(response => { alert('✅ ¡Mensaje enviado!'); formContacto.reset(); btn.textContent = originalText; btn.disabled = false; })
            .catch(error => { alert('¡Error!'); btn.textContent = originalText; btn.disabled = false; });
    });
}

// --- Lógica Formulario de Reserva (Wizard) ---
const reservaForm = document.getElementById('reservaForm');
if (reservaForm) {
    reservaForm.addEventListener('submit', e => {
        e.preventDefault();
        const submitBtn = reservaForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Enviando...'; submitBtn.disabled = true;
        fetch(scriptURL, { method: 'POST', body: new FormData(reservaForm) })
            .then(response => {
                document.getElementById('successModal').classList.add('show');
                reservaForm.reset();
                document.querySelectorAll('.wizard-step').forEach(s => s.classList.remove('active'));
                document.querySelector('.wizard-step[data-step="1"]').classList.add('active');
                document.getElementById('progressBar').style.width = '0%';
                submitBtn.textContent = originalText; submitBtn.disabled = false;
            })
            .catch(error => { alert('¡Error!'); submitBtn.textContent = originalText; submitBtn.disabled = false; });
    });
}

// Configuración del Calendario (Forzado a Diciembre 2026)
let mesActual = 11; // 11 es Diciembre
let anioActual = 2026; 
let diaSeleccionado = null;
const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

// Fechas exactas habilitadas para Diciembre 2026
const fechasDisponibles = [
    '2026-12-08',
    '2026-12-09',
    '2026-12-10',
    '2026-12-15',
    '2026-12-16',
    '2026-12-17'
];

function renderCalendario() {
    const grid = document.getElementById('calendarioGrid'); 
    if (!grid) return;
    
    document.getElementById('mesActual').textContent = meses[mesActual] + ' ' + anioActual;
    grid.innerHTML = '';
    
    let primerDia = new Date(anioActual, mesActual, 1).getDay(); 
    let diasEnMes = new Date(anioActual, mesActual + 1, 0).getDate(); 
    
    // Rellenar los días vacíos antes del día 1
    for (let i = 0; i < primerDia; i++) { 
        let empty = document.createElement('div'); 
        empty.className = 'dia'; 
        empty.style.visibility = 'hidden'; 
        grid.appendChild(empty); 
    }
    
    for (let dia = 1; dia <= diasEnMes; dia++) {
        let div = document.createElement('div'); 
        div.className = 'dia'; 
        div.textContent = dia;
        
        let mesFormateado = (mesActual + 1) < 10 ? '0' + (mesActual + 1) : (mesActual + 1);
        let diaFormateado = dia < 10 ? '0' + dia : dia;
        let fechaString = anioActual + '-' + mesFormateado + '-' + diaFormateado;
        
        // Verificamos si la fecha está en nuestra lista permitida
        if (fechasDisponibles.includes(fechaString)) { 
            div.classList.add('disponible'); 
            div.onclick = function() { seleccionarDia(this, dia, fechaString); }; 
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
    document.querySelectorAll('.dia.seleccionado').forEach(d => d.classList.remove('seleccionado')); 
    el.classList.add('seleccionado'); 
    diaSeleccionado = dia;
    document.getElementById('fechaSeleccionada').value = fechaString;
    document.getElementById('horariosDisponibles').style.display = 'block';
    const btnNext = document.querySelector('.wizard-step[data-step="1"] .btn-wizard-next'); 
    if(btnNext) btnNext.disabled = false;
}

function seleccionarHorario(el, horario) { 
    document.querySelectorAll('.horario-btn.seleccionado').forEach(b => b.classList.remove('seleccionado')); 
    el.classList.add('seleccionado'); 
    document.getElementById('horarioSeleccionado').value = horario; 
}

document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('calendarioGrid')) renderCalendario();
    
    const steps = document.querySelectorAll('.wizard-step'); 
    const progressBar = document.getElementById('progressBar'); 
    let currentStep = 0;
    
    function updateProgress() { if(!progressBar) return; let percent = ((currentStep) / (steps.length - 1)) * 100; progressBar.style.width = percent + '%'; }
    function showStep(index) { steps.forEach((step, i) => { step.classList.remove('active'); if (i === index) step.classList.add('active'); }); updateProgress(); }
    
    document.querySelectorAll('.btn-wizard-next').forEach(btn => {
        btn.addEventListener('click', () => {
            if (currentStep === 0) { if (!document.getElementById('fechaSeleccionada').value || !document.getElementById('horarioSeleccionado').value) { alert("Selecciona día y hora."); return; } }
            else if (currentStep === 1 || currentStep === 2) { let stepEl = steps[currentStep]; if (stepEl.querySelectorAll('input[type="checkbox"]:checked').length === 0) { alert("Selecciona al menos una opción."); return; } }
            else if (currentStep === 4) { if (document.getElementById('intencion_final').value.trim() === '') { alert("Escribe tu intención."); return; } }
            if (currentStep < steps.length - 1) { currentStep++; showStep(currentStep); }
        });
    });
    
    document.querySelectorAll('.btn-wizard-prev').forEach(btn => { btn.addEventListener('click', () => { if (currentStep > 0) { currentStep--; showStep(currentStep); } }); });
    document.querySelectorAll('.opcion-card').forEach(label => {
        const input = label.querySelector('input');
        if(input) { input.addEventListener('change', () => { if(input.type === 'radio') { document.querySelectorAll(input[name=""]).forEach(r => { if(r !== input) r.parentElement.classList.remove('selected'); }); } if(input.checked) label.classList.add('selected'); else label.classList.remove('selected'); }); }
    });
});

window.addEventListener('scroll', function() {
    var logoFlotante = document.getElementById('logo-flotante');
    if (logoFlotante) {
        if (window.scrollY > 150) { logoFlotante.classList.add('visible'); } else { logoFlotante.classList.remove('visible'); }
    }
});

window.addEventListener('load', function() {
    var preloader = document.getElementById('preloader');
    if (preloader) {
        setTimeout(function() { preloader.classList.add('hidden'); setTimeout(function() { preloader.style.display = 'none'; }, 800); }, 500);
    }
});

document.addEventListener('DOMContentLoaded', function() {
    var elementsToReveal = document.querySelectorAll('.tarjeta, .plan, .paso, .caja-reflexion, .bienvenida, h2, .intro, .boton-cta, .tarjeta-cta, .chat-wa-box');
    elementsToReveal.forEach(function(el) { el.classList.add('reveal'); });
    var observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) { if (entry.isIntersecting) { entry.target.classList.add('active'); observer.unobserve(entry.target); } });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });
    var reveals = document.querySelectorAll('.reveal');
    reveals.forEach(function(el) { observer.observe(el); });
});

document.addEventListener('DOMContentLoaded', function() {
    var calendario = document.querySelector('.calendario'); 
    var overlay = document.getElementById('focus-overlay');
    if (calendario && overlay) {
        calendario.addEventListener('click', function(e) { document.body.classList.add('focus-active'); overlay.classList.add('active'); });
        overlay.addEventListener('click', function() { document.body.classList.remove('focus-active'); overlay.classList.remove('active'); });
        document.querySelectorAll('.btn-wizard-next').forEach(function(btn) {
            btn.addEventListener('click', function() { document.body.classList.remove('focus-active'); overlay.classList.remove('active'); });
        });
    }
});

function closeModal() {
    document.getElementById('successModal').classList.remove('show');
}