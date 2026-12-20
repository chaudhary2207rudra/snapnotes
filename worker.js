// SnapNotes reader: keeps your Gemini key secret and does the AI work for the app.
const CATS = ["CBSE Class 10", "CBSE Class 12", "NEET", "JEE", "UPSC", "College"];
const OCR_PROMPT = "Transcribe all the study notes in these photos into plain text, in reading order. Keep headings, formulas and lists. Do not add, summarise or explain anything. If no readable text is visible, reply exactly NO_TEXT. Output only the transcription.";

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(s => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin);
    const cors = {
      "Access-Control-Allow-Origin": ok ? origin : "null",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };
    const send = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json" } });

    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST" || !ok) return send({ error: "not allowed" }, 403);

    try {
      const body = await req.json();
      let parts, generationConfig = {};
      if (body.task === "ocr") {
        const imgs = Array.isArray(body.images) ? body.images.slice(0, 4) : [];
        if (!imgs.length || imgs.some(d => typeof d !== "string" || d.length > 3000000)) return send({ error: "bad images" }, 400);
        parts = [...imgs.map(d => ({ inline_data: { mime_type: "image/jpeg", data: d } })), { text: OCR_PROMPT }];
      } else if (body.task === "cards") {
        const cat = CATS.includes(body.cat) ? body.cat : "school";
        const notes = String(body.notes || "").slice(0, 12000);
        if (notes.length < 40) return send({ error: "notes too short" }, 400);
        parts = [{ text: "You are a " + cat + " exam tutor. From the study notes below, write exactly 10 flashcards as question-and-answer pairs. Questions must be specific and exam-style; answers short and accurate. Reply with only a JSON array like [{\"q\":\"...\",\"a\":\"...\"}].\n\nNOTES:\n" + notes }];
        generationConfig = { responseMimeType: "application/json" };
      } else {
        return send({ error: "unknown task" }, 400);
      }

      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ parts }], generationConfig }),
      });
      if (!r.ok) return send({ error: "ai error " + r.status }, 502);
      const j = await r.json();
      const text = ((j.candidates && j.candidates[0] && j.candidates[0].content.parts) || []).map(p => p.text || "").join("");
      return send({ text });
    } catch (e) {
      return send({ error: "server error" }, 500);
    }
  },
};
