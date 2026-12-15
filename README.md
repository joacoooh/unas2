# STUDIO UÑAS — Catálogo, Cuentas (Cliente y Admin), Turnos con Abono y Mensajería

Proyecto web completo y visual listo para subir a **GitHub** y desplegar en **Vercel**.

## Características principales
1. **Cuentas e inicio de sesión (Cliente y Administrador)**:
   * **Clientas**: Se registran e inician sesión con **usuario y contraseña** para ver el catálogo, reservar turnos, pagar el abono, consultar sus turnos y escribir mensajes directos al estudio.
   * **Administradora / Admin**: Se crea su propia cuenta aparte usando el **Código de Registro Admin** (`ADMIN_SETUP_CODE`, por defecto `UNAS-ADMIN-2026`, o entra con `admin` / `admin1234`).
   * **Permisos estrictos**: El panel Admin **solo** permite ver/gestionar turnos, subir y quitar imágenes del catálogo, modificar precios/servicios/abono/ubicación y responder mensajes; las clientas **solo** ven el catálogo, reservan, abonan, ven ubicación y chatean.
2. **Catálogo visual + Selección de servicio y diseño**:
   * Galería de trabajos con fotos reales (el admin puede subir imágenes desde su celular/PC o por URL, y eliminarlas).
   * Servicios con duración en minutos, precio y cálculo automático de seña/abono (% o monto fijo).
3. **Abono con Mercado Pago + Alias copiable**:
   * Al reservar y tocar **Abonar**, puede abrir directamente el **link de Mercado Pago** configurado o copiar el **Alias** en un toque, y además enviar aviso por **WhatsApp**.
4. **Ubicación ("Cómo llegar")**:
   * Apartado dedicado con dirección, referencias, mapa interactivo embebido y botón directo a **Google Maps**.
5. **Mensajería directa integrada + WhatsApp**:
   * Chat interno dentro de la web entre cada clienta logueada y el estudio, más botón de **WhatsApp directo** como respaldo inmediato.

## Subir a GitHub y desplegar en Vercel
1. Descomprimí `studio-unas-github-vercel.zip`.
2. Subí los archivos a un repositorio nuevo en **GitHub**.
3. Importá ese repositorio en **Vercel** y hacé clic en **Deploy**.
4. En **Settings -> Environment Variables** de Vercel, cargá las variables del archivo `.env.example` (`ADMIN_SETUP_CODE`, `ALIAS_SENA`, `MERCADOPAGO_LINK`, `WHATSAPP_STUDIO`, `MAPS_URL`, `DIRECCION_TEXTO`).

> **Nota sobre base de datos en Vercel:** Para que los usuarios, turnos, fotos y mensajes persistan de forma permanente entre reinicios de instancias serverless en Vercel, conectá `api/app.js` a **Supabase**, **Neon** o **Upstash Redis**.
