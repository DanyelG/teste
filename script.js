// Banco de Dados Principal
let profiles = JSON.parse(localStorage.getItem('todo_profiles')) || {};
let currentUserName = localStorage.getItem('active_user');
let calendarDate = new Date();

function init() {
    updateDate();
    // Verifica se o usuário ativo realmente existe no banco
    if (!currentUserName || !profiles[currentUserName]) {
        currentUserName = null;
        localStorage.removeItem('active_user');
        showUserModal(true);
    } else {
        renderApp();
    }
}

// APP PRINCIPAL
function renderApp() {
    if (!currentUserName) return;
    document.getElementById('greeting').innerText = `Olá, ${currentUserName}!`;
    renderTasks();
    renderCalendar();
}

function renderTasks() {
    const list = document.getElementById('taskList');
    list.innerHTML = '';
    
    // FILTRO CRÍTICO: Isola apenas as tarefas do usuário atual que não estão concluídas
    const allUserTasks = profiles[currentUserName] || [];
    const activeTasks = allUserTasks.filter(t => !t.completed);
    
    document.getElementById('task-counter').innerText = `${activeTasks.length} abertas`;
    activeTasks.length === 0 ? document.getElementById('empty-state').classList.remove('hidden') : document.getElementById('empty-state').classList.add('hidden');

    activeTasks.forEach(task => {
        const li = document.createElement('li');
        li.id = `li-${task.id}`;
        const dataFormatada = task.date ? task.date.split('-').reverse().join('/') : 'Sem prazo';

        li.innerHTML = `
            <div id="content-${task.id}">
                <div class="task-main">
                    <span class="task-text">${task.text}</span>
                    <div class="task-actions">
                        <button class="btn-action btn-check" onclick="animateAction(this, ${task.id}, 'success')"><i class="fas fa-check"></i></button>
                        <button class="btn-action btn-edit" onclick="startEdit(${task.id}, '${task.text.replace(/'/g, "\\'")}', '${task.date}')"><i class="fas fa-pen"></i></button>
                        <button class="btn-action btn-del" onclick="animateAction(this, ${task.id}, 'danger')"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
                <div class="task-date-badge" style="font-size:0.7rem; color:#94a3b8; margin-top:5px">
                    <i class="far fa-calendar"></i> ${dataFormatada}
                </div>
            </div>
        `;
        list.appendChild(li);
    });
}

// EDIÇÃO COMPLETA
function startEdit(id, oldText, oldDate) {
    const container = document.getElementById(`content-${id}`);
    container.innerHTML = `
        <div class="edit-container">
            <input type="text" id="edit-text-${id}" class="edit-input" value="${oldText}">
            <input type="date" id="edit-date-${id}" class="edit-input" value="${oldDate}">
            <div class="edit-actions">
                <button class="btn-action btn-check" onclick="saveEdit(${id})"><i class="fas fa-save"></i></button>
                <button class="btn-action btn-del" onclick="renderTasks()"><i class="fas fa-times"></i></button>
            </div>
        </div>
    `;
    document.getElementById(`edit-text-${id}`).focus();
}

function saveEdit(id) {
    const newText = document.getElementById(`edit-text-${id}`).value.trim();
    const newDate = document.getElementById(`edit-date-${id}`).value;
    
    if (newText) {
        profiles[currentUserName] = profiles[currentUserName].map(t => 
            t.id === id ? {...t, text: newText, date: newDate} : t
        );
        saveData();
        renderApp();
    }
}

// ANIMAÇÕES E FILTRO DE SAÍDA
function animateAction(btn, id, type) {
    const li = btn.closest('li');
    li.classList.add(`fade-out-${type}`);
    setTimeout(() => {
        if(type === 'success') {
            profiles[currentUserName] = profiles[currentUserName].map(t => t.id === id ? {...t, completed: true} : t);
        } else {
            profiles[currentUserName] = profiles[currentUserName].filter(t => t.id !== id);
        }
        saveData(); 
        renderApp();
    }, 450);
}

