# Panadería: web, pedidos por encargo y panel

Sistema de DaleTec para panaderías y pastelerías pequeñas. Primer caso: Adrianito, Huancayo. Next.js, TypeScript, Supabase y Vercel (el mismo stack de canchas y hotel).

| Dirección | Qué es |
|---|---|
| `/` | Inicio: portada con una torta que flota al centro y gira en 3D con el mouse, el dedo o al bajar; luego el catálogo de tortas, bocaditos y panes del día |
| `/productos` | Carta completa en dos columnas, con precios |
| `/historia` | Historia de la panadería, galería y mosaico de fotos |
| `/contacto` | Datos de contacto y formulario que abre WhatsApp |
| `/pedido` | El cliente elige día, hora y envía su pedido |
| `/mi-pedido` | Consulta con código y los últimos 4 dígitos del celular |
| `/panel` | Panel de la panadería. Pide correo y contraseña |
| `/demo` | El mismo panel con pedidos inventados y sin cuenta, para mostrarlo |

## Qué hace el panel
- **Pedidos**: por atender, pendientes, en preparación, listos y entregados. Precio de tortas personalizadas, adelantos, saldos y mensajes de WhatsApp ya escritos.
- **Producción**: "Para mañana: 3 tortas y 200 bocaditos", con dedicatorias. Se puede imprimir.
- **Catálogo**: cambiar precios y ocultar productos (solo el dueño).
- **Ajustes**: WhatsApp, Yape, dirección, horario, reglas y feriados (solo el dueño).

## Fotos
- **Productos:** van en `public/fotos` con el nombre del producto. La lista está en `public/fotos/LEEME.md`.
- **Páginas:** las de Productos, Historia y Contacto están en `public/fotos/paginas` (`mesa-bocaditos.jpg`, `brownie-dedicatoria.jpg`, `brownie-cerca.jpg`, `galletas.jpg`). Para cambiar una, reemplaza el archivo con el mismo nombre.
- **Bocaditos (solo en Productos):** `public/fotos/bocaditos`, 12 fotos que pasó Gabriel. Salen en la galería "Así salen nuestras bandejas" y en los productos de la carta que coinciden (lista `FOTOS_CARTA` en `app/componentes/Bandejas.tsx`). Inicio no las usa todavía.
- **Portada de Inicio:** `public/fotos/paginas/portada.webp`, un recorte con fondo transparente (hoy, el brownie decorado de Adrianito). Para poner otra torta, reemplaza ese archivo por un PNG o WEBP sin fondo y actualiza su ancho, alto y descripción en `PORTADA`, al inicio de `app/componentes/PortadaTorta.tsx`. Usa solo fotos propias o con licencia: no fotos con marca de agua de bancos de imágenes.
- En Historia hay dos espacios rayados para fotos del local y del equipo: cambia `FotoPendiente` por una `<img>` en `app/historia/page.tsx`.

## Correrlo en tu PC
1. Instala Node.js 20 o superior.
2. En esta carpeta: `npm install` y luego `npm run dev`.
3. Abre http://localhost:3000. Sin llaves arranca como demostración.
4. Para usar Supabase, copia `.env.example` como `.env.local` y complétalo.

`npm run probar` revisa las reglas del negocio en una base temporal.

## Base de datos
Todo vive en el esquema `panaderia`, sin relación con canchas, Fresset ni hotel. Lo único compartido es `auth.users` (cuentas del personal).
Las tablas no se leen directamente: la web y el panel usan funciones `public.panaderia_*`, y ahí están las reglas.

Para instalarlo en otro proyecto de Supabase, ejecuta en orden `01_esquema.sql`, `02_funciones.sql`, `03_permisos.sql` y `04_catalogo.sql`. `demo.sql` es solo para la demostración del navegador: **no lo ejecutes en Supabase**, porque abre el panel sin cuenta.
Si cambias el SQL, sube `VERSION` en `public/demo-worker.js`.

## Reglas importantes
- Los precios los pone la base de datos, no el navegador.
- Avisar "Ya yapeé" **no confirma** el pedido: una persona revisa su Yape y registra el pago.
- Sin adelanto, el pedido se cancela solo al vencer el plazo. Las tortas por cotizar no tienen plazo ni ocupan cupo.
- No se entrega un pedido con saldo pendiente.

## Agregar personal
La persona necesita una cuenta en Supabase (Authentication > Add user). Luego, en SQL Editor:

```sql
insert into panaderia.personal (negocio_id, usuario_id, nombre, rol)
select n.id, u.id, 'Caja', 'personal' from panaderia.negocios n, auth.users u
where n.slug = 'adrianito' and u.email = 'persona@correo.com';
```
Roles: `dueno` y `personal` (no cambia precios ni ajustes).

## Antes de abrirla al público
1. Autorización del dueño para usar su nombre y logo.
2. Precios, productos y horario reales en el panel. **El texto de Historia es de muestra:** reemplazarlo por la historia real que cuente el dueño. WhatsApp, Yape y dirección en Ajustes.
3. `update panaderia.negocios set muestra = false where slug = 'adrianito';` quita el aviso de muestra.
4. Quitar `robots: { index: false }` de `app/layout.tsx` para que aparezca en Google.
5. Respaldo diario de la base: el plan gratis de Supabase no incluye copias.

## No incluye
Boletas SUNAT, delivery, inventario de insumos, app propia ni chatbot. La caja diaria queda para la fase 2.
