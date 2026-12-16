import { crearApp } from './app.js';
import { clavePersonal, contrasenaDemo } from './cuenta.js';
import { sembrarSiVacio } from './seed.js';

clavePersonal(); // en producción, sin una clave válida no se arranca
contrasenaDemo();
sembrarSiVacio();

const puerto = process.env.PORT || 3001;
crearApp().listen(puerto, (error) => {
  if (error) throw error;
  console.log(`Backend en http://localhost:${puerto}`);
});
