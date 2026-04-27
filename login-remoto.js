document.addEventListener("DOMContentLoaded", () => {
    const pinDisplay = document.getElementById('pin-display');
    const dots = pinDisplay.querySelectorAll('span');
    const errorMessage = document.getElementById('error-message');
    let currentPin = '';

    // Eventos Numéricos
    document.querySelectorAll('.key').forEach(button => {
        button.addEventListener('click', () => {
            if (currentPin.length < 6) {
                const value = button.getAttribute('data-value');
                currentPin += value;
                updateDisplay();
                errorMessage.style.opacity = '0';
            }
        });
    });

    // Botão Apagar
    document.getElementById('key-clear').addEventListener('click', () => {
        currentPin = currentPin.slice(0, -1);
        updateDisplay();
    });

    // Botão Entrar
    document.getElementById('key-submit').addEventListener('click', (e) => {
        e.preventDefault();
        if (currentPin.length === 6) {
            fazerLogin();
        } else {
            showError("Digite o código completo");
        }
    });

    function updateDisplay() {
        dots.forEach((dot, index) => {
            if (index < currentPin.length) {
                dot.classList.add('filled');
            } else {
                dot.classList.remove('filled');
            }
        });
    }

    // --- FUNÇÃO LOGIN BLINDADA ---
    function fazerLogin() {
        const formData = new FormData();
        formData.append('action', 'login');
        formData.append('pin', currentPin);

        fetch('api.php', {
            method: 'POST',
            body: formData,
            headers: { 'Accept': 'application/json' }
        })
        .then(response => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.text(); // Lê como texto primeiro para evitar crash
        })
        .then(text => {
            try {
                const data = JSON.parse(text); // Tenta converter
                
                if (data.status === 'sucesso') {
                    sessionStorage.setItem('iasd_remoto_logado', 'true');
                    setTimeout(() => { window.location.href = 'painel.html'; }, 100);
                } else {
                    vibrateError();
                    currentPin = '';
                    updateDisplay();
                    showError(data.msg || "Código incorreto");
                }
            } catch (e) {
                console.error("Erro JSON. Resposta do servidor:", text);
                showError("Erro no servidor (ver console)");
            }
        })
        .catch(err => {
            console.error(err);
            showError("Erro de conexão");
        });
    }

    function showError(msg) {
        errorMessage.textContent = msg;
        errorMessage.style.opacity = '1';
        errorMessage.style.color = '#ff4b4b';
    }

    function vibrateError() {
        const card = document.querySelector('.login-card');
        card.style.animation = 'none';
        card.offsetHeight; 
        card.style.animation = 'shake 0.4s ease';
    }

    const styleSheet = document.createElement("style");
    styleSheet.innerText = `
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-10px); }
            75% { transform: translateX(10px); }
        }
    `;
    document.head.appendChild(styleSheet);
});