"use strict";
const milestones = (() => {
  const tracks = [
    { label: "Babies", goals: [1, 10, 25, 50, 100, 250, 500, 1000, 2500] },
    { label: "Twin pairs", goals: [1, 5, 10, 25, 50, 100, 150, 200, 250] },
    { label: "Months", goals: [1, 3, 6, 12, 24, 36, 60, 120, 240] },
  ];
  const format = (n) => n.toLocaleString("en-US");
  const caption = (track, n) =>
    track === 0
      ? n === 1
        ? "baby"
        : "babies"
      : track === 1
        ? n === 1
          ? "twin pair"
          : "twin pairs"
        : n === 1
          ? "active month"
          : "active months";
  function counts() {
    const { total, pairs } = totals(data.records);
    return [
      total,
      pairs,
      new Set(data.records.map((r) => r.year * 12 + r.month)).size,
    ];
  }
  function earned() {
    const values = counts();
    return tracks.map(
      ({ goals }, i) => goals.filter((n) => values[i] >= n).length,
    );
  }
  let selected = 0;
  function notify(before, message) {
    const after = earned();
    const unlocked = after.findIndex((n, i) => n > before[i]);
    if (unlocked !== -1) {
      selected = unlocked;
      toast("New badge! · " + message + " · View in Badges");
    } else toast(message);
  }

  // Each medal is self-contained so it also renders offline on the share canvas.
  const colors = [
    ["#ad385d", "#f99f9d", "#fff1e7"],
    ["#266e6a", "#81cfb2", "#e3fff1"],
    ["#5f448b", "#bf9be3", "#f6ebff"],
    ["#a44c13", "#f8ba57", "#fff4cc"],
    ["#345d9e", "#97c6ea", "#eaf7ff"],
    ["#9d395f", "#f295be", "#ffe9ef"],
    ["#285f52", "#6fbc8a", "#e9fbda"],
    ["#784298", "#c794e4", "#fff1fb"],
    ["#984721", "#efaa46", "#fff4cf"],
  ];
  function emblem(track, index, value, locked = false) {
    const [ink, mid, paper] = locked
      ? ["#78717c", "#c8c0c8", "#f7f3ef"]
      : colors[index];
    const gold = locked ? "#dcd5d4" : "#ffda87";
    const heart = '<path d="M0 6C-17-4-5-11 0-5C5-11 17-4 0 6"/>';
    const symbol = [
      heart,
      '<g transform="translate(-6) scale(.72)">' +
        heart +
        '</g><g transform="translate(6) scale(.72)">' +
        heart +
        "</g>",
      '<path d="M0-9 2.6-3 9-2 4 2 5 8 0 5-5 8-4 2-9-2-2.6-3Z"/>',
    ][track];
    const repeat = (n, fn) =>
      Array.from({ length: n }, (_, i) => fn(i)).join("");
    const text = format(value);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 132" width="600" height="660">
      <defs><linearGradient id="enamel" x1=".15" y1="0" x2=".7" y2="1"><stop stop-color="${mid}"/><stop offset="1" stop-color="${ink}"/></linearGradient></defs>
      <g stroke="${ink}" stroke-width="1.6" stroke-linejoin="round">
        <path fill="${mid}" d="M35 73 14 123 35 117 45 131 60 90 75 131 85 117 106 123 85 73Z"/>
        <path fill="${ink}" d="M40 83 26 119 35 116 49 87 71 87 85 116 94 119 80 83Z"/>
      </g>
      <g transform="translate(60 55)">
        <g fill="${ink}">${repeat(16, (i) => `<circle transform="rotate(${i * 22.5})" cy="-44" r="11"/>`)}</g>
        <circle r="50" fill="url(#enamel)"/>
        <circle r="45" fill="none" stroke="${gold}" stroke-width="3" stroke-dasharray="1 4.89" stroke-linecap="round"/>
        <circle r="40" fill="${paper}" stroke="${ink}" stroke-width="2"/>
        <g fill="${ink}" transform="translate(0 -24)">${symbol}</g>
        <text y="10" text-anchor="middle" fill="${ink}" font-family="Georgia,serif" font-size="${[0, 39, 35, 30, 25, 23][text.length] || Math.min(21, 115 / text.length)}" font-weight="bold">${text}</text>
        ${[-1, 1].map((sign) => `<g transform="scale(${sign} 1)" fill="${ink}"><path d="M3 29Q20 26 29 14Q24 26 3 30"/><path d="M9 28Q7 19 4 20Q1 24 9 28M17 25Q16 16 12 17Q10 21 17 25M23 22Q26 15 23 14Q19 16 23 22M13 28Q21 35 24 28Q21 24 13 28"/></g>`).join("")}
      </g></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  function gallery() {
    const value = counts()[selected],
      { goals } = tracks[selected];
    const n = earned()[selected],
      next = goals[n];
    return `<div class="row"><h2>Milestones</h2><button class="link" data-action="share" ${data.records.length ? "" : "disabled"}>${icon("share")}Share stats</button></div>
    <div class="tracks">${tracks.map(({ label }, i) => `<button data-action="category" data-index="${i}" aria-pressed="${i === selected}">${label}</button>`).join("")}</div>
    <section class="progress"><div class="row"><strong>${format(value)} ${caption(selected, value)}</strong><span>${n} of ${goals.length} earned</span></div>
      <div class="bar"><i style="width:${next ? (100 * value) / next : 100}%"></i></div>
      <p>${next ? `Next badge at ${format(next)} · ${format(next - value)} to go` : "You’ve earned every badge in this set!"}</p></section>
    <div class="medals">${goals
      .map(
        (
          goal,
          i,
        ) => `<button data-action="medal" data-index="${i}" aria-label="${format(goal)} ${caption(selected, goal)}, ${i < n ? "earned, preview and share" : "locked"}">
      <img alt="" src="${emblem(selected, i, goal, i >= n)}">
      <span>${i < n ? icon("check") + "Earned" : format(goal) + " goal"}</span></button>`,
      )
      .join("")}</div>`;
  }
  function category(i) {
    selected = i;
    render();
    main.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }
  function medal(i) {
    const goal = tracks[selected].goals[i],
      value = counts()[selected];
    const label = caption(selected, goal);
    if (value < goal) {
      modal(
        "Badge goal",
        `<div class="goal"><img alt="" src="${emblem(selected, i, goal, true)}"><h3>${format(goal)} ${label}</h3><p>${format(value)} of ${format(goal)} so far</p>
       <p class="hint">${["Every baby across all workplaces counts toward this badge.", "Each set of twins counts as one pair. Use Add twins or mark existing pairs in Edit counts.", "Each calendar month with at least one baby counts once across all workplaces. Months needn’t be consecutive."][selected]}</p></div>`,
      );
      return;
    }
    showCard("Badge earned", () => ({
      value: goal,
      label,
      track: selected,
      index: i,
      heading: "Milestone reached",
      detail: "",
      text: `I reached a milestone of ${format(goal)} ${label}!`,
    }));
  }
  function stats(filter) {
    const scope = filter || { place: "all", year: 0, month: 0 };
    const c = totals(recordsFor(scope));
    const when = scope.month
      ? months[scope.month - 1] +
        (scope.year ? " " + scope.year : " · All years")
      : scope.year
        ? String(scope.year)
        : "All time";
    const heading = when + (scope.place === "all" ? "" : " · One workplace");
    const choices = [
      ["Total only", c.total, caption(0, c.total)],
      [
        "Girls and boys",
        c.total,
        caption(0, c.total),
        `${format(c.girls)} ${c.girls === 1 ? "girl" : "girls"} · ${format(c.boys)} ${c.boys === 1 ? "boy" : "boys"}`,
      ],
      ["Twin pairs", c.pairs, caption(1, c.pairs)],
      ["Girls only", c.girls, c.girls === 1 ? "girl" : "girls"],
      ["Boys only", c.boys, c.boys === 1 ? "boy" : "boys"],
    ];
    showCard(
      "Share stats",
      (i) => {
        const [, value, label, detail = ""] = choices[i];
        return {
          value,
          label,
          detail,
          heading,
          track: i === 2 ? 1 : 0,
          index: [2, 2, 1, 0, 4][i],
          text: `${heading} · ${format(value)} ${label}${detail ? " · " + detail : ""}`,
        };
      },
      choices.map(([label]) => label),
    );
  }

  async function drawCard(canvas, card) {
    const { value, track, index, label, heading, detail } = card;
    const img = new Image();
    img.src = emblem(track, index, value);
    await Promise.all([img.decode(), document.fonts.ready]);
    const ctx = canvas.getContext("2d");
    const [ink, mid, paper] = colors[index];
    ctx.textAlign = "center";
    ctx.fillStyle = "#fffbf5";
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.roundRect(32, 32, 1016, 1016, 90);
    ctx.fill();
    ctx.strokeStyle = mid;
    ctx.lineWidth = 3;
    ctx.stroke();
    function line(text, y, font, color = ink) {
      ctx.fillStyle = color;
      ctx.font = font;
      ctx.fillText(text, 540, y, 934);
    }
    for (const [x, y, r] of [
      [175, 325, 28],
      [260, 564, 14],
      [885, 470, 29],
      [820, 237, 16],
      [155, 498, 10],
      [918, 280, 9],
    ]) {
      ctx.fillStyle = mid;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.5);
      for (const sign of [1, -1]) {
        ctx.quadraticCurveTo(x, y, x + r * sign, y);
        ctx.quadraticCurveTo(x, y, x, y + r * sign * 1.5);
      }
      ctx.fill();
    }
    line(heading, 148, "650 50px DM, sans-serif");
    ctx.drawImage(img, 310, 185, 460, 506);
    line(
      format(value) + " " + label,
      788,
      "600 82px Fraunces, Georgia, serif",
      "#392f42",
    );
    if (detail) line(detail, 868, "600 46px DM, sans-serif");
    line(
      "Little Tally" + (demo ? " · Demo data" : ""),
      967,
      "600 44px Fraunces, Georgia, serif",
    );
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }
  function showCard(title, make, choices) {
    modal(
      title,
      `<div class="share-panel">
      ${
        choices
          ? `<label>What to share<select name="metric">${options(
              choices.map((s, i) => [i, s]),
              0,
            )}</select></label>`
          : ""
      }
      <div class="card-preview"></div>
      <p class="hint">Workplace names are hidden. Check the details before sharing.</p>
      <button class="primary" type="button" id="send-card">${icon("share")}Share</button>
      <div class="pair"><button type="button" class="secondary" id="save-card">Save image</button><button type="button" class="secondary" id="copy-card">Copy text</button></div>
      <p role="status" class="hint"></p></div>`,
    );
    const preview = $(".card-preview"),
      select = $(".share-panel select"),
      send = $("#send-card"),
      save = $("#save-card"),
      copy = $("#copy-card"),
      status = $(".share-panel [role=status]");
    const name = "little-tally" + (demo ? "-demo" : "") + ".png";
    send.hidden = typeof navigator.share !== "function";
    let text, blob;
    async function refresh() {
      const card = make(Number(select?.value || 0));
      text = card.text + " — Little Tally" + (demo ? " (demo data)" : "");
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1080;
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", text);
      preview.replaceChildren(canvas);
      send.disabled = save.disabled = true;
      status.textContent = "";
      try {
        const image = await drawCard(canvas, card);
        if (!image) throw Error();
        if (!preview.contains(canvas)) return;
        blob = image;
        send.disabled = save.disabled = false;
      } catch {
        if (!preview.contains(canvas)) return;
        blob = null;
        preview.textContent = text;
        send.disabled = false;
        status.textContent = "Image unavailable. You can still share text.";
      }
    }
    if (select) select.onchange = refresh;
    refresh();
    save.onclick = () => {
      const a = document.createElement("a");
      a.download = name;
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    };
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = "Text copied.";
      } catch {
        status.textContent = "Select and copy this text: " + text;
      }
    };
    send.onclick = async () => {
      try {
        const files = blob && [new File([blob], name, { type: "image/png" })];
        await navigator.share(
          files && navigator.canShare?.({ files }) ? { files } : { text },
        );
      } catch (error) {
        if (error.name !== "AbortError")
          status.textContent =
            "Sharing unavailable. Save the image or copy the text.";
      }
    };
  }
  return { earned, notify, gallery, category, medal, stats };
})();
