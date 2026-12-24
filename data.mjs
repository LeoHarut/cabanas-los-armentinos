import { getStore } from "@netlify/blobs";

const DEFAULT_DATA = {
  settings: {
    pin: "1234",
    prices: {
      tacuarita: 65000,
      gaviota: 95000
    },
    minWeekdayNights: 3, // 3 noches = 4 días (ej. Lunes a Jueves)
    defaultCheckInTime: "14:00",
    defaultCheckOutTime: "10:00",
    whatsapp: "5491164593377"
  },
  reservations: []
};

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};

export default async (req) => {
  try {
    const store = getStore("los-armentinos-db");
    let db = await store.get("state", { type: "json" });
    if (!db || !db.settings) {
      db = structuredClone(DEFAULT_DATA);
      await store.setJSON("state", db);
    }

    const url = new URL(req.url);
    const scope = url.searchParams.get("scope") || "public";
    const providedPin = req.headers.get("x-admin-pin") || "";

    // GET: Public returns only settings (no PIN) + occupied date ranges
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

      // Public sanitized payload (no private guest info, no PIN)
      const bookedRanges = (db.reservations || [])
        .filter((r) => r.status !== "cancelada")
        .map((r) => ({
          cabin: r.cabin,
          checkIn: r.checkIn,
          checkOut: r.checkOut
        }));

      const publicSettings = {
        prices: db.settings.prices,
        minWeekdayNights: db.settings.minWeekdayNights,
        defaultCheckInTime: db.settings.defaultCheckInTime,
        defaultCheckOutTime: db.settings.defaultCheckOutTime,
        whatsapp: db.settings.whatsapp
      };

      return new Response(
        JSON.stringify({ settings: publicSettings, bookedRanges }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    // POST: Admin mutations (requires valid PIN)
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
        if (idx >= 0) {
          db.reservations[idx] = res;
        } else {
          db.reservations.push(res);
        }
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
          minWeekdayNights: Math.max(1, Number(s.minWeekdayNights) || 3),
          defaultCheckInTime: s.defaultCheckInTime || db.settings.defaultCheckInTime,
          defaultCheckOutTime: s.defaultCheckOutTime || db.settings.defaultCheckOutTime,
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
