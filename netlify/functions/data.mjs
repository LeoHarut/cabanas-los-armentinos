// Soporte portada editable (hero)
import { getStore } from "@netlify/blobs";

const DEFAULT_MEDIA = {
  tacuarita: [
    { type: "image", src: "img/tacuarita.jpg", name: "Tacuarita 1 — Frente" },
    { type: "image", src: "img/tacuarita-2.jpg", name: "Tacuarita 2 — Living y comedor" },
    { type: "image", src: "img/tacuarita-3.jpg", name: "Tacuarita 3 — Cocina" },
    { type: "image", src: "img/tacuarita-4.jpg", name: "Tacuarita 4 — Habitación" },
    { type: "image", src: "img/tacuarita-5.jpg", name: "Tacuarita 5 — Patio y pileta" },
    { type: "image", src: "img/tacuarita-6.jpg", name: "Tacuarita 6 — Sillón cama" },
    { type: "image", src: "img/tacuarita-7.jpg", name: "Tacuarita 7 — Quincho y parrilla" },
    { type: "image", src: "img/tacuarita-8.jpg", name: "Tacuarita 8 — Quincho" }
  ],
  gaviota: [
    { type: "image", src: "img/gaviota.jpg", name: "Gaviota 1" }
  ],
  complejo: [
    { type: "image", src: "img/pileta.jpg", name: "Pileta y bandera de Armenia" },
    { type: "image", src: "img/complejo-2.jpg", name: "Fogata y bandera de Armenia" },
    { type: "image", src: "img/complejo-3.jpg", name: "Cancha de tejo y fútbol tenis" },
    { type: "image", src: "img/complejo-4.jpg", name: "Cancha de fútbol tenis" },
    { type: "image", src: "img/complejo-5.jpg", name: "Cancha de fútbol" },
    { type: "image", src: "img/complejo-6.jpg", name: "Sector de fogata y cabaña" },
    { type: "image", src: "img/complejo-7.jpg", name: "Mesa de parque y complejo" }
  ],
  hero: {
    main: { src: "img/portada.jpg", zoom: 1, posX: 50, posY: 65, name: "Portada principal" },
    tacuarita: { src: "img/tacuarita.jpg", zoom: 1, posX: 50, posY: 50, name: "Portada Tacuarita" },
    gaviota: { src: "img/gaviota.jpg", zoom: 1, posX: 50, posY: 50, name: "Portada Gaviota" }
  }
};

const DEFAULT_DATA = {
  settings: {
    pin: "1234",
    prices: {
      tacuarita: 65000,
      gaviota: 95000
    },
    checkInFridayTime: "22:00",
    checkInWeekendTime: "12:00",
    defaultCheckOutTime: "18:00",
    whatsapp: "5491164593377",
    instagram: "cabaniaslosarmentinos",
    media: structuredClone(DEFAULT_MEDIA)
  },
  reservations: []
};

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};

