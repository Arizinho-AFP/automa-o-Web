// app-remoto.js - Versão Igreja com Scroll Picker Inteligente

// Segurança (Descomente quando for entregar)
if (sessionStorage.getItem("iasd_remoto_logado") !== "true") {
  window.location.href = "index.html";
}

let schedules = [];
let newScheduleAction = 1;
let selectedDays = [];
let currentTargetId = null;
let isGroupTarget = false;

document.addEventListener("DOMContentLoaded", () => {
  const logoutBtn = document.querySelector(".logout-button");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      sessionStorage.removeItem("iasd_remoto_logado");
      window.location.href = "index.html";
    });
  }

  // Oculta Splash se existir
  const splash = document.getElementById("tela-splash");
  if(splash) splash.style.display = "none";
  
  // Mostra Painel
  const panel = document.getElementById("panel-container");
  if(panel) panel.style.display = "block";

  const statusMessage = document.getElementById("status-message");
  if (statusMessage) {
    statusMessage.textContent = "Modo Remoto";
    statusMessage.className = "online";
  }

  document.querySelectorAll(".device-card").forEach((c) => c.classList.remove("disabled"));
  document.querySelectorAll(".switch input").forEach((t) => (t.disabled = false));

  handleNavigation();
  checkStatus(); 
  setInterval(checkStatus, 2000);
});

// --- API ---
function checkStatus() {
  fetch("api.php")
    .then((res) => res.json())
    .then((states) => updateUI(states))
    .catch((err) => console.error("Erro nuvem", err));
}

function updateUI(states) {
  for (const deviceId in states) {
    const toggle = document.getElementById("switch-" + deviceId);
    if (toggle) {
      const novoEstado = states[deviceId] == 1;
      if (toggle.checked !== novoEstado) toggle.checked = novoEstado;
    }
  }
}

function toggleDevice(deviceId, isChecked) {
  sendCommand(deviceId, isChecked ? "1" : "0", 0);
}

function toggleAll(group, state, timer = 0) {
  const stateVal = state === "on" ? "1" : "0";
  sendCommand(group, stateVal, timer);
}

function sendCommand(id, estado, timer) {
  const formData = new FormData();
  formData.append("id", id);
  formData.append("estado", estado);
  formData.append("timer", timer);

  fetch("api.php", { method: "POST", body: formData })
    .then(() => checkStatus())
    .catch((err) => {
      console.error("Erro envio", err);
      // Reverte visualmente se falhar
      if (!id.includes("_") && id !== "luzes" && id !== "ventiladores") {
        const el = document.getElementById("switch-" + id);
        if (el) el.checked = !el.checked;
      }
    });
}

// --- AGENDA ---
function loadSchedules() {
  fetch("api.php?rota=agenda")
    .then((res) => res.json())
    .then((data) => {
      schedules = Array.isArray(data) ? data : [];
      renderSchedules();
    })
    .catch((err) => {
      console.error("Erro agenda:", err);
      const list = document.getElementById("lista-agendamentos");
      if(list) list.innerHTML = "<p>Erro ao carregar agenda remota.</p>";
    });
}

function uploadSchedules() {
  fetch("api.php?rota=agenda", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(schedules),
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.status === "agenda_salva") {
        closeAgendaModal();
        loadSchedules();
      } else {
        alert("Erro ao salvar na nuvem.");
      }
    })
    .catch((err) => alert("Erro de conexão nuvem."));
}

