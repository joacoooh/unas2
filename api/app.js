// Serverless Function para Vercel: /api/app
// Maneja autenticacion (cliente y admin separados), catalogo con imagenes, precios,
// turnos con abono (Mercado Pago + Alias), ubicacion y mensajeria directa + WhatsApp.

import crypto from "crypto";

const ADMIN_SETUP_CODE = String(process.env.ADMIN_SETUP_CODE || "UNAS-ADMIN-2026").trim();

function hashPass(pass) {
  return crypto.createHash("sha256").update(String(pass || "")).digest("hex");
}

function makeToken() {
  return crypto.randomBytes(24).toString("hex");
}

const state = {
  config: {
    nombreEstudio: "VELVET NAILS STUDIO",
    subtitulo: "Diseño, cuidado y turnos online con abono",
    estadoLocal: "Abierto • Turnos disponibles",
    abonoTipo: "porcentaje", // "porcentaje" | "fijo"
    abonoValor: 50,
    aliasSena: process.env.ALIAS_SENA || "velvet.nails.mp",
    mercadoPagoUrl: process.env.MERCADOPAGO_LINK || "https://link.mercadopago.com.ar/",
    whatsappStudio: process.env.WHATSAPP_STUDIO || "3855000000",
    direccionTexto: process.env.DIRECCION_TEXTO || "Av. Belgrano 450, Local 2 • Santiago del Estero",
    referenciaLugar: "A media cuadra de la plaza principal, timbre B.",
    mapsUrl: process.env.MAPS_URL || "https://www.google.com/maps/search/?api=1&query=Santiago+del+Estero",
    mapsEmbedUrl: "https://maps.google.com/maps?q=Santiago%20del%20Estero&t=&z=14&ie=UTF8&iwloc=&output=embed",
    horariosDisponibles: ["09:00", "10:30", "12:00", "15:00", "16:30", "18:00", "19:30"]
  },
  users: [
    {
      id: "USR-ADMIN-1",
      username: String(process.env.DEFAULT_ADMIN_USER || "admin").toLowerCase(),
      displayName: "Administradora Principal",
      telefono: process.env.WHATSAPP_STUDIO || "3855000000",
      role: "admin",
      passwordHash: hashPass(process.env.DEFAULT_ADMIN_PASS || "admin1234")
    }
  ],
  sessions: {}, // token -> userId
  servicios: [
    {
      id: "SRV-1",
      nombre: "Esmaltado Semipermanente",
      descripcion: "Limado, preparación de cutícula, color pleno o francesa clásica con brillo espejo hasta 21 días.",
      duracion: 60,
      precio: 9500,
      categoria: "Clásicos"
    },
    {
      id: "SRV-2",
      nombre: "Kapping Gel / Baño Protector",
      descripcion: "Capa niveladora de refuerzo sobre uña natural para evitar quiebres y escamación + esmaltado semi.",
      duracion: 75,
      precio: 12000,
      categoria: "Refuerzo"
    },
    {
      id: "SRV-3",
      nombre: "Soft Gel / Esculpidas",
      descripcion: "Extensión liviana con estructura natural, largo a elección y esmaltado semipermanente incluido.",
      duracion: 90,
      precio: 15500,
      categoria: "Extensión"
    },
    {
      id: "SRV-4",
      nombre: "Service / Mantenimiento",
      descripcion: "Relleno de crecimiento, nivelación de estructura y cambio de color completo.",
      duracion: 75,
      precio: 11500,
      categoria: "Mantenimiento"
    },
    {
      id: "SRV-5",
      nombre: "Retiro Seguro + Hidratación",
      descripcion: "Remoción suave sin dañar la lámina ungueal + tratamiento nutritivo de keratina.",
      duracion: 40,
      precio: 5500,
      categoria: "Cuidado"
    }
  ],
  galeria: [
    {
      id: "IMG-1",
      titulo: "Francesa Milky & Glazed",
      categoria: "Semipermanente",
      precioRef: 9500,
      imageUrl: "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "IMG-2",
      titulo: "Kapping Nude Rosado",
      categoria: "Kapping Gel",
      precioRef: 12000,
      imageUrl: "https://images.unsplash.com/photo-1632345031435-8727f6897d53?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "IMG-3",
      titulo: "Soft Gel Almendra Lilac",
      categoria: "Soft Gel",
      precioRef: 15500,
      imageUrl: "https://images.unsplash.com/photo-1519014816548-bf5fe059798b?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "IMG-4",
      titulo: "Nail Art Minimal Dorado",
      categoria: "Diseño",
      precioRef: 13000,
      imageUrl: "https://images.unsplash.com/photo-1610992015732-2449b76344bc?auto=format&fit=crop&w=800&q=80"
    }
  ],
  turnos: [],
  mensajes: [
    {
      id: "MSG-1",
      clienteUsername: "demo",
      clienteNombre: "Bienvenida",
      senderRole: "admin",
      senderName: "Velvet Nails Studio",
      texto: "¡Hola! Desde acá podés consultarnos por diseños, disponibilidad o enviar comprobante de tu abono.",
      fechaHora: "Hoy"
    }
  ]
};

