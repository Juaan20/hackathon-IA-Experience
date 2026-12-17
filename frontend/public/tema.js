// Va aparte y sin «module» para aplicarse antes de pintar (la CSP no deja scripts dentro del HTML).
try { document.documentElement.dataset.tema = localStorage.getItem('comanda:tema') ?? 'claro' } catch { /* sin almacenamiento: claro */ }
