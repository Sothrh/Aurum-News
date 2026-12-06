# AURUM NEWS — The Gold Standard in Global Journalism

**Proyecto final 1 · Inteligencia Artificial · Sección 0710**

Portal editorial académico responsive con NewsData.io, Node.js, Express y funciones serverless de Vercel. Elaborado por Ángel Gabriel Pérez Brea a partir de la guía docente del Ing. Juancito Peña Vizcaíno.

## Características

- Diseño editorial dorado, tema oscuro y claro con persistencia, navegación adaptable y tarjetas uniformes con borde animado.
- 8 categorías: principales, negocios, tecnología, ciencia, salud, deportes, entretenimiento y mundo.
- Búsqueda con debounce de 400 ms, país, idioma y filtro de imagen.
- 16 artículos por página cuando hay suficientes resultados; acumulación de hasta 5 peticiones de 10 artículos, deduplicación y cursores.
- Caché de consultas en memoria y sessionStorage durante 15 minutos; caché del servidor y de Vercel.
- Interfaz en español, inglés y francés; fecha relativa, titulares y resúmenes de hasta 20 palabras.
- Modal accesible de lectura editorial y vista web, con imagen, metadatos, puntos clave y enlaces a las fuentes.
- Narración Web Speech API con selección de voz e idioma, pausa, reanudación, detención, volumen y lectura por fragmentos.
- Modo demostración con contenido ficticio explícitamente identificado; también se activa si se agota la cuota.
- Protección de credenciales, validación de entradas y manejo de errores.
- Traducción opcional con la API Translator del navegador o Gemini configurado de forma privada.

## Tecnologías

| Tecnología | Función |
| --- | --- |
| Node.js 22+ | Entorno JavaScript |
| Express 5 | Servidor local |
| dotenv | Variables de entorno locales |
| NewsData.io | Obtención de noticias y metadatos |
| Cheerio | Extracción de texto de fuentes autorizadas |
| ipaddr.js | Validación de direcciones IP públicas |
| HTML5 / CSS3 / JavaScript | Frontend modular |
| Web Speech API | Narración |
| Vercel | Despliegue serverless |
| Node test runner | Pruebas automatizadas |

## Instalación local

1. Descarga el repositorio como ZIP o clónalo con Git:

   ```bash
   git clone https://github.com/Sothrh/Aurum-News.git
   cd Aurum-News
   ```
