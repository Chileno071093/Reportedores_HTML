import { dom, utils, setNavState } from "../app.js";

export function renderPresionesAreas() {
  document.querySelector("header h1").textContent = "Presiones Diferenciales";
  dom.pageSubtitle.classList.add("d-none");
  dom.btnBack.classList.remove("d-none"); // <—
  setNavState("areas");

  const etiquetas = Array.from(
    { length: 22 },
    (_, i) => `PDIT 110_${String(i + 1).padStart(2, "0")}`
  );
  const grid = document.createElement("div");
  grid.className = "row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3";
  grid.id = "areas-grid";
  etiquetas.forEach((label) => {
    const col = document.createElement("div");
    col.className = "col";
    const btn = document.createElement("a");
    btn.href = "#";
    btn.className = "menu-btn d-block";
    btn.textContent = label;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      renderFormularioArea(label);
    });
    col.appendChild(btn);
    grid.appendChild(col);
  });
  dom.contentArea.innerHTML = "";
  dom.contentArea.appendChild(grid);
}

function renderFormularioArea(areaLabel) {
  document.querySelector("header h1").textContent = areaLabel;
  dom.pageSubtitle.classList.add("d-none");
  dom.btnBack.classList.remove("d-none");
  setNavState("area-detalle");

  dom.contentArea.innerHTML = `
  <div class="card card-soft p-3 mb-3">
    <div class="row g-3 align-items-end">
      <div class="col-12 col-md-3">
        <label for="paInicio" class="form-label">Fecha y hora de inicio</label>
        <div class="input-group"><span class="input-group-text">📅</span><input type="text" id="paInicio" class="form-control" placeholder="DD/MM/AAAA HH:mm"></div>
      </div>
      <div class="col-12 col-md-3">
        <label for="paFin" class="form-label">Fecha y hora de fin</label>
        <div class="input-group"><span class="input-group-text">📅</span><input type="text" id="paFin" class="form-control" placeholder="DD/MM/AAAA HH:mm"></div>
      </div>
      <div class="col-12 col-md-8">
        <div class="d-grid gap-2 d-md-flex justify-content-md-end">
          <button id="paBuscar" class="btn btn-primary flex-grow-1">Buscar</button>
          <button id="paExcel" class="btn btn-success flex-grow-1">Generar Excel</button>
          <button id="paPDF" class="btn btn-danger flex-grow-1">Generar PDF</button>
        </div>
      </div>
    </div>
  </div>
  <div class="card card-soft p-3 mb-3">
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
      <span class="small text-muted">Gráfica de ${areaLabel.replace(
        "PDIT 110_",
        "P"
      )}</span>
      <div class="d-flex gap-2">
        <button id="paResetZoom" class="btn btn-outline-primary btn-sm" disabled>Reset zoom</button>
        <button id="paGuardarPng" class="btn btn-outline-secondary btn-sm" disabled>Guardar gráfica</button>
      </div>
    </div>
    <div class="chart-resp"><canvas id="paChart"></canvas></div>
    <div id="paNoData" class="text-muted small mt-2 d-none">No hay datos para graficar.</div>
  </div>
  <div class="card card-soft p-3">
    <div class="table-responsive">
      <table id="paTabla" class="table table-striped table-hover w-100 align-middle">
        <thead><tr><th>Fecha/Hora</th><th>${areaLabel.replace(
          "PDIT 110_",
          "P"
        )}</th></tr></thead>
        <tbody></tbody>
      </table>
    </div>
  </div>`;

  if ($.fn.dataTable.isDataTable("#paTabla"))
    $("#paTabla").DataTable().destroy();
  const dt = $("#paTabla").DataTable({
    paging: true,
    searching: false,
    info: true,
    ordering: true,
    language: {
      url: "https://cdn.datatables.net/plug-ins/2.0.5/i18n/es-MX.json",
    },
  });

  const fpIni = flatpickr("#paInicio", {
    locale: "es",
    enableTime: true,
    time_24hr: true,
    minuteIncrement: 5,
    dateFormat: "Y-m-d H:i",
    altInput: true,
    altFormat: "d/m/Y H:i",
    defaultDate: new Date(Date.now() - 60 * 60 * 1000),
    allowInput: true,
  });
  const fpFin = flatpickr("#paFin", {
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
  fpIni.config.onChange.push((sel) => {
    if (sel[0]) {
      fpFin.set("minDate", sel[0]);
      const f = fpFin.selectedDates[0];
      if (!f || f <= sel[0])
        fpFin.setDate(new Date(sel[0].getTime() + 30 * 60 * 1000), true);
    }
  });
  fpFin.config.onChange.push((sel) => {
    if (sel[0]) fpIni.set("maxDate", sel[0]);
    else fpIni.set("maxDate", null);
  });

  let chartRef = null;
  const ctx = document.getElementById("paChart").getContext("2d");

  function buildChart(labels, values, title) {
    if (chartRef && chartRef.$disposeHandlers) {
      chartRef.$disposeHandlers();
    }
    destroyChart();
    const points = labels.map((l, i) => ({ x: l, y: values[i] }));
    chartRef = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: title,
            data: points,
            tension: 0.25,
            borderWidth: 2,
            pointRadius: 3,
            spanGaps: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            type: "category",
            title: { display: true, text: "Hora" },
            ticks: {
              autoSkip: true,
              maxTicksLimit: 12,
              callback: function (v) {
                return this.getLabelForValue(v);
              },
            },
          },
          y: {
            title: { display: true, text: "Presión" },
            beginAtZero: true,
            suggestedMax: 80,
            ticks: { stepSize: 20 },
          },
        },
        plugins: {
          legend: { display: false },
          title: { display: true, text: title },
        },
      },
    });
    attachWheelZoomAndPan(chartRef);
    document.getElementById("paGuardarPng").disabled = false;
    document.getElementById("paResetZoom").disabled = false;
    document.getElementById("paNoData").classList.add("d-none");
  }

  function destroyChart() {
    if (chartRef) {
      if (chartRef.$disposeHandlers) {
        chartRef.$disposeHandlers();
      }
      chartRef.destroy();
      chartRef = null;
    }
  }

  function attachWheelZoomAndPan(chart) {
    const canvas = chart.canvas;
    const xs = () => chart.scales.x;
    const ys = () => chart.scales.y;
    const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

    function zoomAroundCategory(scale, center, factor) {
      const len = scale.ticks?.length ?? chart.data.labels.length ?? 0;
      if (!len) return null;
      const curMin = Number.isFinite(scale.min) ? scale.min : 0;
      const curMax = Number.isFinite(scale.max) ? scale.max : len - 1;
      const c = Number.isFinite(center) ? center : (curMin + curMax) / 2;
      const newMin = c - (c - curMin) * factor;
      const newMax = c + (curMax - c) * factor;
      const spanMin = 1;
      const minC = clamp(newMin, 0, len - spanMin);
      const maxC = clamp(newMax, minC + (spanMin - 1), len - 1);
      return { min: minC, max: maxC };
    }
    function zoomAroundLinear(scale, center, factor) {
      const min = scale.min ?? scale._userMin ?? scale._cache?.min;
      const max = scale.max ?? scale._userMax ?? scale._cache?.max;
      if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
      const c = Number.isFinite(center) ? center : (min + max) / 2;
      let newMin = c - (c - min) * factor;
      let newMax = c + (max - c) * factor;
      const minSpan = (max - min) * 0.01;
      if (newMax - newMin < minSpan) {
        const mid = (newMin + newMax) / 2;
        newMin = mid - minSpan / 2;
        newMax = mid + minSpan / 2;
      }
      return { min: newMin, max: newMax };
    }

    let dragging = false;
    let start = null;
    const onWheel = (e) => {
      e.preventDefault();
      const x = xs(),
        y = ys();
      if (!x || !y) return;
      const rect = canvas.getBoundingClientRect();
      const xPix = e.clientX - rect.left;
      const yPix = e.clientY - rect.top;
      const xVal = x.getValueForPixel(xPix);
      const yVal = y.getValueForPixel(yPix);
      const factor = e.deltaY < 0 ? 0.9 : 1.1;
      const zx =
        x.type === "category"
          ? zoomAroundCategory(x, xVal, factor)
          : zoomAroundLinear(x, xVal, factor);
      const zy = zoomAroundLinear(y, yVal, factor);
      if (zx) {
        chart.options.scales.x.min = zx.min;
        chart.options.scales.x.max = zx.max;
      }
      if (zy) {
        chart.options.scales.y.min = Math.max(0, zy.min);
        chart.options.scales.y.max = Math.max(0, zy.max);
      }
      chart.update("none");
    };
    const onMouseDown = (e) => {
      dragging = true;
      start = { x: e.offsetX, y: e.offsetY };
    };
    const onMouseUp = () => {
      dragging = false;
    };
    const onMouseLeave = () => {
      dragging = false;
    };
    const onMouseMove = (e) => {
      if (!dragging) return;
      const x = xs(),
        y = ys();
      const x0 = x.getValueForPixel(start.x);
      const x1 = x.getValueForPixel(e.offsetX);
      const y0 = y.getValueForPixel(start.y);
      const y1 = y.getValueForPixel(e.offsetY);
      const dX = x0 - x1;
      const dY = y0 - y1;
      if (x.type === "category") {
        const len = x.ticks?.length ?? chart.data.labels.length ?? 0;
        const curMin = Number.isFinite(chart.options.scales.x.min)
          ? chart.options.scales.x.min
          : 0;
        const curMax = Number.isFinite(chart.options.scales.x.max)
          ? chart.options.scales.x.max
          : len - 1;
        const xmin = clamp(curMin + dX, 0, len - 1);
        const xmax = clamp(curMax + dX, 0, len - 1);
        chart.options.scales.x.min = Math.min(xmin, xmax);
        chart.options.scales.x.max = Math.max(xmin, xmax);
      } else {
        chart.options.scales.x.min = (chart.options.scales.x.min ?? x.min) + dX;
        chart.options.scales.x.max = (chart.options.scales.x.max ?? x.max) + dX;
      }
      chart.options.scales.y.min = Math.max(
        0,
        (chart.options.scales.y.min ?? y.min) + dY
      );
      chart.options.scales.y.max = Math.max(
        0,
        (chart.options.scales.y.max ?? y.max) + dY
      );
      start = { x: e.offsetX, y: e.offsetY };
      chart.update("none");
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mouseleave", onMouseLeave);
    window.addEventListener("mouseup", onMouseUp);

    chart.$disposeHandlers = () => {
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("mousedown", onMouseDown);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("mouseup", onMouseUp);
    };

    document.getElementById("paResetZoom").onclick = () => {
      chart.options.scales.x.min = undefined;
      chart.options.scales.x.max = undefined;
      chart.options.scales.y.min = undefined;
      chart.options.scales.y.max = undefined;
      chart.update("none");
    };
  }

  function showNoData() {
    if (chartRef) {
      chartRef.destroy();
      chartRef = null;
    }
    document.getElementById("paGuardarPng").disabled = true;
    document.getElementById("paResetZoom").disabled = true;
    document.getElementById("paNoData").classList.remove("d-none");
  }

  function toNumber(v) {
    const n = parseFloat(String(v).replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }

  document.getElementById("paBuscar").addEventListener("click", () => {
    const ini = document.getElementById("paInicio").value;
    const fin = document.getElementById("paFin").value;
    if (!ini || !fin) {
      utils.toast("warning", "Selecciona fecha/hora de inicio y fin.");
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
    const rows = utils.generarDatosAreaDemo(tIni, tFin);
    dt.clear().rows.add(rows).draw();
    if (!rows.length) {
      showNoData();
      utils.toast("message", "Sin datos.");
      return;
    }
    const labels = rows.map((r) => r[0]);
    const values = rows.map((r) => toNumber(r[1]));
    buildChart(labels, values, areaLabel);
    utils.toast("success", `Se cargaron ${rows.length} registros.`);
  });

  document.getElementById("paGuardarPng").addEventListener("click", () => {
    if (!chartRef) return;
    const url = chartRef.toBase64Image("image/png", 1.0);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${areaLabel.replace(/\s+/g, "_")}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  });

  document.getElementById("paExcel").addEventListener("click", () => {
    const rows = $("#paTabla")
      .DataTable()
      .rows({ search: "applied" })
      .data()
      .toArray();
    if (!rows.length) {
      utils.toast("message", "No hay datos para exportar.");
      return;
    }
    const headers = ["Fecha/Hora", areaLabel.replace("PDIT 110_", "P")];
    const resumen = [
      ["Módulo", areaLabel, ""],
      ["Inicio", document.getElementById("paInicio")?.value || "", ""],
      ["Fin", document.getElementById("paFin")?.value || "", ""],
      ["Generado", new Date().toLocaleString(), ""],
    ];
    const blanco = [["", "", ""]];
    const aoa = [...resumen, ...blanco, headers, ...rows];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const start = resumen.length + blanco.length + 1;
    const end = start + rows.length;
    ws["!autofilter"] = { ref: `A${start}:B${end}` };
    ws["!freeze"] = { xSplit: 0, ySplit: start };
    ws["!cols"] = [{ wch: 22 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws, "Datos");
    const iniVal = (document.getElementById("paInicio")?.value || "").replace(
      /\D/g,
      ""
    );
    const finVal = (document.getElementById("paFin")?.value || "").replace(
      /\D/g,
      ""
    );
    const filename = `reporte_${areaLabel.replace(/\s+/g, "_")}${
      iniVal && finVal ? `_${iniVal}_${finVal}` : ""
    }.xlsx`;
    XLSX.writeFile(wb, filename);
    utils.toast("success", "Excel generado.");
  });

  // Normaliza un logo a JPEG seguro para jsPDF. Retorna { dataUrl, format:'JPEG' } o null.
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

  document.getElementById("paPDF").addEventListener("click", async () => {
    const rows = $("#paTabla")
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
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const marginX = 15;
    const startY = 18;

    // --- Logo opcional a la IZQUIERDA ---
    const logo = await loadLogoNormalized("assets/img/logo.png");
    const logoW = 30,
      logoH = 15,
      gap = 8;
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

    // --- Texto de cabecera a la DERECHA del logo (o desde el margen si no hay logo) ---
    const headerX = marginX + (hasLogo ? logoW + gap : 0);
    let y = startY - 2;

    doc.setFontSize(16);
    doc.setTextColor(60, 0, 0);
    doc.text("Presiones Diferenciales", headerX, y);

    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    y += 6;
    const modulo = areaLabel;
    const inicio = document.getElementById("paInicio")?.value || "—";
    const fin = document.getElementById("paFin")?.value || "—";
    doc.text(`Módulo: ${modulo}`, headerX, y);
    y += 5;
    doc.text(`Rango: ${inicio}  a  ${fin}`, headerX, y);
    y += 5;
    doc.text(`Generado: ${new Date().toLocaleString("es-MX")}`, headerX, y);

    // --- (Opcional) Incluir gráfica si existe ---
    const afterHeaderY = Math.max(startY + (hasLogo ? logoH + 6 : 18), y + 6);
    if (typeof chartRef?.toBase64Image === "function") {
      try {
        const chartUrl = chartRef.toBase64Image("image/png", 1.0);
        const pageW = doc.internal.pageSize.getWidth();
        const usableW = pageW - marginX * 2;
        // Altura proporcional al ancho disponible (ajusta 60–90mm si lo prefieres)
        const chartH = 70;
        doc.addImage(chartUrl, "PNG", marginX, afterHeaderY, usableW, chartH);
        // Línea sutil separadora
        doc.setDrawColor(220);
        doc.line(
          marginX,
          afterHeaderY + chartH + 2,
          pageW - marginX,
          afterHeaderY + chartH + 2
        );
        // La tabla empieza debajo de la gráfica
        var tableStartY = afterHeaderY + chartH + 8;
      } catch (e) {
        console.warn("No se pudo incrustar la gráfica:", e?.message);
        var tableStartY = afterHeaderY;
      }
    } else {
      var tableStartY = afterHeaderY;
    }

    // --- Tabla de detalle ---
    const headers = ["Fecha/Hora", modulo.replace("PDIT 110_", "P")];
    doc.autoTable({
      startY: tableStartY,
      head: [headers],
      body: rows,
      styles: { fontSize: 9, cellPadding: 2 },
      headStyles: { fillColor: [128, 0, 0], textColor: 255, halign: "center" },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      theme: "striped",
      didDrawPage: () => {
        const pw = doc.internal.pageSize.getWidth();
        const py = doc.internal.pageSize.getHeight() - 8;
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

    // --- Guardar PDF ---
    const iniVal = inicio.replace(/\D/g, "");
    const finVal = fin.replace(/\D/g, "");
    const filename = `reporte_${modulo.replace(/\s+/g, "_")}${
      iniVal && finVal ? `_${iniVal}_${finVal}` : ""
    }.pdf`;
    doc.save(filename);
    utils.toast("success", "PDF generado.");
  });
}
