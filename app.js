// app.js (Versão Hostgator)

// Verifica o estado a cada 2 segundos
setInterval(checkStatus, 2000);

function checkStatus() {
    fetch('api.php')
        .then(response => response.json())
        .then(states => {
            updateUI(states);
            // Atualiza status visual
            const statusMessage = document.getElementById("status-message");
            if(statusMessage) {
                statusMessage.textContent = "Nuvem Conectada";
                statusMessage.className = "online";
            }
        })
        .catch(err => console.error("Erro ao ler nuvem", err));
}

function updateUI(states) {
  for (const deviceId in states) {
    const toggle = document.getElementById("switch-" + deviceId);
    if (toggle) {
      const novoEstado = states[deviceId] === 1; 
      if (toggle.checked !== novoEstado) {
        toggle.checked = novoEstado;
      }
    }
  }
}

// Enviar Comando para a Hostgator
function toggleDevice(deviceId, isChecked) {
    const state = isChecked ? "1" : "0"; // PHP gosta de 1 e 0
    
    const formData = new FormData();
    formData.append('id', deviceId);
    formData.append('estado', state);

    fetch('api.php', { method: 'POST', body: formData })
        .catch(err => {
            console.error("Erro ao enviar", err);
            // Reverte botão se falhar
            document.getElementById("switch-" + deviceId).checked = !isChecked;
        });
}

function toggleAll(group, state) {
    const stateVal = (state === 'on') ? "1" : "0";
    // Na versão remota, vamos simplificar e mandar comando individual loopado
    // ou tratar no PHP. Para manter simples, vamos mandar o grupo para o PHP tratar se quiser
    // ou fazer um loop aqui. 
    // Vamos mandar para o PHP tratar como ID especial, ou melhor:
    // Vamos fazer loop aqui para garantir visual
    
    const prefix = (group === 'luzes') ? 'luz_' : 'vent_';
    const checkboxes = document.querySelectorAll(`input[id^="switch-${prefix}"]`);
    
    checkboxes.forEach(cb => {
        cb.checked = (state === 'on');
        toggleDevice(cb.id.replace('switch-', ''), cb.checked);
    });
}

// Funções de Modal (Simplificadas para remoto)
function openTimerModal(targetId, isGroup) {
    alert("Timer via internet ainda não disponível nesta versão simples.");
}
function setTimer(id) {
    alert("Timer via internet ainda não disponível nesta versão simples.");
}

// Inicializa
document.addEventListener("DOMContentLoaded", () => {
    // Removemos a tela de splash e login para acesso direto (ou podes manter)
    document.getElementById("tela-splash").style.display = "none";
    document.getElementById("panel-container").style.display = "block";
    document.getElementById("tela-home").style.display = "block";
    
    checkStatus(); // Primeira verificação
});