function renderSchedules() {
  const list = document.getElementById("lista-agendamentos");
  if (!list) return;
  
  list.innerHTML = "";
  if (schedules.length === 0) {
    list.innerHTML = "<p style='text-align:center; color:#888; margin-top:30px;'>Nenhum agendamento na nuvem.</p>";
    return;
  }

  const daysMap = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const deviceNames = {
    luz_01: "Lâmpada 01", luz_02: "Lâmpada 02", luz_03: "Lâmpada 03",
    luz_04: "Lâmpada 04", luz_05: "Lâmpada 05", luz_06: "Lâmpada 06", luz_07: "Lâmpada 07",
    vent_01: "Ventilador 01", vent_02: "Ventilador 02", vent_03: "Ventilador 03",
    vent_04: "Ventilador 04", vent_05: "Ventilador 05", vent_06: "Ventilador 06",
    vent_07: "Ventilador 07", vent_08: "Ventilador 08", vent_09: "Ventilador 09"
  };

  schedules.forEach((item, index) => {
    const timeStr = `${String(item.h).padStart(2, "0")}:${String(item.m).padStart(2, "0")}`;
    
    let dayStr = item.d === -1 ? "Todos os dias" : daysMap[item.d];
    let iconStr = '<i class="fa-regular fa-calendar"></i>';
    let extraStyle = '';

    if (item.once) {
        dayStr = "Timer Temporário";
        iconStr = '<i class="fa-solid fa-hourglass-half"></i>';
        extraStyle = 'border-left: 4px solid #003366;';
    }

    const actionStr = item.s === 1 ? "LIGAR" : "DESLIGAR";
    const colorAction = item.s === 1 ? "#28a745" : "#dc3545";
    const name = deviceNames[item.id] || item.id;

    const html = `
            <div class="schedule-card" style="${extraStyle}">
                <div class="schedule-info">
                    <h4>${name} <span style="font-size:0.8em; color:${colorAction}">(${actionStr})</span></h4>
                    <p>${iconStr} ${dayStr}</p>
                </div>
                <div class="schedule-time">${timeStr}</div>
                <button class="btn-delete" onclick="deleteSchedule(${index})"><i class="fa-solid fa-trash"></i></button>
            </div>`;
    list.innerHTML += html;
  });
}

function deleteSchedule(index) {
  if (confirm("Apagar este agendamento?")) {
    schedules.splice(index, 1);
    uploadSchedules();
  }
}

// --- MODAIS ---
function openAgendaModal() {
  document.getElementById("agenda-modal").style.display = "flex";
  selectedDays = []; newScheduleAction = 1; updateModalUI();
  
  // INICIA O PICKER VISUAL (Cria os números)
  initTimePicker();

  // Reseta os inputs escondidos
  const selHora = document.getElementById("sel-hora");
  const selMin = document.getElementById("sel-min");
  if(selHora) selHora.value = "";
  if(selMin) selMin.value = "";
}

function closeAgendaModal() { document.getElementById("agenda-modal").style.display = "none"; }
function setAgendaAction(val) { newScheduleAction = val; updateModalUI(); }
function toggleDay(dayIndex) {
  const idx = selectedDays.indexOf(dayIndex);
  if (idx > -1) selectedDays.splice(idx, 1); else selectedDays.push(dayIndex);
  updateModalUI();
}
function updateModalUI() {
  document.getElementById("btn-action-on").className = newScheduleAction === 1 ? "toggle-option selected" : "toggle-option";
  document.getElementById("btn-action-off").className = newScheduleAction === 0 ? "toggle-option selected" : "toggle-option";
  for (let i = 0; i < 7; i++) {
    const el = document.getElementById("day-" + i);
    if (selectedDays.includes(i)) el.classList.add("active"); else el.classList.remove("active");
  }
}

function saveAgenda() {
  const device = document.getElementById("agenda-device").value;

  // LÊ OS VALORES DOS INPUTS ESCONDIDOS (Preenchidos pelo Picker)
  const valHora = document.getElementById("sel-hora").value;
  const valMin = document.getElementById("sel-min").value;

  if (!valHora || !valMin || selectedDays.length === 0) { 
      alert("Por favor, selecione a hora, o minuto e os dias."); 
      return; 
  }

  const hour = parseInt(valHora);
  const minute = parseInt(valMin);

  selectedDays.forEach((day) => {
    schedules.push({ id: device, d: day, h: hour, m: minute, s: newScheduleAction });
  });
  uploadSchedules();
}

// --- TIMER ---
function openTimerModal(targetId, isGroup = false) {
  currentTargetId = targetId; isGroupTarget = isGroup;
  document.getElementById("modal-time-input").value = "";
  document.getElementById("timer-modal").style.display = "flex";
  document.getElementById("modal-time-input").focus();
}
function closeModal() { document.getElementById("timer-modal").style.display = "none"; currentTargetId = null; }
function setModalValue(val) { document.getElementById("modal-time-input").value = val; }