export default async (req) => {
  try {
    const url = new URL(req.url);

    // Servir fotos o videos subidos a Netlify Blobs
    if (req.method === "GET") {
      const mediaKey = url.searchParams.get("media");
      if (mediaKey) {
        const mediaStore = getStore("los-armentinos-media");
        const item = await mediaStore.getWithMetadata(mediaKey, { type: "arrayBuffer" });
        if (!item || !item.data) {
          return new Response("Archivo no encontrado", { status: 404 });
        }
        return new Response(item.data, {
          status: 200,
          headers: {
            "Content-Type": item.metadata?.contentType || "image/jpeg",
            "Cache-Control": "public, max-age=31536000, immutable"
          }
        });
      }
    }

    const store = getStore("los-armentinos-db");
    let db = await store.get("state", { type: "json" });
    if (!db || !db.settings) {
      db = structuredClone(DEFAULT_DATA);
      await store.setJSON("state", db);
    }
    if (!db.settings.media) db.settings.media = structuredClone(DEFAULT_MEDIA);
    if (!db.settings.media.complejo) db.settings.media.complejo = structuredClone(DEFAULT_MEDIA.complejo);
    if (!db.settings.media.hero) db.settings.media.hero = structuredClone(DEFAULT_MEDIA.hero);
    let mediaUpgraded = false;
    if (Array.isArray(db.settings.media.tacuarita) && db.settings.media.tacuarita.length === 1 && db.settings.media.tacuarita[0].src === "img/tacuarita.jpg") {
      db.settings.media.tacuarita = structuredClone(DEFAULT_MEDIA.tacuarita);
      mediaUpgraded = true;
    }
    if (Array.isArray(db.settings.media.complejo) && db.settings.media.complejo.length === 1 && db.settings.media.complejo[0].src === "img/pileta.jpg") {
      db.settings.media.complejo = structuredClone(DEFAULT_MEDIA.complejo);
      mediaUpgraded = true;
    }
    if (mediaUpgraded) {
      await store.setJSON("state", db);
    }
    if (!db.settings.instagram) db.settings.instagram = "cabaniaslosarmentinos";
    if (!db.settings.checkInFridayTime) {
      db.settings.checkInFridayTime = "22:00";
      if (db.settings.defaultCheckOutTime === "10:00" || !db.settings.defaultCheckOutTime) {
        db.settings.defaultCheckOutTime = "18:00";
      }
    }
    if (!db.settings.checkInWeekendTime) db.settings.checkInWeekendTime = "12:00";

    const scope = url.searchParams.get("scope") || "public";
    const providedPin = req.headers.get("x-admin-pin") || "";

    if (req.method === "GET") {
      if (scope === "admin") {
        if (providedPin !== String(db.settings.pin)) {
          return new Response(JSON.stringify({ error: "PIN incorrecto" }), {
            status: 401,
            headers: JSON_HEADERS
          });
        }
        return new Response(JSON.stringify(db), {
          status: 200,
          headers: JSON_HEADERS
        });
      }

      const bookedRanges = (db.reservations || [])
        .filter((r) => r.status !== "cancelada")
        .map((r) => ({
          cabin: r.cabin,
          checkIn: r.checkIn,
          checkOut: r.checkOut
        }));

      const publicSettings = {
        prices: db.settings.prices,
        checkInFridayTime: db.settings.checkInFridayTime || "22:00",
        checkInWeekendTime: db.settings.checkInWeekendTime || "12:00",
        defaultCheckOutTime: db.settings.defaultCheckOutTime || "18:00",
        whatsapp: db.settings.whatsapp,
        instagram: db.settings.instagram,
        media: db.settings.media
      };

      return new Response(
        JSON.stringify({ settings: publicSettings, bookedRanges }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    if (req.method === "POST") {
      if (providedPin !== String(db.settings.pin)) {
        return new Response(JSON.stringify({ error: "PIN incorrecto" }), {
          status: 401,
          headers: JSON_HEADERS
        });
      }

      const body = await req.json();

      if (body.action === "save_reservation") {
        const res = body.reservation;
        if (!res || !res.id) {
          return new Response(JSON.stringify({ error: "Reserva inválida" }), {
            status: 400,
            headers: JSON_HEADERS
          });
        }
        const idx = db.reservations.findIndex((r) => r.id === res.id);
        if (idx >= 0) db.reservations[idx] = res;
        else db.reservations.push(res);
        await store.setJSON("state", db);
        return new Response(JSON.stringify({ ok: true, db }), {
          status: 200,
          headers: JSON_HEADERS
        });
      }

      if (body.action === "delete_reservation") {
        db.reservations = db.reservations.filter((r) => r.id !== body.id);
        await store.setJSON("state", db);
        return new Response(JSON.stringify({ ok: true, db }), {
          status: 200,
          headers: JSON_HEADERS
        });
      }

      if (body.action === "save_settings") {
        const s = body.settings || {};
        db.settings = {
          ...db.settings,
          prices: {
            tacuarita: Number(s.prices?.tacuarita) || db.settings.prices.tacuarita,
            gaviota: Number(s.prices?.gaviota) || db.settings.prices.gaviota
          },
          checkInFridayTime: s.checkInFridayTime || db.settings.checkInFridayTime || "22:00",
          checkInWeekendTime: s.checkInWeekendTime || db.settings.checkInWeekendTime || "12:00",
          defaultCheckOutTime: s.defaultCheckOutTime || db.settings.defaultCheckOutTime || "18:00",
          instagram: s.instagram ? String(s.instagram).replace(/^@/, "").trim() : db.settings.instagram,
          pin: s.newPin && String(s.newPin).trim().length >= 4
            ? String(s.newPin).trim()
            : db.settings.pin
        };
        await store.setJSON("state", db);
        return new Response(JSON.stringify({ ok: true, db }), {
          status: 200,
          headers: JSON_HEADERS
        });
      }

      if (body.action === "upload_media") {
        const cabin = body.cabin;
        if (!["tacuarita", "gaviota", "complejo", "hero"].includes(cabin) || !body.dataBase64) {
          return new Response(JSON.stringify({ error: "Datos de archivo inválidos" }), {
            status: 400,
            headers: JSON_HEADERS
          });
        }
        const mediaStore = getStore("los-armentinos-media");
        const key = `${cabin}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const buf = Buffer.from(body.dataBase64, "base64");
        const contentType = body.contentType || (body.type === "video" ? "video/mp4" : "image/jpeg");
        await mediaStore.set(key, buf, {
          metadata: {
            contentType,
            filename: body.filename || key
          }
        });
        const src = `/api/data?media=${key}`;
        if (cabin === "hero") {
          const slot = ["main", "tacuarita", "gaviota"].includes(body.heroSlot) ? body.heroSlot : "main";
          if (!db.settings.media.hero) db.settings.media.hero = structuredClone(DEFAULT_MEDIA.hero);
          db.settings.media.hero[slot] = {
            src,
            zoom: 1,
            posX: 50,
            posY: 50,
            name: body.filename || "Portada"
          };
        } else {
          if (!Array.isArray(db.settings.media[cabin])) {
            db.settings.media[cabin] = [];
          }
          db.settings.media[cabin].push({
            type: body.type === "video" ? "video" : "image",
            src,
            name: body.filename || "Archivo subido"
          });
        }
        await store.setJSON("state", db);
        return new Response(JSON.stringify({ ok: true, db, src }), {
          status: 200,
          headers: JSON_HEADERS
        });
      }

      if (body.action === "save_media") {
        if (body.media && typeof body.media === "object") {
          db.settings.media = {
            tacuarita: Array.isArray(body.media.tacuarita) ? body.media.tacuarita : db.settings.media.tacuarita,
            gaviota: Array.isArray(body.media.gaviota) ? body.media.gaviota : db.settings.media.gaviota,
            complejo: Array.isArray(body.media.complejo) ? body.media.complejo : (db.settings.media.complejo || DEFAULT_MEDIA.complejo),
            hero: (body.media.hero && typeof body.media.hero === "object") ? body.media.hero : (db.settings.media.hero || DEFAULT_MEDIA.hero)
          };
          await store.setJSON("state", db);
        }
        if (body.deleteKey) {
          try {
            const mediaStore = getStore("los-armentinos-media");
            await mediaStore.delete(body.deleteKey);
          } catch {}
        }
        return new Response(JSON.stringify({ ok: true, db }), {
          status: 200,
          headers: JSON_HEADERS
        });
      }

      return new Response(JSON.stringify({ error: "Acción no reconocida" }), {
        status: 400,
        headers: JSON_HEADERS
      });
    }

    return new Response(JSON.stringify({ error: "Método no permitido" }), {
      status: 405,
      headers: JSON_HEADERS
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Error en el servidor", detail: err.message }),
      { status: 500, headers: JSON_HEADERS }
    );
  }
};

export const config = {
  path: "/api/data"
};
