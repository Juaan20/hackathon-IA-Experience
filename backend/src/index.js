import { crearApp } from './app.js';
import { cargarDemoSiVacia } from './demo.js';
import { sembrarSiVacio } from './seed.js';

// Base nueva o vacía: se carga la demo (El Somarda, ~7 meses). Los tests usan sembrar() y no pasan por aquí.
if (cargarDemoSiVacia()) console.log('Base vacía: datos de la demo cargados.');
sembrarSiVacio();

const puerto = process.env.PORT || 3001;
crearApp().listen(puerto, (error) => {
  if (error) throw error;
  console.log(`Backend en http://localhost:${puerto}`);
});
