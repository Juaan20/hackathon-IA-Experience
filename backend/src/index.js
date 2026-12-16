import { crearApp } from './app.js';
import { sembrarSiVacio } from './seed.js';

sembrarSiVacio();

const puerto = process.env.PORT || 3001;
crearApp().listen(puerto, (error) => {
  if (error) throw error;
  console.log(`Backend en http://localhost:${puerto}`);
});
