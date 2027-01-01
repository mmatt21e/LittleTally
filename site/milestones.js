"use strict";
const milestones = (() => {
  const tracks = [
    {
      label: "Babies",
      unit: "baby",
      plural: "babies",
      goals: [1, 10, 25, 50, 100, 250, 500, 1000, 2500],
      hint: "Every baby across all workplaces counts toward this badge.",
    },
    {
      label: "Twins",
      unit: "twin pair",
      goals: [1, 5, 10, 25, 50, 100, 150, 200, 250],
    },
    {
      label: "Months",
      unit: "active month",
      goals: [1, 3, 6, 12, 24, 36, 60, 120, 240],
      hint: "Each calendar month with at least one baby counts once across all workplaces. Months needn’t be consecutive.",
    },
    {
      label: "Triplets",
      unit: "triplet set",
      goals: [1, 2, 3, 5, 10, 15, 20, 25, 50],
    },
    {
      label: "Quadruplets",
      unit: "quadruplet set",
      goals: [1, 2, 3, 4, 5, 6, 8, 10, 15],
    },
    {
      label: "Workplaces",
      unit: "workplace",
      goals: [1, 2, 3, 4, 5, 7, 10, 15, 20],
      hint: "Each workplace with at least one baby counted earns credit once. Empty workplaces don’t count.",
    },
  ];
  const format = (n) => n.toLocaleString("en-US");
  function caption(track, n) {
    const { unit, plural } = tracks[track];
    return n === 1 ? unit : plural || unit + "s";
  }
  function counts() {
    const { total, counts } = totals(data.records);
    return [
      total,
      counts[0],
      new Set(
        data.records
          .filter((r) => r.month !== null)
          .map((r) => r.year * 12 + r.month),
      ).size,
      counts[1],
      counts[2],
      new Set([
        ...data.records.filter((r) => r.place !== null).map((r) => r.place),
        ...(data.workplaceTotals || []).map((r) => r.place),
      ]).size,
    ];
  }
  function earned() {
    const values = counts();
    return tracks.map(
      ({ goals }, i) => goals.filter((n) => values[i] >= n).length,
    );
  }
  let selected = 0;
  function counterAdded(before, message) {
    const after = earned();
    const awards = [];
    // Prefer a multiple-birth badge when one delivery crosses several goals.
    for (const track of [4, 3, 1, 0, 5, 2]) {
      for (let i = after[track] - 1; i >= before[track]; i--) {
        const goal = tracks[track].goals[i];
        awards.push({
          track,
          art: badgeArt[track][i],
          target: format(goal) + " " + caption(track, goal),
        });
      }
    }
    if (!awards.length) return toast(message);
    const { track, art, target } = awards[0];
    selected = track;
    const label =
      awards.length === 1 ? "Badge earned!" : awards.length + " badges earned!";
    toast(
      message +
        " · " +
        label +
        " " +
        awards.map((a) => a.art.name + ", " + a.target).join(". "),
    );
    const reward = document.createElement("span");
    reward.className = "reward celebrate";
    reward.setAttribute("aria-hidden", "true"); // The polite tally toast announces every award.
    reward.innerHTML = `<span class="reward-art"><img alt="" src="${art.src}">
      ${[53, 67, 82, 97, 112, 127]
        .flatMap((angle) => [angle, -angle])
        .map((turn) => `<i style="--turn:${turn}deg"></i>`)
        .join("")}
      </span><span class="reward-copy"><b>${label}</b><strong>${esc(art.name)}</strong>
      <small>${target}</small></span>`;
    mountReward(reward);
    setTimeout(() => reward.remove(), 4600);
  }
  function mountReward(reward) {
    const hero = document.querySelector(".tally .hero");
    hero.querySelector(".reward")?.remove();
    hero.append(reward);
    document
      .querySelector('[data-action="Badges"] span')
      .classList.add("new-badge");
  }

  // Backgrounds for share previews and downloadable cards.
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
  function gallery() {
    const value = counts()[selected],
      { goals } = tracks[selected];
    const n = earned()[selected],
      next = goals[n];
    return `<div class="row"><h2>Milestones</h2><button class="link" data-action="share" ${data.records.length ? "" : "disabled"}>${icon("share")}Share stats</button></div>
    <div class="tracks">${tracks.map(({ label }, i) => `<button data-action="category" data-index="${i}" aria-pressed="${i === selected}">${label}</button>`).join("")}</div>
    <select id="collection" aria-label="Badge collection">${options(
      tracks.map(({ label }, i) => [i, label]),
      selected,
    )}</select>
    <section class="progress"><div class="row"><strong>${format(value)} ${caption(selected, value)}</strong><span>${n} of ${goals.length} earned</span></div>
      <div class="bar"><i style="width:${next ? (100 * value) / next : 100}%"></i></div>
      <p>${next ? `Next badge at ${format(next)} · ${format(next - value)} to go` : "You’ve earned every badge in this set!"}</p></section>
    <div class="medals">${goals
      .map((goal, i) => {
        const art = badgeArt[selected][i];
        return `<button data-action="medal" data-index="${i}" class="${i < n ? "earned" : "locked"}" aria-label="${format(goal)} ${caption(selected, goal)}, ${i < n ? "earned, preview and share" : "locked"}, ${esc(art.name)}">
      <img alt="" src="${art.src}"><small>${esc(art.name)}</small><span>${i < n ? icon("check") : icon("lock")}${format(goal)}</span></button>`;
      })
      .join("")}</div>`;
  }
  function category(i) {
    selected = i;
    render();
    const select = $("#collection");
    (select.offsetHeight
      ? select
      : main.querySelector('[aria-pressed="true"]')
    ).focus({ preventScroll: true });
  }
  function medal(i) {
    const goal = tracks[selected].goals[i],
      value = counts()[selected];
    const label = caption(selected, goal),
      art = badgeArt[selected][i];
    if (value < goal) {
      modal(
        art.name,
        `<div class="goal"><img alt="" src="${art.src}"><h3>${format(goal)} ${label}</h3><p>${format(value)} of ${format(goal)} so far</p>
      <p class="hint">${tracks[selected].hint || "Each set counts once. Use Add multiples or mark previously counted babies in Edit counts."}</p></div>`,
      );
      return;
    }
    showCard(art.name, () => ({
      value: goal,
      label,
      track: selected,
      index: i,
      heading: art.name,
      detail: "Labor & Delivery",
      text: `I reached a milestone of ${format(goal)} ${label}! · ${art.name}`,
    }));
  }
  function stats(filter) {
    const scope = filter || { place: "all", year: 0, month: 0 };
    const c = totals(recordsFor(scope));
    const when = scope.month
      ? months[scope.month - 1] +
        (scope.year ? " " + scope.year : " · All years")
      : scope.year === null
        ? "Year unknown"
        : scope.year
          ? String(scope.year)
          : "All time";
    const heading =
      when +
      (scope.place === "all"
        ? ""
        : scope.place === null
          ? data.workplaceTotals
            ? " · Workplace not linked"
            : " · No workplace"
          : " · One workplace");
    const choices = [
      ["Total only", c.total, caption(0, c.total)],
      [
        c.unspecified ? "Breakdown" : "Girls and boys",
        c.total,
        caption(0, c.total),
        c.unspecified
          ? countText(c)
          : `${format(c.girls)} ${c.girls === 1 ? "girl" : "girls"} · ${format(c.boys)} ${c.boys === 1 ? "boy" : "boys"}`,
      ],
      ["Twin pairs", c.counts[0], caption(1, c.counts[0])],
      ["Girls only", c.girls, c.girls === 1 ? "girl" : "girls"],
      ["Boys only", c.boys, c.boys === 1 ? "boy" : "boys"],
      ["Triplet sets", c.counts[1], caption(3, c.counts[1])],
      ["Quadruplet sets", c.counts[2], caption(4, c.counts[2])],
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
          track: [0, 0, 1, 0, 0, 3, 4][i],
          index: [1, 1, 0, 0, 0, 0, 0][i],
          text: `${heading} · ${format(value)} ${label}${detail ? " · " + detail : ""}`,
        };
      },
      choices.map(([label], i) =>
        c.unspecified && !choices[i][1] ? null : label,
      ),
    );
  }

  function fitText(ctx, text, size, maxWidth, font) {
    ctx.font = font(size);
    const width = ctx.measureText(text).width;
    if (width > maxWidth)
      ctx.font = font(Math.floor((size * maxWidth) / width));
  }
  function drawSticker(ctx, img, card, ink, paper) {
    // Build an opaque white contour around the illustration, leaving the corners clear.
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18;
      ctx.drawImage(
        img,
        150 + Math.cos(a) * 25,
        24 + Math.sin(a) * 25,
        780,
        780,
      );
    }
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(img, 150, 24, 780, 780);
    ctx.lineJoin = "round";
    ctx.lineWidth = 44;
    ctx.strokeStyle = "#fff";
    ctx.fillStyle = ink;
    fitText(
      ctx,
      card.heading,
      114,
      950,
      (n) => "750 " + n + "px Fraunces, Georgia, serif",
    );
    ctx.strokeText(card.heading, 540, 824);
    ctx.fillText(card.heading, 540, 824);
    const target =
      format(card.value) + " " + card.label + (demo ? " · Demo data" : "");
    fitText(ctx, target, 59, 880, (n) => "750 " + n + "px DM, sans-serif");
    const w = ctx.measureText(target).width + 100;
    ctx.beginPath();
    ctx.roundRect(540 - w / 2, 883, w, 114, 57);
    ctx.stroke();
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.fillStyle = "#392f42";
    ctx.fillText(target, 540, 961);
  }
  async function drawCard(canvas, card, sticker) {
    const { value, track, index, label, heading, detail } = card;
    const img = new Image();
    img.src = badgeArt[track][index].src;
    await Promise.all([img.decode(), document.fonts.ready]);
    const ctx = canvas.getContext("2d");
    const [ink, mid, paper] = colors[index];
    ctx.textAlign = "center";
    if (sticker) {
      drawSticker(ctx, img, card, ink, paper);
      return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    }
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
    ctx.drawImage(img, 282, 168, 516, 516);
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
              choices.flatMap((s, i) => (s ? [[i, s]] : [])),
              0,
            )}</select></label>`
          : `<div class="sticker-choice" role="group" aria-label="Image format">
            <button type="button" data-style="card" aria-pressed="true">Card</button>
            <button type="button" data-style="sticker" aria-pressed="false">Sticker</button>
          </div>`
      }
      <div class="card-preview"></div>
      <p class="hint">${choices ? "Workplace names are hidden. Small counts and dates could still identify someone." : "Only the badge and milestone are shared. Workplace names and dates stay private."}</p>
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
    let name;
    send.hidden = typeof navigator.share !== "function";
    let text,
      blob,
      sticker = false;
    const formats = dialog.querySelectorAll(".sticker-choice button");
    formats.forEach(
      (button) =>
        (button.onclick = () => {
          sticker = button.dataset.style === "sticker";
          formats.forEach((b) => b.setAttribute("aria-pressed", b === button));
          refresh();
        }),
    );
    async function refresh() {
      name =
        "little-tally" +
        (sticker ? "-sticker" : "") +
        (demo ? "-demo" : "") +
        ".png";
      save.textContent = sticker ? "Save sticker" : "Save image";
      preview.classList.toggle("transparent", sticker);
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
        const image = await drawCard(canvas, card, sticker);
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
  return { earned, counterAdded, mountReward, gallery, category, medal, stats };
})();