2. Instala Node.js 22 o superior desde [nodejs.org](https://nodejs.org/).
3. Abre una terminal en la carpeta del proyecto:

```bash
npm ci
```

4. Obtén una clave en [NewsData.io](https://newsdata.io/dashboard). Crea un archivo .env a partir de la plantilla:

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS o Linux:

```bash
cp .env.example .env
```

5. Configura el archivo .env privado:

```dotenv
NEWSDATA_API_KEY=TU_CLAVE_PRIVADA
PORT=3000
NEWS_DEMO_MODE=false
ARTICLE_ALLOWED_HOSTS=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```

No incluyas claves reales en README.md, commits, capturas ni archivos públicos. Si deseas usar el catálogo ficticio, deja la clave vacía o activa NEWS_DEMO_MODE=true.

6. Ejecuta:

```bash
npm start
```

7. Abre http://localhost:3000. En Windows también puedes usar INICIAR_PORTAL_NOTICIAS.bat para instalar dependencias y arrancar.

## API y arquitectura

```mermaid
flowchart TD
 A[Navegador] --> C[CacheManager]
 C --> B["/api/news"]
 B --> D[NewsData.io]
 A --> E["/api/article-full"]
 E --> F[Fuentes autorizadas]
 A --> G["/api/translate"]
 G --> H[Gemini opcional]
```

| Ruta | Función |
| --- | --- |
| GET /api/health | Estado del servidor y disponibilidad de servicios, sin revelar claves |
| GET /api/news?category=top | Proxy seguro al endpoint /api/1/latest (v1, requerido en la guía) |
| GET /api/article-full?url=... | Extracción de párrafos únicamente de fuentes expresamente autorizadas |
| POST /api/translate | Traducción opcional de textos al idioma activo |

La API v1 de NewsData.io admite 10 artículos por respuesta en el plan gratuito y devuelve nextPage para continuar. El gestor acumula resultados con ese cursor y nunca inventa artículos para completar páginas reales. Una página final puede contener menos de 16 noticias. El modo demostración no usa la API ni afirma presentar noticias reales. La documentación oficial indica que v1 se retirará el 25 de noviembre de 2027; antes de esa fecha debe migrarse a v2.

## Lectura, traducción y seguridad

NewsData.io puede facilitar solo el resumen según el plan y la licencia. Cuando dispone de contenido autorizado, el portal lo muestra y narra. Para configurar extracción de un medio que permita expresamente la reutilización, agrega su hostname exacto a ARTICLE_ALLOWED_HOSTS (separado por comas). Por defecto está vacío. El extractor bloquea IPs locales/privadas, protocolos distintos de HTTPS, redirecciones y destinos no autorizados; respeta restricciones expresas de robots.txt y limita el tiempo y tamaño de respuesta. No evita paywalls, autenticación ni restricciones de los medios. Devuelve párrafos limpios, no scripts ni HTML activo. En caso de no obtener texto completo, se muestra el resumen y un enlace a la fuente original.

La selección de la interfaz cambia al idioma correspondiente. La edición de noticias permite filtrar el idioma del contenido original. Para traducir un artículo en otro idioma, el portal utiliza Translator API si está disponible o una API de Gemini opcional del servidor, con entradas acotadas y límite de peticiones por instancia. Si no existe una vía de traducción funcional, informa que se muestra y lee el original; no presenta traducciones simuladas.

El iframe tiene sandbox restrictivo y ofrece siempre el enlace a la fuente porque algunos medios impiden integrarlo. Web Speech API depende de voces instaladas y del navegador; la reproducción, los cambios de idioma y el volumen se gestionan localmente. No se afirma certificación WCAG AAA; se implementan navegación por teclado, diálogo nativo, contraste, etiquetas y reducción de movimiento.

## Despliegue en Vercel

1. Publica el código en un repositorio público de GitHub. Nunca subas .env ni node_modules.
2. Inicia sesión en [Vercel](https://vercel.com/) y selecciona **Add New → Project**.
3. Importa el repositorio del portal. Preset Other, directorio de salida public (configurado por vercel.json).
4. En Environment Variables, define NEWSDATA_API_KEY con tu clave privada, y NEWS_DEMO_MODE=false. Las variables de traducción/extracción son opcionales.
5. Selecciona Deploy. Al cambiar las variables, vuelve a desplegar.
6. Verifica /api/health y /api/news?category=top, y prueba la aplicación en el navegador.
7. Copia la URL del repositorio y la URL de producción de Vercel al archivo de entrega.

## Estructura

```text
portal-noticias-gold/
├── .env.example
├── .gitignore
├── INICIAR_PORTAL_NOTICIAS.bat
├── package.json
├── package-lock.json
├── README.md
├── server.js
├── vercel.json
├── api/
│   ├── health.js
│   ├── news.js
│   ├── article-full.js
│   └── translate.js
├── lib/
│   ├── news.js
│   └── article.js
├── public/
│   ├── index.html
│   ├── assets/ (logo, favicon y fallback SVG)
│   ├── css/styles.css
│   └── js/ (app, cacheManager, i18n y mockData)
└── tests/news.test.js
```

## Pruebas

```bash
npm test
```

Las 11 pruebas automatizadas verifican parámetros, caché, cursores, deduplicación, errores de cuota, privacidad, extracción segura, ejemplos y traducciones de interfaz. No consumen créditos ni requieren una clave. Se verificó además la navegación en Chromium con el servidor local: 16 tarjetas, paginación, modal, Escape, francés, tema claro, buscador y ancho móvil de 320 px. Las pruebas con noticias reales y audio audible requieren la clave y un navegador con voces disponibles.

Prueba manual: inicia el servidor, revisa /api/health, abre la portada, verifica 16 tarjetas en modo demo, cambia categoría/idioma/tema, navega entre páginas y abre el modal para comprobar controles de lectura. Luego usa tu clave de NewsData.io para verificar contenido real. La vista de medios y el audio dependen de permisos y compatibilidad.

## Referencias

- [NewsData.io API v1](https://newsdata.io/documentation/v1/latest-news-api)
- [Paginación v1](https://newsdata.io/documentation/v1/api-pagination)
- [Planes NewsData.io](https://newsdata.io/pricing)
- [Vercel Functions](https://vercel.com/docs/functions)
- [Express](https://expressjs.com/)
- [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)

**Autor del desarrollo:** Ángel Gabriel Pérez Brea  
**Guía docente:** Ing. Juancito Peña Vizcaíno
