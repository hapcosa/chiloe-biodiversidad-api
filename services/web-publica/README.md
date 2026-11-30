# web-publica — portal público de biodiversidad

SPA de divulgación para el archipiélago de Chiloé. Consume las lecturas
públicas de `especies-api`, que no piden sesión (ADR #29), con la app móvil como
referencia de contenido. Se sirve desde la raíz del gateway (ADR #32); el panel
de curaduría sigue bajo `/curaduria/`.

## Alcance v1

- Inicio con reinos, especies destacadas, territorio y encuentros.
- Catálogo con búsqueda y filtros por reino, conservación y endemismo.
- Ficha de especie con galería, atributos del reino y fuentes.
- Encuentros de la comunidad (solo aprobados y públicos, con la ubicación de
  especies amenazadas difuminada por el servidor) y su ficha.
- Guardados en `localStorage`: no hay cuentas ni sesión en el portal.
- Sin formularios de escritura: publicar sigue siendo tarea del panel y la app.
- `/privacidad` y `/eliminar-cuenta`: política de privacidad y cómo pedir el
  borrado de la cuenta, ambas exigidas por Play Store. El responsable y el correo
  de contacto viven en `src/datos/responsable.ts`.

## Fotos y créditos

Solo se muestran fotos del catálogo (`imagenes_urls`). Cada una lleva el autor,
la licencia y el enlace de origen de `fotos_creditos`, como exigen CC BY y
CC BY-SA (ADR #28). Una ficha sin fotos muestra el degradado de su reino: no
hay imágenes de relleno sin atribución. La lógica de créditos es la misma que
la de la app (`mobile/src/utils/creditos.ts`).

## Desarrollo

```bash
cd services/web-publica
npm install
npm run dev
```

Queda en <http://localhost:5174>. El proxy de Vite envía `/api` al gateway de
desarrollo (`http://localhost:8080`); se puede cambiar con `WEB_API_TARGET`.

## Verificación

```bash
npm run lint
npm test
npm run build
```
