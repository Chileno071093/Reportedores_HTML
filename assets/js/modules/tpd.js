import { dom, utils, setNavState } from "../app.js";

export function renderTransmisoresPD() {
  document.querySelector("header h1").textContent =
    "Transmisores de Presión Diferencial";
  dom.pageSubtitle.classList.add("d-none");
  dom.btnBack.classList.remove("d-none"); // <—
  setNavState("tpd");

  const headers = [
    "Fecha/Hora",
    ...Array.from({ length: 22 }, (_, i) => `P${i + 1}`),
  ];
  dom.contentArea.innerHTML = `
  <div class="card card-soft p-3 mb-3">
    <div class="row g-3 align-items-end">
      <div class="col-12 col-md-3">
        <label for="tpdInicio" class="form-label">Fecha y hora de inicio</label>
        <div class="input-group"><span class="input-group-text">📅</span><input type="text" id="tpdInicio" class="form-control" placeholder="DD/MM/AAAA HH:mm"></div>
      </div>
      <div class="col-12 col-md-3">
        <label for="tpdFin" class="form-label">Fecha y hora de fin</label>
        <div class="input-group"><span class="input-group-text">📅</span><input type="text" id="tpdFin" class="form-control" placeholder="DD/MM/AAAA HH:mm"></div>
      </div>
      <div class="col-12 col-md-8">
        <div class="d-grid gap-2 d-md-flex justify-content-md-end">
          <button id="tpdBuscar" class="btn btn-primary flex-grow-1">Buscar</button>
          <button id="tpdExcel" class="btn btn-success flex-grow-1">Generar Excel</button>
          <button id="tpdPDF" class="btn btn-danger flex-grow-1">Generar PDF</button>
        </div>
      </div>
    </div>
  </div>
  <div class="card card-soft p-3">
    <div class="table-responsive">
      <table id="tpdTabla" class="table table-striped table-hover w-100 align-middle">
        <thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody></tbody>
      </table>
    </div>
  </div>`;

  if ($.fn.dataTable.isDataTable("#tpdTabla"))
    $("#tpdTabla").DataTable().destroy();
  const dt = $("#tpdTabla").DataTable({
    paging: true,
    searching: false,
    info: true,
    ordering: true,
    language: {
      url: "https://cdn.datatables.net/plug-ins/2.0.5/i18n/es-MX.json",
    },
  });

  const fpIni = flatpickr("#tpdInicio", {
    locale: "es",
    enableTime: true,
    time_24hr: true,
    minuteIncrement: 5,
    dateFormat: "Y-m-d H:i",
    altInput: true,
    altFormat: "d/m/Y H:i",
    defaultDate: new Date(),
    allowInput: true,
  });
  const fpFin = flatpickr("#tpdFin", {
    locale: "es",
    enableTime: true,
    time_24hr: true,
    minuteIncrement: 5,
    dateFormat: "Y-m-d H:i",
    altInput: true,
    altFormat: "d/m/Y H:i",
    defaultDate: new Date(Date.now() + 60 * 60 * 1000),
    allowInput: true,
  });
  fpIni.config.onChange.push((sel) => {
    if (sel[0]) {
      fpFin.set("minDate", sel[0]);
      const f = fpFin.selectedDates[0];
      if (!f || f <= sel[0])
        fpFin.setDate(new Date(sel[0].getTime() + 60 * 60 * 1000), true);
    }
  });
  fpFin.config.onChange.push((sel) => {
    if (sel[0]) fpIni.set("maxDate", sel[0]);
    else fpIni.set("maxDate", null);
  });

  document.getElementById("tpdBuscar").addEventListener("click", () => {
    const ini = document.getElementById("tpdInicio").value;
    const fin = document.getElementById("tpdFin").value;
    if (!ini || !fin) {
      utils.toast(
        "warning",
        "Por favor, selecciona fecha/hora de inicio y fin."
      );
      return;
    }
    const tIni = new Date(ini.replace(" ", "T"));
    const tFin = new Date(fin.replace(" ", "T"));
    if (tFin <= tIni) {
      utils.toast(
        "error",
        "La fecha/hora de fin debe ser mayor a la de inicio."
      );
      return;
    }
    const rows = utils.generarDatosTPDDemo(tIni, tFin);
    dt.clear().rows.add(rows).draw();
    utils.toast("success", `Se cargaron ${rows.length} registros.`);
  });

  document.getElementById("tpdExcel").addEventListener("click", () => {
    const rows = $("#tpdTabla")
      .DataTable()
      .rows({ search: "applied" })
      .data()
      .toArray();
    if (!rows.length) {
      utils.toast("message", "No hay datos para exportar.");
      return;
    }
    const resumen = [
      ["Módulo", "Transmisores de Presión Diferencial", ""],
      ["Inicio", document.getElementById("tpdInicio")?.value || "", ""],
      ["Fin", document.getElementById("tpdFin")?.value || "", ""],
      ["Generado", new Date().toLocaleString(), ""],
    ];
    const blanco = [["", "", ""]];
    const aoa = [...resumen, ...blanco, headers, ...rows];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const start = resumen.length + blanco.length + 1;
    const end = start + rows.length;
    ws["!autofilter"] = { ref: `A${start}:W${end}` };
    ws["!freeze"] = { xSplit: 0, ySplit: start };
    ws["!cols"] = Array.from({ length: headers.length }).map(() => ({
      wch: 10,
    }));
    XLSX.utils.book_append_sheet(wb, ws, "Datos");
    const iniVal = (document.getElementById("tpdInicio")?.value || "").replace(
      /\D/g,
      ""
    );
    const finVal = (document.getElementById("tpdFin")?.value || "").replace(
      /\D/g,
      ""
    );
    const filename = `reporte_TransmisoresPD${
      iniVal && finVal ? `_${iniVal}_${finVal}` : ""
    }.xlsx`;
    XLSX.writeFile(wb, filename);
    utils.toast("success", "Excel generado.");
  });

  // Carga y normaliza un logo a formato JPEG seguro para jsPDF
  async function loadLogoNormalized(url) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return null;
      const blob = await res.blob();

      const img = await new Promise((resolve, reject) => {
        const u = URL.createObjectURL(blob);
        const im = new Image();
        im.onload = () => {
          URL.revokeObjectURL(u);
          resolve(im);
        };
        im.onerror = () => {
          URL.revokeObjectURL(u);
          reject(new Error("img load error"));
        };
        im.src = u;
      });

      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
      return { dataUrl, format: "JPEG" };
    } catch {
      return null;
    }
  }

  document.getElementById("tpdPDF").addEventListener("click", async () => {
    const rows = $("#tpdTabla")
      .DataTable()
      .rows({ search: "applied" })
      .data()
      .toArray();
    if (!rows.length) {
      utils.toast("message", "No hay datos para exportar.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "letter",
    });
    // Usamos formato A3 horizontal para que quepan las 23 columnas

    const marginX = 10; // márgenes algo más compactos
    const startY = 16;

    // --- Logo a la izquierda (opcional)
    const logo = await loadLogoNormalized("assets/img/logo.png");
    const logoW = 40,
      logoH = 20,
      gap = 10;
    let hasLogo = false;
    if (logo) {
      try {
        doc.addImage(
          logo.dataUrl,
          logo.format,
          marginX,
          startY - 6,
          logoW,
          logoH
        );
        hasLogo = true;
      } catch (e) {
        console.warn("Logo inválido, continúo sin logo:", e?.message);
      }
    }

    // --- Cabecera a la derecha del logo
    const headerX = marginX + (hasLogo ? logoW + gap : 0);
    let y = startY - 2;

    doc.setFontSize(16);
    doc.setTextColor(60, 0, 0);
    doc.text("Reporte de Transmisores de Presión Diferencial", headerX, y);

    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    y += 6;
    const ini = document.getElementById("tpdInicio")?.value || "—";
    const fin = document.getElementById("tpdFin")?.value || "—";
    doc.text(`Inicio: ${ini}`, headerX, y);
    y += 5;
    doc.text(`Fin: ${fin}`, headerX, y);
    y += 5;
    doc.text(`Generado: ${new Date().toLocaleString("es-MX")}`, headerX, y);

    // --- Tabla de datos
    const headers = [
      "Fecha/Hora",
      ...Array.from({ length: 22 }, (_, i) => `P${i + 1}`),
    ];
    const tableStartY = Math.max(startY + (hasLogo ? logoH + 8 : 18), y + 6);
    const pw = doc.internal.pageSize.getWidth();
    const colStyles = { 0: { cellWidth: 32, halign: "left" } };
    for (let i = 1; i <= 22; i++)
      colStyles[i] = { cellWidth: 9.5, halign: "right" };

    doc.autoTable({
      startY: tableStartY,
      head: [headers],
      body: rows,
      margin: { left: marginX, right: marginX },
      tableWidth: "wrap", // que respete anchos definidos
      styles: {
        fontSize: 7.5, // tipografía compacta para que quepa
        cellPadding: 1, // padding pequeño
        lineWidth: 0.1,
        overflow: "linebreak", // si alguna celda se pasa, que haga salto
      },
      headStyles: {
        fillColor: [128, 0, 0],
        textColor: 255,
        halign: "center",
        fontStyle: "bold",
      },
      columnStyles: colStyles,
      theme: "striped",
      didDrawPage: () => {
        const py = doc.internal.pageSize.getHeight() - 6;
        doc.setFontSize(9);
        doc.setTextColor(120);
        doc.text("© Mi Empresa - Área de Operaciones", pw - marginX, py, {
          align: "right",
        });
      },
    });

    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      const pw = doc.internal.pageSize.getWidth();
      const ph = doc.internal.pageSize.getHeight();
      doc.setFontSize(9);
      doc.setTextColor(120);
      doc.text(`Página ${i} de ${pageCount}`, pw / 2, ph - 8, {
        align: "center",
      });
    }

    // --- Nombre del archivo
    const iniVal = ini.replace(/\D/g, "");
    const finVal = fin.replace(/\D/g, "");
    const filename = `reporte_TransmisoresPD${
      iniVal && finVal ? `_${iniVal}_${finVal}` : ""
    }.pdf`;
    doc.save(filename);

    utils.toast("success", "PDF generado.");
  });
}
