const db = new PouchDB('tareas');

const inputName = document.getElementById('nombre');
const inputFecha = document.getElementById('fecha');
const btnAdd = document.getElementById('btnAdd')

const btnList = document.getElementById('btnList');

btnAdd.addEventListener('click', (event) => {

    const tarea={
        _id:new Date().toISOString(),
        nombre: inputName.value,
        fecha:inputFecha.value 
    }

    db.put(tarea)
    .then((res)=>{
        console.log('Éxito', res);
        inputName.value='';
        inputFecha.value='';
        
    })
    .catch(console.log())

});

btnList.addEventListener('click', () =>{
    db.allDocs({
        include_docs: true
    })
    .then((result) =>{
        console.log('Resultado', result);
        
    })
})