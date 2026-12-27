(function (global) {
  "use strict";

  function escapeIcsText(value) {
    return String(value || "")
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }

  function compactDate(isoDate) {
    return isoDate.replace(/-/g, "");
  }

  function buildIcs(items, odometro) {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Casa e Carro Alertas//PT-BR//",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH"
    ];

    items.forEach((item) => {
      if (!item.dueDate) {
        return;
      }
      const dateStr = compactDate(item.dueDate);
      const kmNote = typeof item.dueKm === "number" ? " | Meta: " + item.dueKm + " km (atual: " + odometro + " km)" : "";
      const description = escapeIcsText((item.obs || "Lembrete de manutenção") + kmNote);

      lines.push("BEGIN:VEVENT");
      lines.push("UID:" + escapeIcsText(item.id) + "@casa-carro-alertas.local");
      lines.push("DTSTAMP:" + stamp);
      lines.push("DTSTART;VALUE=DATE:" + dateStr);
      lines.push("SUMMARY:" + escapeIcsText(item.titulo));
      lines.push("DESCRIPTION:" + description);
      lines.push("END:VEVENT");
    });

    lines.push("END:VCALENDAR");
    return lines.join("\r\n") + "\r\n";
  }

  global.AlertasIcs = {
    escapeIcsText,
    buildIcs
  };
})(window);
