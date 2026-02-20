// ========== CONFIGURACIÓN DE FIREBASE ==========
const firebaseConfig = {
  apiKey: "AIzaSyBsF0vtSG_BjROJZXQL7SEG3xcyb_el_oA",
  authDomain: "votacion-revelacion-genero.firebaseapp.com",
  databaseURL: "https://votacion-revelacion-genero-default-rtdb.firebaseio.com",
  projectId: "votacion-revelacion-genero",
  storageBucket: "votacion-revelacion-genero.firebasestorage.app",
  messagingSenderId: "566384829664",
  appId: "1:566384829664:web:1981e036beb0ae9530dc85",
  measurementId: "G-N1L3TNZLDK"
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();
const votesRef = database.ref('votos');
const votersRef = database.ref('votantes');

// ========== VARIABLES GLOBALES ==========
let girlVotes = 0;
let boyVotes = 0;
let musicaFondoReproduciendo = false;
let tiempoActualFondo = 0;
let audioGeneroActual = null;

document.addEventListener('DOMContentLoaded', function() {

    // Configuración de la fecha del evento
    const eventDate = new Date('March 30, 2026 14:00:00').getTime();

    // ========== ESCUCHAR CAMBIOS EN VOTOS (TIEMPO REAL) ==========
    votesRef.on('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            girlVotes = data.girl || 0;
            boyVotes = data.boy || 0;
        } else {
            // Inicializar si no hay datos
            votesRef.set({ girl: 0, boy: 0 });
        }
        updateVoteDisplay();

        // Animación cuando llegan nuevos votos
        document.querySelector('.voting-container-modern').style.animation = 'pulse 0.5s';
        setTimeout(() => {
            document.querySelector('.voting-container-modern').style.animation = '';
        }, 500);
    });

    // ========== ESCUCHAR ÚLTIMOS VOTANTES ==========
    votersRef.limitToLast(5).on('value', (snapshot) => {
        const votersList = document.getElementById('recentVotersList');
        votersList.innerHTML = '';
        
        if (snapshot.exists()) {
            const voters = [];
            snapshot.forEach((childSnapshot) => {
                voters.push({ id: childSnapshot.key, ...childSnapshot.val() });
            });
            
            // Mostrar en orden inverso (más reciente primero)
            voters.reverse().forEach(voter => {
                const voterItem = document.createElement('div');
                voterItem.className = `voter-item ${voter.gender === 'girl' ? 'girl-vote' : 'boy-vote'}`;
                
                const date = new Date(voter.timestamp);
                const timeString = date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
                
                voterItem.innerHTML = `
                    <span class="voter-emoji">${voter.gender === 'girl' ? '👧' : '👦'}</span>
                    <span class="voter-name">${voter.nombre || 'Anónimo'}</span>
                    <span class="voter-gender ${voter.gender}">${voter.gender === 'girl' ? 'NIÑA' : 'NIÑO'}</span>
                    <span class="voter-time">${timeString}</span>
                `;
                
                votersList.appendChild(voterItem);
            });
        } else {
            votersList.innerHTML = '<div class="voter-item">🌟 ¡Sé el primero en votar! 🌟</div>';
        }
    });

    // Elementos del DOM para votos
    const girlCount = document.getElementById('girlCountModern');
    const boyCount = document.getElementById('boyCountModern');
    const girlPercentage = document.getElementById('girlPercentageModern');
    const boyPercentage = document.getElementById('boyPercentageModern');
    const girlBarFill = document.getElementById('girlBarFill');
    const boyBarFill = document.getElementById('boyBarFill');
    const totalVotesSpan = document.getElementById('totalVotesModern');
    const lastVoteDiv = document.getElementById('lastVoteModern');

    // Actualizar displays de votos
    function updateVoteDisplay() {
        const total = girlVotes + boyVotes;
        const girlPercent = total === 0 ? 50 : Math.round((girlVotes / total) * 100);
        const boyPercent = total === 0 ? 50 : Math.round((boyVotes / total) * 100);

        girlCount.textContent = girlVotes;
        boyCount.textContent = boyVotes;
        girlPercentage.textContent = girlPercent;
        boyPercentage.textContent = boyPercent;
        girlBarFill.style.width = total === 0 ? '50%' : `${girlPercent}%`;
        boyBarFill.style.width = total === 0 ? '50%' : `${boyPercent}%`;
        totalVotesSpan.textContent = total;
    }

    // ========== FUNCIÓN PARA VOTAR (ACTUALIZADA) ==========
    window.handleVoteModern = function(gender) {
        // Prevenir votos múltiples rápidos
        const lastVote = localStorage.getItem('lastVoteTime');
        const now = Date.now();

        if (lastVote && (now - parseInt(lastVote)) < 5000) {
            alert('⏰ Espera 5 segundos entre votos');
            return;
        }

        // Mostrar modal para pedir nombre
        mostrarModalNombre(gender, (nombre) => {
            // Guardar timestamp del voto
            localStorage.setItem('lastVoteTime', now.toString());

            // Actualizar contador de votos en Firebase
            if (gender === 'girl') {
                votesRef.update({ girl: girlVotes + 1 });
                lastVoteDiv.innerHTML = `🌸 ${nombre} votó por NIÑA 🌸`;
                
                // Guardar información del votante
                votersRef.push({
                    nombre: nombre,
                    gender: 'girl',
                    timestamp: firebase.database.ServerValue.TIMESTAMP
                });
                
                createEmojiRain('girl');
                mostrarMensajePrediccion('girl');
            } else {
                votesRef.update({ boy: boyVotes + 1 });
                lastVoteDiv.innerHTML = `💙 ${nombre} votó por NIÑO 💙`;
                
                votersRef.push({
                    nombre: nombre,
                    gender: 'boy',
                    timestamp: firebase.database.ServerValue.TIMESTAMP
                });
                
                createEmojiRain('boy');
                mostrarMensajePrediccion('boy');
            }

            // Animación del último voto
            lastVoteDiv.style.background = gender === 'girl' ? '#FF69B4' : '#4169E1';
            lastVoteDiv.style.color = 'white';
            setTimeout(() => {
                lastVoteDiv.style.background = '#FFD700';
                lastVoteDiv.style.color = '#333';
            }, 3000);
        });
    };

    // ========== MODAL PARA INGRESAR NOMBRE (VERSIÓN MEJORADA) ==========
    function mostrarModalNombre(gender, callback) {
        // Crear modal con diseño mejorado
        const modal = document.createElement('div');
        modal.className = 'vote-modal';
        modal.innerHTML = `
            <div class="modal-content-modern">
                <!-- Decoración superior -->
                <div class="modal-decoration">
                    <span class="modal-decoration-dot"></span>
                    <span class="modal-decoration-dot"></span>
                    <span class="modal-decoration-dot"></span>
                </div>
                
                <!-- Icono animado -->
                <div class="modal-icon-wrapper">
                    <div class="modal-icon-circle ${gender === 'girl' ? 'pink-circle' : 'blue-circle'}">
                        <span class="modal-icon-emoji">${gender === 'girl' ? '👧' : '👦'}</span>
                    </div>
                </div>
                
                <!-- Título -->
                <h3 class="modal-title">
                    ¡Votaste por <span class="${gender === 'girl' ? 'pink-text' : 'blue-text'}">${gender === 'girl' ? 'NIÑA' : 'NIÑO'}</span>!
                </h3>
                
                <!-- Subtítulo -->
                <p class="modal-subtitle">¿Cómo quieres aparecer en la lista de votantes?</p>
                
                <!-- Campo de entrada con icono -->
                <div class="modal-input-group">
                    <span class="modal-input-icon">✏️</span>
                    <input type="text" id="voterNameInput" class="modal-input-modern" 
                        placeholder="Escribe tu nombre (opcional)" maxlength="30" autocomplete="off">
                </div>
                
                <!-- Botones de acción -->
                <div class="modal-actions">
                    <button class="modal-action-btn confirm-btn" id="confirmNameBtn">
                        <span class="btn-icon">✓</span>
                        <span class="btn-text">CONFIRMAR</span>
                    </button>
                    
                    <button class="modal-action-btn skip-btn" id="skipNameBtn">
                        <span class="btn-icon">⏭️</span>
                        <span class="btn-text">SALTAR</span>
                    </button>
                    
                    <button class="modal-action-btn cancel-btn" id="cancelVoteBtn">
                        <span class="btn-icon">✗</span>
                        <span class="btn-text">CANCELAR</span>
                    </button>
                </div>
                
                <!-- Mensaje opcional -->
                <p class="modal-footnote">✨ Tu nombre hará más divertida la votación ✨</p>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Animar entrada
        setTimeout(() => {
            modal.style.opacity = '1';
        }, 10);
        
        // Enfocar el input
        setTimeout(() => document.getElementById('voterNameInput').focus(), 300);
        
        // Manejar botones
        document.getElementById('confirmNameBtn').onclick = () => {
            const nombre = document.getElementById('voterNameInput').value.trim();
            cerrarModal(modal, () => callback(nombre || 'Anónimo'));
        };
        
        document.getElementById('skipNameBtn').onclick = () => {
            cerrarModal(modal, () => callback('Anónimo'));
        };
        
        document.getElementById('cancelVoteBtn').onclick = () => {
            cerrarModal(modal, () => {
                mostrarNotificacion('❌ Voto cancelado', '#f44336');
            });
        };
        
        // Permitir Enter para confirmar
        document.getElementById('voterNameInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                document.getElementById('confirmNameBtn').click();
            }
        });
        
        // Cerrar al hacer clic fuera del modal
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                cerrarModal(modal, () => {
                    mostrarNotificacion('❌ Voto cancelado', '#f44336');
                });
            }
        });
    }

    // Función para cerrar modal con animación
    function cerrarModal(modal, callback) {
        modal.style.animation = 'fadeOut 0.3s ease-out forwards';
        setTimeout(() => {
            document.body.removeChild(modal);
            if (callback) callback();
        }, 300);
    }

    // ========== FUNCIÓN PARA MOSTRAR MENSAJE DE PREDICCIÓN ==========
    function mostrarMensajePrediccion(gender) {
        const container = document.getElementById('predictionMessageContainer');
        
        // Limpiar mensajes anteriores
        container.innerHTML = '';
        
        // Crear nuevo mensaje
        const mensajeDiv = document.createElement('div');
        mensajeDiv.className = 'prediction-message';
        
        if (gender === 'girl') {
            mensajeDiv.innerHTML = '🎉 ¡Coincido! Puede que sea niña... o no! 🎉';
            mensajeDiv.style.background = '#ff69b4';
            mensajeDiv.style.color = 'white';
        } else {
            mensajeDiv.innerHTML = '🎉 ¡Yo también lo creo! O tal vez nos sorprenda 🎉';
            mensajeDiv.style.background = '#4169e1';
            mensajeDiv.style.color = 'white';
        }

        container.appendChild(mensajeDiv);

        // Eliminar después de 5 segundos
        setTimeout(() => {
            if (container.firstChild) {
                container.innerHTML = '';
            }
        }, 5000);
    }

    // ========== FUNCIÓN PARA REPRODUCIR AUDIO DE GÉNERO ==========
    function reproducirAudioGenero(genero) {
        const audioFondo = document.getElementById('fondoAudio');
        const audioGenero = document.getElementById(genero === 'nina' ? 'ninaAudio' : 'ninoAudio');
        
        // Si hay un audio de género reproduciéndose, detenerlo
        if (audioGeneroActual && !audioGeneroActual.paused) {
            audioGeneroActual.pause();
            audioGeneroActual.currentTime = 0;
        }
        
        // Guardar tiempo actual del audio de fondo si está sonando
        if (musicaFondoReproduciendo && !audioFondo.paused) {
            tiempoActualFondo = audioFondo.currentTime;
            audioFondo.pause();
        }
        
        // Reproducir nuevo audio de género
        audioGenero.play().catch(e => console.log("Error al reproducir:", e));
        audioGeneroActual = audioGenero;
        
        // Cuando termine el audio de género, reanudar el de fondo
        audioGenero.onended = function() {
            if (musicaFondoReproduciendo) {
                audioFondo.currentTime = tiempoActualFondo;
                audioFondo.play().catch(e => console.log("Error al reanudar:", e));
            }
            audioGeneroActual = null;
        };
    }

    // ========== BOTONES DE GÉNERO CON AUDIO ==========
    document.getElementById('girlBtn').addEventListener('click', function() {
        this.style.transform = 'scale(1.2)';
        setTimeout(() => this.style.transform = 'scale(1)', 300);
        createEmojiRain('girl');
        reproducirAudioGenero('nina');
    });

    document.getElementById('boyBtn').addEventListener('click', function() {
        this.style.transform = 'scale(1.2)';
        setTimeout(() => this.style.transform = 'scale(1)', 300);
        createEmojiRain('boy');
        reproducirAudioGenero('nino');
    });

    // ========== FUNCIÓN PARA DETENER AUDIO DE GÉNERO ==========
    window.detenerAudioGenero = function() {
        const audioFondo = document.getElementById('fondoAudio');
        const audioNina = document.getElementById('ninaAudio');
        const audioNino = document.getElementById('ninoAudio');
        
        // Detener cualquier audio de género que esté sonando
        audioNina.pause();
        audioNino.pause();
        audioNina.currentTime = 0;
        audioNino.currentTime = 0;
        
        // Si la música de fondo estaba sonando antes, la reanudamos
        if (musicaFondoReproduciendo) {
            audioFondo.currentTime = tiempoActualFondo;
            audioFondo.play().catch(e => console.log("Error al reanudar:", e));
        }
        
        // Limpiar la variable del audio actual
        audioGeneroActual = null;
        
        // Mostrar notificación
        mostrarNotificacion('⏹️ Canción detenida', '#DC143C');
    };

    // Función auxiliar para notificaciones (mejorada)
    function mostrarNotificacion(mensaje, color = '#333') {
        const notificacion = document.createElement('div');
        notificacion.innerHTML = mensaje;
        notificacion.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: ${color};
            color: white;
            padding: 15px 30px;
            border-radius: 60px;
            font-weight: bold;
            z-index: 21000;
            animation: slideDown 0.3s;
            box-shadow: 0 10px 25px rgba(0,0,0,0.3);
            border: 2px solid #FFD700;
            font-size: 1.1rem;
        `;
        document.body.appendChild(notificacion);
        
        setTimeout(() => {
            notificacion.style.animation = 'slideUp 0.3s';
            setTimeout(() => notificacion.remove(), 300);
        }, 2000);
    }

    // ========== FUNCIÓN PARA CONTROLAR MÚSICA DE FONDO ==========
    window.toggleMusic = function() {
        const audio = document.getElementById('fondoAudio');
        const btn = document.getElementById('musicButton');
        const icon = btn.querySelector('.music-icon');
        
        if (musicaFondoReproduciendo) {
            audio.pause();
            icon.textContent = '🔇';
            btn.classList.remove('playing');
            musicaFondoReproduciendo = false;
            mostrarNotificacion('🔇 Música pausada', '#666');
        } else {
            // Verificar que no haya un audio de género sonando
            if (!audioGeneroActual || audioGeneroActual.paused) {
                audio.play().catch(e => console.log("Error al reproducir:", e));
                icon.textContent = '🔊';
                btn.classList.add('playing');
                musicaFondoReproduciendo = true;
                mostrarNotificacion('🔊 Música de fondo', '#4CAF50');
            }
        }
    };

    // ========== FUNCIÓN PARA CAMBIAR VOLUMEN ==========
    window.changeVolume = function(volumen) {
        const audioFondo = document.getElementById('fondoAudio');
        const audioNina = document.getElementById('ninaAudio');
        const audioNino = document.getElementById('ninoAudio');
        
        audioFondo.volume = volumen;
        audioNina.volume = volumen;
        audioNino.volume = volumen;
    };

    // ========== CONTADOR REGRESIVO ==========
    function updateCountdown() {
        const now = new Date().getTime();
        const distance = eventDate - now;

        if (distance > 0) {
            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);

            document.getElementById('days').textContent = days.toString().padStart(2, '0');
            document.getElementById('hours').textContent = hours.toString().padStart(2, '0');
            document.getElementById('minutes').textContent = minutes.toString().padStart(2, '0');
            document.getElementById('seconds').textContent = seconds.toString().padStart(2, '0');
        }
    }

    updateCountdown();
    setInterval(updateCountdown, 1000);

    // ========== CREAR ANIMALES FLOTANTES ==========
    const animals = ['🦒', '🐘', '🐧', '🦁', '🐨', '🦊', '🐼', '🐸', '🦉', '🐢'];
    const floatingContainer = document.getElementById('floatingAnimals');

    for (let i = 0; i < 30; i++) {
        const animal = document.createElement('span');
        animal.className = 'floating-animal';
        animal.textContent = animals[Math.floor(Math.random() * animals.length)];
        animal.style.left = `${Math.random() * 100}%`;
        animal.style.top = `${Math.random() * 100}%`;
        animal.style.animationDelay = `${Math.random() * 10}s`;
        animal.style.animationDuration = `${15 + Math.random() * 15}s`;
        animal.style.fontSize = `${1.5 + Math.random() * 3}rem`;
        animal.style.opacity = `${0.1 + Math.random() * 0.2}`;
        floatingContainer.appendChild(animal);
    }

    // ========== LLUVIA DE EMOJIS ==========
    function createEmojiRain(gender) {
        const emojis = gender === 'girl' 
            ? ['🎀', '🌸', '💖', '👧', '💕', '🦋', '🌺', '👗', '💝', '✨', '👸', '🌸', '💞', '💓', '💗']
            : ['🚗', '⚽', '💙', '👦', '🦁', '🚀', '🤖', '👕', '💪', '✨', '👑', '⚡', '💫', '⭐', '🌟'];

        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const emoji = document.createElement('div');
                emoji.innerHTML = emojis[Math.floor(Math.random() * emojis.length)];
                emoji.style.cssText = `
                    position: fixed;
                    left: ${Math.random() * 100}vw;
                    top: -50px;
                    font-size: ${Math.random() * 30 + 25}px;
                    pointer-events: none;
                    z-index: 10000;
                    animation: rainFall ${Math.random() * 3 + 2}s linear forwards;
                    filter: drop-shadow(0 0 10px ${gender === 'girl' ? '#FF69B4' : '#4169E1'});
                `;
                document.body.appendChild(emoji);

                setTimeout(() => emoji.remove(), 5000);
            }, i * 30);
        }
    }

    // ========== FUNCIÓN PARA CÓMO LLEGAR ==========
    window.getDirections = function() {
        const linkCorrecto = "https://maps.app.goo.gl/JgYvTy5NYEGnZjg57";
        window.open(linkCorrecto, '_blank');
        
        mostrarNotificacion('📍 Abriendo ubicación en Tláhuac', '#25D366');
    };

    // ========== FUNCIÓN PARA COPIAR DIRECCIÓN ==========
    window.copyAddress = function() {
        const address = "Estacion Pino Suárez MZ77 LT20, La Estación, Tláhuac, 13319 Ciudad de México, CDMX";

        navigator.clipboard.writeText(address).then(() => {
            const copyBtn = document.querySelector('.copy-btn');
            const originalText = copyBtn.textContent;
            copyBtn.textContent = '✅ ¡COPIADO!';
            copyBtn.style.background = '#4CAF50';
            copyBtn.style.color = 'white';

            setTimeout(() => {
                copyBtn.textContent = originalText;
                copyBtn.style.background = '#FFD700';
                copyBtn.style.color = '#333';
            }, 2000);
            
            mostrarNotificacion('📋 Dirección copiada', '#4CAF50');
        });
    };

    // ========== FUNCIÓN PARA CONFIRMAR ASISTENCIA POR WHATSAPP ==========
    window.confirmarAsistencia = function(parentesco) {
        let numero = "";
        let mensaje = "";
        
        if (parentesco === 'papa') {
            numero = "521234567890"; // CAMBIA POR EL NÚMERO DE PAPÁ
            mensaje = encodeURIComponent(
                '🎮 ¡Hola Luis! Confirmo mi asistencia a la Revelación de Género 🎮\n\n' +
                '📅 Sábado 30 de Marzo, 2:00 PM\n' +
                '📍 Tláhuac\n\n' +
                '🌟 ¡Ya quiero descubrir si es niño o niña! 🌟'
            );
        } else {
            numero = "521234567891"; // CAMBIA POR EL NÚMERO DE MAMÁ
            mensaje = encodeURIComponent(
                '💎 ¡Hola Rubí! Confirmo mi asistencia a la Revelación de Género 💎\n\n' +
                '📅 Sábado 30 de Marzo, 2:00 PM\n' +
                '📍 Tláhuac\n\n' +
                '🌟 ¡Ya quiero descubrir si es niño o niña! 🌟'
            );
        }

        window.open(`https://wa.me/${numero}?text=${mensaje}`, '_blank');

        mostrarNotificacion(`✅ Confirmación enviada a ${parentesco === 'papa' ? 'Luis' : 'Rubí'}`, '#25D366');
    };

    // Inicializar displays
    updateVoteDisplay();
});