function normalizarTelAR(tel) {
  let d = String(tel || "").replace(/[^0-9]/g, "");
  if (!d) return "";
  if (d.startsWith("0")) d = d.slice(1);
  if (!d.startsWith("54")) d = "549" + d;
  return d;
}

function armarLinkWa(tel, texto) {
  const num = normalizarTelAR(tel);
  if (!num) return "";
  return "https://wa.me/" + num + "?text=" + encodeURIComponent(texto);
}

function getUserFromRequest(req) {
  const auth = String(req.headers.authorization || "");
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : String(req.query.token || "").trim();
  if (!token || !state.sessions[token]) return null;
  const userId = state.sessions[token];
  return state.users.find(u => u.id === userId) || null;
}

function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    telefono: u.telefono || "",
    role: u.role
  };
}

function calcularAbono(precioServicio) {
  const total = Number(precioServicio) || 0;
  const val = Number(state.config.abonoValor) || 0;
  if (state.config.abonoTipo === "fijo") {
    return Math.max(0, Math.min(total, Math.round(val)));
  }
  return Math.max(0, Math.round((total * val) / 100));
}

function obtenerMapaHorarios(fecha) {
  const mapa = {};
  if (!fecha) return mapa;
  for (const t of state.turnos) {
    if (t.fecha !== fecha) continue;
    const est = String(t.estado || "").toLowerCase();
    if (est.includes("cancelado")) continue;
    if (est.includes("confirmado") || est.includes("abonado")) {
      mapa[t.hora] = "Confirmado";
    } else if (!mapa[t.hora]) {
      mapa[t.hora] = "Pendiente de abono";
    }
  }
  return mapa;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    const user = getUserFromRequest(req);

    if (req.method === "GET") {
      const action = String(req.query.action || "bootstrap");
      const fecha = String(req.query.fecha || "").trim();

      if (action === "horarios") {
        return res.status(200).json({
          ok: true,
          horariosDisponibles: state.config.horariosDisponibles,
          estadosHorarios: obtenerMapaHorarios(fecha)
        });
      }

      if (action === "adminData") {
        if (!user || user.role !== "admin") {
          return res.status(403).json({ ok: false, mensaje: "Acceso exclusivo para administradores." });
        }
        return res.status(200).json({
          ok: true,
          turnos: [...state.turnos].reverse(),
          mensajes: state.mensajes
        });
      }

      if (action === "misMensajes") {
        if (!user) {
          return res.status(401).json({ ok: false, mensaje: "Iniciá sesión para ver tus mensajes." });
        }
        if (user.role === "admin") {
          return res.status(200).json({ ok: true, mensajes: state.mensajes });
        }
        const propios = state.mensajes.filter(
          m => m.clienteUsername === user.username || m.clienteUsername === "demo"
        );
        return res.status(200).json({ ok: true, mensajes: propios });
      }

      // bootstrap general
      let misTurnos = [];
      let misMensajes = [];
      if (user && user.role === "client") {
        misTurnos = state.turnos.filter(t => t.clienteUsername === user.username).reverse();
        misMensajes = state.mensajes.filter(
          m => m.clienteUsername === user.username || m.clienteUsername === "demo"
        );
      } else if (user && user.role === "admin") {
        misTurnos = [...state.turnos].reverse();
        misMensajes = state.mensajes;
      }

      return res.status(200).json({
        ok: true,
        user: sanitizeUser(user),
        config: state.config,
        servicios: state.servicios,
        galeria: state.galeria,
        estadosHorarios: obtenerMapaHorarios(fecha),
        misTurnos,
        misMensajes
      });
    }

    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const action = String(body.action || "");

      // 1. REGISTRO DE CLIENTA
      if (action === "registerClient") {
        const username = String(body.username || "").trim().toLowerCase();
        const password = String(body.password || "").trim();
        const displayName = String(body.displayName || "").trim();
        const telefono = String(body.telefono || "").trim();

        if (!username || username.length < 3 || !password || password.length < 4 || !displayName) {
          return res.status(400).json({
            ok: false,
            mensaje: "Completá nombre, usuario (mín. 3 letras) y contraseña (mín. 4 caracteres)."
          });
        }
        if (state.users.some(u => u.username === username)) {
          return res.status(409).json({ ok: false, mensaje: "Ese nombre de usuario ya está en uso." });
        }

        const nuevo = {
          id: "USR-" + (100 + state.users.length),
          username,
          displayName,
          telefono,
          role: "client",
          passwordHash: hashPass(password)
        };
        state.users.push(nuevo);
        const token = makeToken();
        state.sessions[token] = nuevo.id;

        return res.status(200).json({
          ok: true,
          token,
          user: sanitizeUser(nuevo)
        });
      }

      // 2. CREAR CUENTA DE ADMINISTRADOR APARTE
      if (action === "registerAdmin") {
        const username = String(body.username || "").trim().toLowerCase();
        const password = String(body.password || "").trim();
        const displayName = String(body.displayName || "").trim();
        const adminCode = String(body.adminCode || "").trim();

        if (adminCode !== ADMIN_SETUP_CODE) {
          return res.status(403).json({
            ok: false,
            mensaje: "Código de autorización Admin incorrecto."
          });
        }
        if (!username || username.length < 3 || !password || password.length < 4 || !displayName) {
          return res.status(400).json({
            ok: false,
            mensaje: "Completá nombre, usuario admin y contraseña (mín. 4 caracteres)."
          });
        }
        if (state.users.some(u => u.username === username)) {
          return res.status(409).json({ ok: false, mensaje: "Ese usuario ya existe." });
        }

        const nuevoAdmin = {
          id: "ADM-" + (100 + state.users.length),
          username,
          displayName,
          telefono: state.config.whatsappStudio,
          role: "admin",
          passwordHash: hashPass(password)
        };
        state.users.push(nuevoAdmin);
        const token = makeToken();
        state.sessions[token] = nuevoAdmin.id;

        return res.status(200).json({
          ok: true,
          token,
          user: sanitizeUser(nuevoAdmin)
        });
      }

      // 3. LOGIN GENERAL (DETECTA SI ES CLIENTA O ADMIN)
      if (action === "login") {
        const username = String(body.username || "").trim().toLowerCase();
        const password = String(body.password || "").trim();
        const found = state.users.find(
          u => u.username === username && u.passwordHash === hashPass(password)
        );
        if (!found) {
          return res.status(401).json({ ok: false, mensaje: "Usuario o contraseña incorrectos." });
        }
        const token = makeToken();
        state.sessions[token] = found.id;
        return res.status(200).json({
          ok: true,
          token,
          user: sanitizeUser(found)
        });
      }

      if (action === "logout") {
        const auth = String(req.headers.authorization || "");
        const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
        if (token) delete state.sessions[token];
        return res.status(200).json({ ok: true });
      }

      // 4. RESERVAR TURNO (SOLO CLIENTAS LOGUEADAS)
      if (action === "reservarTurno") {
        if (!user || user.role !== "client") {
          return res.status(403).json({
            ok: false,
            mensaje: "Iniciá sesión con una cuenta de clienta para reservar tu turno."
          });
        }
        const fecha = String(body.fecha || "").trim();
        const hora = String(body.hora || "").trim();
        const servicioId = String(body.servicioId || "").trim();
        const disenoRef = String(body.disenoRef || "").trim();
        const telefono = String(body.telefono || user.telefono || "").trim();

        const srv = state.servicios.find(s => s.id === servicioId);
        if (!srv || !fecha || !hora) {
          return res.status(400).json({ ok: false, mensaje: "Seleccioná servicio, día y horario." });
        }

        const mapa = obtenerMapaHorarios(fecha);
        if (mapa[hora]) {
          return res.status(409).json({
            ok: false,
            mensaje: `Ese horario figura como "${mapa[hora]}". Elegí otro horario libre.`
          });
        }

        const abono = calcularAbono(srv.precio);
        const turnoId = "UNAS-" + (101 + state.turnos.length);
        const nuevoTurno = {
          id: turnoId,
          clienteUsername: user.username,
          clienteNombre: user.displayName,
          telefono: telefono || "Sin teléfono",
          servicioId: srv.id,
          servicioNombre: srv.nombre,
          disenoRef: disenoRef || "A definir en estudio",
          fecha,
          hora,
          precioTotal: srv.precio,
          abonoMonto: abono,
          estado: "Pendiente de abono",
          creadoEn: new Date().toISOString()
        };
        state.turnos.push(nuevoTurno);

        const textoWaStudio =
          `Hola ${state.config.nombreEstudio}! Reservé el turno ${turnoId}
` +
          `Clienta: ${user.displayName} (@${user.username})
` +
          `Servicio: ${srv.nombre}
` +
          `Fecha: ${fecha} a las ${hora} hs
` +
          `Abono: $${abono} (Alias: ${state.config.aliasSena})`;

        return res.status(200).json({
          ok: true,
          turno: nuevoTurno,
          pago: {
            aliasSena: state.config.aliasSena,
            mercadoPagoUrl: state.config.mercadoPagoUrl,
            waStudioUrl: armarLinkWa(state.config.whatsappStudio, textoWaStudio)
          }
        });
      }

      if (action === "cancelarMiTurno") {
        if (!user || user.role !== "client") {
          return res.status(403).json({ ok: false, mensaje: "No autorizado." });
        }
        const turno = state.turnos.find(
          t => t.id === String(body.turnoId || "") && t.clienteUsername === user.username
        );
        if (!turno) {
          return res.status(404).json({ ok: false, mensaje: "Turno no encontrado." });
        }
        turno.estado = "Cancelado por clienta";
        return res.status(200).json({ ok: true });
      }

      // 5. MENSAJERÍA DIRECTA (CLIENTA <-> ADMIN)
      if (action === "enviarMensaje") {
        if (!user) {
          return res.status(401).json({ ok: false, mensaje: "Iniciá sesión para enviar mensajes." });
        }
        const texto = String(body.texto || "").trim();
        if (!texto) {
          return res.status(400).json({ ok: false, mensaje: "Escribí un mensaje." });
        }

        const targetClient = user.role === "admin"
          ? String(body.clienteUsername || "").trim().toLowerCase()
          : user.username;

        if (!targetClient) {
          return res.status(400).json({ ok: false, mensaje: "Seleccioná a qué clienta responder." });
        }

        const ahora = new Date();
        const hh = String(ahora.getHours()).padStart(2, "0");
        const mm = String(ahora.getMinutes()).padStart(2, "0");

        const msg = {
          id: "MSG-" + (100 + state.mensajes.length),
          clienteUsername: targetClient,
          clienteNombre: user.role === "admin" ? targetClient : user.displayName,
          senderRole: user.role,
          senderName: user.role === "admin" ? state.config.nombreEstudio : user.displayName,
          texto,
          fechaHora: `${hh}:${mm} hs`
        };
        state.mensajes.push(msg);

        return res.status(200).json({ ok: true, mensajeObj: msg });
      }

      // =========================================================================
      // ACCIONES EXCLUSIVAS DEL ADMINISTRADOR (VER TURNOS, SUBIR/QUITAR IMÁGENES,
      // MODIFICAR PRECIOS Y CONFIGURACIÓN)
      // =========================================================================
      if (!user || user.role !== "admin") {
        return res.status(403).json({ ok: false, mensaje: "Acción exclusiva para el Administrador." });
      }

      if (action === "adminActualizarTurno") {
        const turno = state.turnos.find(t => t.id === String(body.turnoId || ""));
        if (!turno) return res.status(404).json({ ok: false, mensaje: "Turno no encontrado." });
        turno.estado = String(body.estado || "Confirmado").trim();

        const msgClienteWa =
          `Hola ${turno.clienteNombre}! Tu turno en ${state.config.nombreEstudio} (${turno.id}) fue ${turno.estado.toUpperCase()}.
` +
          `Servicio: ${turno.servicioNombre}
` +
          `Día: ${turno.fecha} a las ${turno.hora} hs.`;

        return res.status(200).json({
          ok: true,
          turno,
          waClienteUrl: armarLinkWa(turno.telefono, msgClienteWa)
        });
      }

      if (action === "adminAgregarImagen") {
        const titulo = String(body.titulo || "").trim();
        const categoria = String(body.categoria || "Diseño").trim();
        const precioRef = Number(body.precioRef) || 0;
        const imageUrl = String(body.imageUrl || "").trim();

        if (!titulo || !imageUrl) {
          return res.status(400).json({ ok: false, mensaje: "Completá el título y la imagen." });
        }

        const nuevaImg = {
          id: "IMG-" + Date.now(),
          titulo,
          categoria,
          precioRef,
          imageUrl
        };
        state.galeria.unshift(nuevaImg);
        return res.status(200).json({ ok: true, galeria: state.galeria });
      }

      if (action === "adminEliminarImagen") {
        const imgId = String(body.id || "").trim();
        state.galeria = state.galeria.filter(g => g.id !== imgId);
        return res.status(200).json({ ok: true, galeria: state.galeria });
      }

      if (action === "adminGuardarServicio") {
        const id = String(body.id || "").trim();
        const nombre = String(body.nombre || "").trim();
        const descripcion = String(body.descripcion || "").trim();
        const duracion = Number(body.duracion) || 60;
        const precio = Number(body.precio) || 0;
        const categoria = String(body.categoria || "Servicio").trim();

        if (!nombre || precio <= 0) {
          return res.status(400).json({ ok: false, mensaje: "Ingresá nombre y precio válido." });
        }

        if (id) {
          const srv = state.servicios.find(s => s.id === id);
          if (srv) {
            srv.nombre = nombre;
            srv.descripcion = descripcion;
            srv.duracion = duracion;
            srv.precio = precio;
            srv.categoria = categoria;
          }
        } else {
          state.servicios.push({
            id: "SRV-" + Date.now(),
            nombre,
            descripcion,
            duracion,
            precio,
            categoria
          });
        }
        return res.status(200).json({ ok: true, servicios: state.servicios });
      }

      if (action === "adminEliminarServicio") {
        const id = String(body.id || "").trim();
        state.servicios = state.servicios.filter(s => s.id !== id);
        return res.status(200).json({ ok: true, servicios: state.servicios });
      }

      if (action === "adminGuardarConfig") {
        const c = body.config || {};
        if (c.nombreEstudio) state.config.nombreEstudio = String(c.nombreEstudio).trim();
        if (c.estadoLocal) state.config.estadoLocal = String(c.estadoLocal).trim();
        if (c.abonoTipo) state.config.abonoTipo = String(c.abonoTipo).trim();
        if (c.abonoValor !== undefined && c.abonoValor !== "") state.config.abonoValor = Number(c.abonoValor) || 0;
        if (c.aliasSena !== undefined) state.config.aliasSena = String(c.aliasSena).trim();
        if (c.mercadoPagoUrl !== undefined) state.config.mercadoPagoUrl = String(c.mercadoPagoUrl).trim();
        if (c.whatsappStudio !== undefined) state.config.whatsappStudio = String(c.whatsappStudio).trim();
        if (c.direccionTexto !== undefined) state.config.direccionTexto = String(c.direccionTexto).trim();
        if (c.referenciaLugar !== undefined) state.config.referenciaLugar = String(c.referenciaLugar).trim();
        if (c.mapsUrl !== undefined) state.config.mapsUrl = String(c.mapsUrl).trim();
        if (Array.isArray(c.horariosDisponibles) && c.horariosDisponibles.length > 0) {
          state.config.horariosDisponibles = c.horariosDisponibles;
        }
        return res.status(200).json({ ok: true, config: state.config });
      }

      return res.status(400).json({ ok: false, mensaje: "Acción no válida." });
    }

    return res.status(405).json({ ok: false, mensaje: "Método no permitido." });
  } catch (err) {
    return res.status(500).json({ ok: false, mensaje: "Error: " + err.message });
  }
}
