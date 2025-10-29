const db = new PouchDB('tareas');

const appshell = document.getElementById('appshell');
const indicator = document.getElementById('connection-indicator');
const toastContainer = document.querySelector('.toast-container');

const inputName = document.getElementById('nombre');
const inputFecha = document.getElementById('fecha');
const btnAdd = document.getElementById('btnAdd');
const btnShowPendientes = document.getElementById('btnShowPendientes');
const btnShowRealizadas = document.getElementById('btnShowRealizadas');
const btnClearDone = document.getElementById('btnClearDone');
const listContainer = document.getElementById('listContainer');

let viewMode = 'pendientes';

window.showToast = showToast;


function showToast(message, type = 'info') {
  const toastHtml = `
    <div class="toast align-items-center text-white bg-${type} border-0" role="alert" aria-live="assertive" aria-atomic="true">
      <div class="d-flex">
        <div class="toast-body">${message}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    </div>`;
  toastContainer.insertAdjacentHTML('beforeend', toastHtml);
  const el = toastContainer.lastElementChild;
  const t = new bootstrap.Toast(el, { delay: 3500 });
  t.show();
  el.addEventListener('hidden.bs.toast', () => el.remove());
}

function handleOnline() {
  appshell.classList.remove('appshell-offline');
  indicator.textContent = 'online';
  indicator.classList.remove('bg-warning', 'bg-danger');
  indicator.classList.add('bg-success');
  showToast('Conexión restaurada', 'success');
}

function handleOffline() {
  appshell.classList.add('appshell-offline');
  indicator.textContent = 'offline';
  indicator.classList.remove('bg-success');
  indicator.classList.add('bg-warning');
  showToast('Estás sin conexión — Modo offline', 'warning');
}

window.addEventListener('online', handleOnline);
window.addEventListener('offline', handleOffline);

function validarForm() {
  if (!inputName.value.trim()) {
    showToast('Ingresa un nombre para la tarea', 'warning');
    return false;
  }
  return true;
}

btnAdd.addEventListener('click', async () => {
  if (!validarForm()) return;
  const tarea = {
    _id: new Date().toISOString(),
    nombre: inputName.value.trim(),
    fecha: inputFecha.value || new Date().toISOString().slice(0,10),
    estatus: 'pendiente'
  };
  try {
    await db.put(tarea);
    inputName.value = '';
    inputFecha.value = '';
    showToast('Tarea creada', 'success');
    renderList();
  } catch (err) {
    console.error(err);
    showToast('Error guardando tarea', 'danger');
  }
});

btnShowPendientes.addEventListener('click', () => { viewMode = 'pendientes'; toggleViewButtons(); renderList(); });
btnShowRealizadas.addEventListener('click', () => { viewMode = 'realizadas'; toggleViewButtons(); renderList(); });

btnClearDone.addEventListener('click', () => {
  const doneTitles = listContainer.querySelectorAll('.done');
  if (!doneTitles.length) {
    showToast('No hay tareas completadas visibles', 'info');
    return;
  }
  doneTitles.forEach(t => {
    const card = t.closest('.task-card');
    if (card) card.remove();
  });
  showToast('Tareas eliminadas', 'info');
});

function toggleViewButtons() {
  btnShowPendientes.classList.toggle('active', viewMode === 'pendientes');
  btnShowRealizadas.classList.toggle('active', viewMode === 'realizadas');
}

async function renderList() {
  listContainer.innerHTML = '<p class="small-muted">Cargando...</p>';
  try {
    const res = await db.allDocs({ include_docs: true, descending: false });
    const docs = res.rows.map(r => r.doc).filter(Boolean);
    const filtered = (viewMode === 'pendientes') ? docs.filter(d => d.estatus === 'pendiente') : docs.filter(d => d.estatus === 'realizada');
    if (!filtered.length) {
      listContainer.innerHTML = `<div class="alert alert-secondary">No hay tareas ${viewMode === 'pendientes' ? 'pendientes' : 'realizadas'}.</div>`;
      return;
    }
    listContainer.innerHTML = '';
    filtered.sort((a,b) => a.fecha.localeCompare(b.fecha));
    filtered.forEach(doc => {
      const card = document.createElement('div');
      card.className = 'card task-card p-2';
      const row = document.createElement('div');
      row.className = 'd-flex align-items-center justify-content-between';
      const left = document.createElement('div');
      left.className = 'd-flex align-items-start gap-2';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = (doc.estatus === 'realizada');
      checkbox.className = 'form-check-input mt-1';
      checkbox.title = 'Marcar como realizada';

      checkbox.addEventListener('change', async () => {
        try {
          const current = await db.get(doc._id);
          current.estatus = checkbox.checked ? 'realizada' : 'pendiente';
          await db.put(current);
          if (viewMode === 'pendientes' && checkbox.checked) {
            card.remove();
            showToast('Tarea marcada como realizada', 'success');
            if (!listContainer.querySelector('.task-card')) {
              listContainer.innerHTML = `<div class="alert alert-secondary">No hay tareas pendientes.</div>`;
            }
          } else {
            renderList();
          }
        } catch (err) {
          console.error(err);
          showToast('Error actualizando estatus', 'danger');
        }
      });

      const details = document.createElement('div');
      const title = document.createElement('div');
      title.textContent = doc.nombre;
      title.className = (doc.estatus === 'realizada') ? 'fw-semibold done' : 'fw-semibold';
      const meta = document.createElement('div');
      meta.className = 'small-muted';
      meta.textContent = `Fecha: ${doc.fecha}`;
      details.appendChild(title);
      details.appendChild(meta);
      left.appendChild(checkbox);
      left.appendChild(details);

      const actions = document.createElement('div');
      actions.className = 'd-flex gap-2';
      const btnToggle = document.createElement('button');
      btnToggle.className = 'btn btn-sm btn-outline-success btn-compact';
      btnToggle.textContent = (doc.estatus === 'realizada') ? 'Marcar pendiente' : 'Marcar realizada';
      btnToggle.addEventListener('click', async () => {
        try {
          const current = await db.get(doc._id);
          current.estatus = (current.estatus === 'realizada') ? 'pendiente' : 'realizada';
          await db.put(current);
          showToast('Estatus actualizado', 'success');
          renderList();
        } catch (err) {
          console.error(err);
          showToast('Error actualizando', 'danger');
        }
      });

      actions.appendChild(btnToggle);
      row.appendChild(left);
      row.appendChild(actions);
      card.appendChild(row);
      listContainer.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    listContainer.innerHTML = '<div class="alert alert-danger">Error cargando tareas. Revisa la consola.</div>';
    showToast('Error cargando tareas', 'danger');
  }
}

db.changes({ live: true, since: 'now', include_docs: true })
  .on('change', () => renderList())
  .on('error', err => console.error('Changes feed error:', err));

document.addEventListener('DOMContentLoaded', () => {
  if (navigator.onLine) handleOnline(); else handleOffline();
  toggleViewButtons();
  renderList();
});