function confirmTimer() {
  const minutesVal = document.getElementById("modal-time-input").value;
  if (!minutesVal || minutesVal <= 0) { alert("Tempo inválido."); return; }
  const minutes = parseInt(minutesVal);

  if (isGroupTarget) toggleAll(currentTargetId, "on", minutes);
  else {
    const toggle = document.getElementById("switch-" + currentTargetId);
    if (toggle) toggle.checked = true;
    sendCommand(currentTargetId, "1", minutes);
  }
  
  // Agendamento de Desligamento
  const now = new Date();
  const offTime = new Date(now.getTime() + minutes * 60000);
  let targets = [];
  if (isGroupTarget) {
      const prefix = (currentTargetId === 'luzes') ? 'luz_' : 'vent_';
      document.querySelectorAll(`input[id^="switch-${prefix}"]`).forEach(el => targets.push(el.id.replace("switch-", "")));
  } else targets.push(currentTargetId);

  targets.forEach(devId => {
      schedules.push({
          id: devId, d: offTime.getDay(), h: offTime.getHours(), m: offTime.getMinutes(), s: 0, once: true
      });
  });
  uploadSchedules();
  closeModal();
}
function setTimer(deviceId) { openTimerModal(deviceId, false); }

// --- NAVEGAÇÃO ---
function handleNavigation() {
  window.addEventListener("hashchange", () => {
    let screenId = window.location.hash.substring(1);
    if (!screenId) screenId = "home";
    document.querySelectorAll(".tab-content").forEach((t) => (t.style.display = "none"));
    
    const tabName = (screenId === 'home' || screenId === 'agenda' || screenId === 'groups') ? screenId : 'home';
    const tela = document.getElementById("tab-" + tabName);
    if (tela) {
      tela.style.display = "block";
      if (tabName === "agenda") loadSchedules();
      
      document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
      const navItem = document.querySelector(`a[href="#${tabName}"]`);
      if(navItem) navItem.classList.add('active');
    }
  });
  
  const initialHash = window.location.hash.substring(1) || 'home';
  window.location.hash = initialHash;
}

// --- FILTRO DE CÔMODOS ---
function filterRoom(category, btnElement) {
    document.querySelectorAll('.room-btn').forEach(btn => btn.classList.remove('active'));
    if(btnElement) btnElement.classList.add('active');

    const cards = document.querySelectorAll('.device-card');
    cards.forEach(card => {
        const room = card.getAttribute('data-room');
        if (category === 'all' || room === category) {
            card.style.display = 'block'; 
            card.style.opacity = '0';
            setTimeout(() => card.style.opacity = '1', 50);
        } else {
            card.style.display = 'none'; 
        }
    });
}

// --- NOVO SISTEMA DE ROLAGEM INTELIGENTE (Auto-Select) ---

function initTimePicker() {
    createPickerColumn('hora', 24); // 00 a 23
    createPickerColumn('min', 60);  // 00 a 59
}

function createPickerColumn(type, count) {
    const container = document.getElementById(type === 'hora' ? "scroll-hora" : "scroll-min");
    if(!container) return;

    container.innerHTML = "";
    
    // Adiciona listener de rolagem para detectar parada
    let isScrolling;
    container.addEventListener('scroll', () => {
        window.clearTimeout(isScrolling);
        isScrolling = setTimeout(() => {
            snapToCenter(type, container);
        }, 150);
    });

    for (let i = 0; i < count; i++) {
        const val = String(i).padStart(2, '0');
        const div = document.createElement("div");
        div.className = "picker-item";
        div.innerText = val;
        div.onclick = () => selectItem(type, div, val);
        container.appendChild(div);
    }
}

// Função mágica que descobre qual número parou no meio
function snapToCenter(type, container) {
    const itemHeight = 40; // Altura definida no CSS
    const scrollTop = container.scrollTop;
    
    let index = Math.round(scrollTop / itemHeight);
    
    const items = container.querySelectorAll('.picker-item');
    if (index < 0) index = 0;
    if (index >= items.length) index = items.length - 1;

    const targetElement = items[index];
    const value = targetElement.innerText;

    selectItem(type, targetElement, value);
}

function selectItem(type, element, value) {
    const container = document.getElementById(type === 'hora' ? "scroll-hora" : "scroll-min");
    const inputHidden = document.getElementById(type === 'hora' ? "sel-hora" : "sel-min");

    // 1. Atualiza visual
    container.querySelectorAll('.picker-item').forEach(el => el.classList.remove('selected'));
    element.classList.add('selected');

    // 2. Centraliza suavemente
    container.scrollTo({
        top: element.offsetTop - 60,
        behavior: 'smooth'
    });

    // 3. SALVA O VALOR
    if(inputHidden) {
        inputHidden.value = value;
    }
}