// CALENDÁRIO ISOLADO POR USUÁRIO
function renderCalendar() {
    const grid = document.getElementById('calendarGrid');
    grid.innerHTML = '';
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    document.getElementById('calendar-header').innerText = `${monthNames[month]} ${year}`;

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    // Filtra datas de tarefas pendentes APENAS do usuário atual
    const userPendingDates = (profiles[currentUserName] || [])
        .filter(t => !t.completed && t.date)
        .map(t => t.date);

    for (let i = 0; i < firstDay; i++) grid.innerHTML += `<div></div>`;
    for (let d = 1; d <= daysInMonth; d++) {
        const fullDate = `${year}-${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        const isToday = (d === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear()) ? 'today' : '';
        const hasTask = userPendingDates.includes(fullDate) ? 'has-task' : '';
        grid.innerHTML += `<div class="day ${isToday} ${hasTask}">${d}</div>`;
    }
}

// NAVEGAÇÃO CALENDÁRIO
document.getElementById('prevMonth').onclick = () => { calendarDate.setMonth(calendarDate.getMonth() - 1); renderCalendar(); };
document.getElementById('nextMonth').onclick = () => { calendarDate.setMonth(calendarDate.getMonth() + 1); renderCalendar(); };

// GESTÃO DE USUÁRIOS
function showUserModal(isForced = false) {
    const modal = document.getElementById('user-modal');
    modal.classList.remove('hidden');
    const list = document.getElementById('user-list');
    list.innerHTML = '';
    document.getElementById('close-modal').classList.toggle('hidden', isForced || !currentUserName);
    document.getElementById('close-modal').onclick = () => modal.classList.add('hidden');

    Object.keys(profiles).forEach(name => {
        const card = document.createElement('div');
        card.className = 'user-card';
        card.innerHTML = `<span class="user-name-clickable">${name}</span><button onclick="deleteProfile('${name}')" style="margin-right:15px; border:none; background:none; cursor:pointer; color:#94a3b8"><i class="fas fa-trash"></i></button>`;
        card.querySelector('.user-name-clickable').onclick = () => selectUser(name);
        list.appendChild(card);
    });
    
    const reachedLimit = Object.keys(profiles).length >= 2;
    document.getElementById('new-user-section').classList.toggle('hidden', reachedLimit);
    document.getElementById('limit-msg').classList.toggle('hidden', !reachedLimit);
}

function selectUser(name) { 
    currentUserName = name; 
    localStorage.setItem('active_user', name); 
    document.getElementById('user-modal').classList.add('hidden'); 
    renderApp(); 
}

function deleteProfile(name) { 
    if(confirm(`Excluir perfil "${name}" e todas as suas tarefas?`)) { 
        delete profiles[name]; 
        if(name === currentUserName) { 
            currentUserName = null; 
            localStorage.removeItem('active_user'); 
        } 
        saveData(); 
        showUserModal(!currentUserName); 
    } 
}

function saveData() { localStorage.setItem('todo_profiles', JSON.stringify(profiles)); }
function updateDate() { document.getElementById('date-display').innerText = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); }

// ADD TAREFA
document.getElementById('addBtn').onclick = () => {
    const text = document.getElementById('taskInput').value.trim();
    const date = document.getElementById('taskDate').value;
    if(!text) return;
    if(!profiles[currentUserName]) profiles[currentUserName] = [];
    profiles[currentUserName].push({id: Date.now(), text, date, completed: false});
    document.getElementById('taskInput').value = '';
    saveData(); 
    renderApp();
};

document.getElementById('createBtn').onclick = () => {
    const name = document.getElementById('newUserName').value.trim();
    if(name && !profiles[name]) { 
        profiles[name] = []; 
        saveData(); 
        selectUser(name); 
    }
};

document.getElementById('switchUserBtn').onclick = () => showUserModal(false);

init();