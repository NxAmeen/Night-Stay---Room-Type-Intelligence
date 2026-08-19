/* ============================================================
   NightStay — Room Type Predictor
   Talks to the FastAPI /predict route from Model_Pipeline.pkl
   ============================================================ */

(() => {
  "use strict";

  // ---- Data pulled straight from the trained encoder's categories ----
  const NEIGHBOURHOOD_GROUPS = ["Bronx", "Brooklyn", "Manhattan", "Queens", "Staten Island"];

  const NEIGHBOURHOODS = ["Allerton", "Arden Heights", "Arrochar", "Arverne", "Astoria", "Bath Beach", "Battery Park City", "Bay Ridge", "Bay Terrace", "Bay Terrace, Staten Island", "Baychester", "Bayside", "Bayswater", "Bedford-Stuyvesant", "Belle Harbor", "Bellerose", "Belmont", "Bensonhurst", "Bergen Beach", "Boerum Hill", "Borough Park", "Breezy Point", "Briarwood", "Brighton Beach", "Bronxdale", "Brooklyn Heights", "Brownsville", "Bull's Head", "Bushwick", "Cambria Heights", "Canarsie", "Carroll Gardens", "Castle Hill", "Castleton Corners", "Chelsea", "Chinatown", "City Island", "Civic Center", "Claremont Village", "Clason Point", "Clifton", "Clinton Hill", "Co-op City", "Cobble Hill", "College Point", "Columbia St", "Concord", "Concourse", "Concourse Village", "Coney Island", "Corona", "Crown Heights", "Cypress Hills", "DUMBO", "Ditmars Steinway", "Dongan Hills", "Douglaston", "Downtown Brooklyn", "Dyker Heights", "East Elmhurst", "East Flatbush", "East Harlem", "East Morrisania", "East New York", "East Village", "Eastchester", "Edenwald", "Edgemere", "Elmhurst", "Eltingville", "Emerson Hill", "Far Rockaway", "Fieldston", "Financial District", "Flatbush", "Flatiron District", "Flatlands", "Flushing", "Fordham", "Forest Hills", "Fort Greene", "Fort Hamilton", "Fresh Meadows", "Glendale", "Gowanus", "Gramercy", "Graniteville", "Grant City", "Gravesend", "Great Kills", "Greenpoint", "Greenwich Village", "Grymes Hill", "Harlem", "Hell's Kitchen", "Highbridge", "Hollis", "Holliswood", "Howard Beach", "Howland Hook", "Huguenot", "Hunts Point", "Inwood", "Jackson Heights", "Jamaica", "Jamaica Estates", "Jamaica Hills", "Kensington", "Kew Gardens", "Kew Gardens Hills", "Kingsbridge", "Kips Bay", "Laurelton", "Lighthouse Hill", "Little Italy", "Little Neck", "Long Island City", "Longwood", "Lower East Side", "Manhattan Beach", "Marble Hill", "Mariners Harbor", "Maspeth", "Melrose", "Middle Village", "Midland Beach", "Midtown", "Midwood", "Mill Basin", "Morningside Heights", "Morris Heights", "Morris Park", "Morrisania", "Mott Haven", "Mount Eden", "Mount Hope", "Murray Hill", "Navy Yard", "Neponsit", "New Brighton", "New Dorp", "New Dorp Beach", "New Springville", "NoHo", "Nolita", "North Riverdale", "Norwood", "Oakwood", "Olinville", "Ozone Park", "Park Slope", "Parkchester", "Pelham Bay", "Pelham Gardens", "Port Morris", "Port Richmond", "Prince's Bay", "Prospect Heights", "Prospect-Lefferts Gardens", "Queens Village", "Randall Manor", "Red Hook", "Rego Park", "Richmond Hill", "Ridgewood", "Riverdale", "Rockaway Beach", "Roosevelt Island", "Rosebank", "Rosedale", "Rossville", "Schuylerville", "Sea Gate", "Sheepshead Bay", "Shore Acres", "Silver Lake", "SoHo", "Soundview", "South Beach", "South Ozone Park", "South Slope", "Springfield Gardens", "Spuyten Duyvil", "St. Albans", "St. George", "Stapleton", "Stuyvesant Town", "Sunnyside", "Sunset Park", "Theater District", "Throgs Neck", "Todt Hill", "Tompkinsville", "Tottenville", "Tremont", "Tribeca", "Two Bridges", "Unionport", "University Heights", "Upper East Side", "Upper West Side", "Van Nest", "Vinegar Hill", "Wakefield", "Washington Heights", "West Brighton", "West Farms", "West Village", "Westchester Square", "Westerleigh", "Whitestone", "Williamsbridge", "Williamsburg", "Willowbrook", "Windsor Terrace", "Woodhaven", "Woodlawn", "Woodside"];

  const CLASS_META = {
    "Entire home/apt": { color: "var(--entire)", key: "entire" },
    "Private room":    { color: "var(--private)", key: "private" },
    "Shared room":     { color: "var(--shared)", key: "shared" },
  };

  const SAMPLE = {
    latitude: 40.73061,
    longitude: -73.99515,
    price: 145,
    minimum_nights: 2,
    number_of_reviews: 38,
    reviews_per_month: 1.4,
    calculated_host_listings_count: 1,
    availability_365: 210,
    neighbourhood_group: "Manhattan",
    neighbourhood: "Greenwich Village",
  };

  // ---- DOM refs ----
  const $ = (id) => document.getElementById(id);

  const groupSelect = $("neighbourhood_group");
  const neighbourhoodInput = $("neighbourhood");
  const neighbourhoodList = $("neighbourhoodList");
  const form = $("predictForm");
  const predictBtn = $("predictBtn");
  const formError = $("formError");
  const resultCard = $("resultCard");
  const resultHeadline = $("resultHeadline");
  const resultBars = $("resultBars");
  const fillSampleBtn = $("fillSample");
  const endpointToggle = $("endpointToggle");
  const endpointDrawer = $("endpointDrawer");
  const endpointDot = $("endpointDot");
  const endpointLabel = $("endpointLabel");
  const apiBaseInput = $("apiBase");
  const apiSaveBtn = $("apiSave");
  const scanLine = $("scanLine");

  // ---- API base URL (persisted locally) ----
  const DEFAULT_API_BASE = "https://night-stay-room-type-intelligence.onrender.com";
  let apiBase = localStorage.getItem("nightstay_api_base") || DEFAULT_API_BASE;

  function shortLabel(url) {
    try {
      const u = new URL(url);
      return u.host;
    } catch {
      return url;
    }
  }

  function renderEndpointLabel() {
    endpointLabel.textContent = shortLabel(apiBase);
    apiBaseInput.value = apiBase;
  }

  // ---- Populate dropdowns ----
  function populateDropdowns() {
    for (const g of NEIGHBOURHOOD_GROUPS) {
      const opt = document.createElement("option");
      opt.value = g;
      opt.textContent = g;
      groupSelect.appendChild(opt);
    }
    for (const n of NEIGHBOURHOODS) {
      const opt = document.createElement("option");
      opt.value = n;
      neighbourhoodList.appendChild(opt);
    }
  }

  // ---- Build the skyline signature ----
  function buildSkyline() {
    const g = $("buildings");
    const groundY = 380;
    const width = 520;
    let x = -10;
    const buildingCount = 14;
    const rng = mulberry32(7); // deterministic but organic

    while (x < width + 10) {
      const bw = 26 + rng() * 30;
      const bh = 90 + rng() * 220;
      const by = groundY - bh;

      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", x.toFixed(1));
      rect.setAttribute("y", by.toFixed(1));
      rect.setAttribute("width", bw.toFixed(1));
      rect.setAttribute("height", bh.toFixed(1));
      rect.setAttribute("class", "building");
      rect.setAttribute("rx", "1.5");
      g.appendChild(rect);

      // windows grid
      const cols = Math.max(2, Math.floor(bw / 9));
      const rows = Math.max(3, Math.floor(bh / 14));
      const padX = (bw - cols * 6) / (cols + 1);
      const padY = (bh - rows * 6) / (rows + 1);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wx = x + padX + c * (6 + padX);
          const wy = by + padY + r * (6 + padY);
          const win = document.createElementNS("http://www.w3.org/2000/svg", "rect");
          win.setAttribute("x", wx.toFixed(1));
          win.setAttribute("y", wy.toFixed(1));
          win.setAttribute("width", "3.6");
          win.setAttribute("height", "5");
          win.setAttribute("rx", "0.5");

          const lit = rng() > 0.55;
          let cls = "window";
          if (lit) {
            cls += rng() > 0.85 ? " lit cyan-window" : " lit";
            win.style.animationDelay = `${(rng() * 6).toFixed(2)}s`;
          }
          win.setAttribute("class", cls);
          g.appendChild(win);
        }
      }

      x += bw + 4 + rng() * 6;
    }
  }

  // small deterministic PRNG so the skyline looks the same on every load
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- Endpoint drawer ----
  endpointToggle.addEventListener("click", () => {
    endpointDrawer.classList.toggle("open");
  });

  apiSaveBtn.addEventListener("click", () => {
    const val = apiBaseInput.value.trim().replace(/\/+$/, "");
    if (!val) return;
    apiBase = val;
    localStorage.setItem("nightstay_api_base", apiBase);
    renderEndpointLabel();
    endpointDrawer.classList.remove("open");
    pingApi();
  });

  async function pingApi() {
    endpointDot.classList.remove("online");
    try {
      const res = await fetch(apiBase + "/", { method: "GET" });
      if (res.ok) endpointDot.classList.add("online");
    } catch {
      // stays offline-styled; not fatal, user may just not have started uvicorn yet
    }
  }

  // ---- Sample fill ----
  fillSampleBtn.addEventListener("click", () => {
    for (const [key, val] of Object.entries(SAMPLE)) {
      const el = $(key);
      if (el) el.value = val;
    }
    hideError();
  });

  // ---- Form submit ----
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideError();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const payload = {
      latitude: parseFloat($("latitude").value),
      longitude: parseFloat($("longitude").value),
      price: parseFloat($("price").value),
      minimum_nights: parseInt($("minimum_nights").value, 10),
      number_of_reviews: parseInt($("number_of_reviews").value, 10),
      reviews_per_month: parseFloat($("reviews_per_month").value),
      calculated_host_listings_count: parseInt($("calculated_host_listings_count").value, 10),
      availability_365: parseInt($("availability_365").value, 10),
      neighbourhood_group: groupSelect.value,
      neighbourhood: neighbourhoodInput.value.trim(),
    };

    setLoading(true);

    try {
      const res = await fetch(apiBase + "/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let detail = `Request failed with status ${res.status}.`;
        try {
          const errBody = await res.json();
          if (errBody?.detail) {
            detail = typeof errBody.detail === "string"
              ? errBody.detail
              : JSON.stringify(errBody.detail);
          }
        } catch { /* ignore parse failure */ }
        throw new Error(detail);
      }

      const data = await res.json();
      endpointDot.classList.add("online");
      renderResult(data);
    } catch (err) {
      showError(
        err instanceof TypeError
          ? `Couldn't reach ${apiBase}. Is uvicorn running and is the endpoint correct?`
          : err.message
      );
      endpointDot.classList.remove("online");
    } finally {
      setLoading(false);
    }
  });

  function setLoading(isLoading) {
    predictBtn.disabled = isLoading;
    predictBtn.classList.toggle("loading", isLoading);
    scanLine.classList.toggle("active", isLoading);
  }

  function showError(msg) {
    formError.textContent = msg;
    formError.hidden = false;
  }

  function hideError() {
    formError.hidden = true;
    formError.textContent = "";
  }

  function renderResult(data) {
    const predicted = data.Predicted_room_type;
    const probs = data.Probability;

    // Pair class names with their probabilities, in the model's known class order
    const classNames = Object.keys(CLASS_META);
    const rows = classNames.map((name, i) => ({
      name,
      pct: Array.isArray(probs) ? probs[i] ?? 0 : 0,
      meta: CLASS_META[name],
    })).sort((a, b) => b.pct - a.pct);

    resultHeadline.textContent = predicted;
    resultBars.innerHTML = "";

    rows.forEach((row) => {
      const wrap = document.createElement("div");
      wrap.className = "result-bar-row" + (row.name === predicted ? " winner" : "");

      const pctVal = Math.round(row.pct * 1000) / 10;

      wrap.innerHTML = `
        <div class="result-bar-name">
          <span class="dot" style="background:${row.meta.color}; color:${row.meta.color}"></span>
          ${row.name}
        </div>
        <div class="result-bar-track">
          <div class="result-bar-fill" style="background:${row.meta.color}; color:${row.meta.color}"></div>
        </div>
        <div class="result-bar-pct">${pctVal}%</div>
      `;
      resultBars.appendChild(wrap);
    });

    resultCard.hidden = false;
    // trigger width transition on next frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resultBars.querySelectorAll(".result-bar-fill").forEach((el, i) => {
          el.style.width = `${rows[i].pct * 100}%`;
        });
      });
    });

    resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // ---- init ----
  populateDropdowns();
  buildSkyline();
  renderEndpointLabel();
  pingApi();
})();
