// "Ask my CV": a scripted demo. No network calls and no model.
{
  const $ = (id) => document.getElementById(id);
  const tags = (list) => `<ul class="tags">${list.map((t) => `<li>${t}</li>`).join("")}</ul>`;

  // Timeline bars run from January 2018 to December 2026.
  const START = 2018, END = 2027;
  const pct = (year) => ((year - START) / (END - START)) * 100;
  const bar = ([name, from, to]) =>
    `<li><span>${name}</span><i style="--l:${pct(from)}%;--r:${100 - pct(to)}%"></i></li>`;
  const timeline = `<ul class="time">${[
    ["JPMorgan", 2023.25, END], ["Babylon", 2020.6, 2023.25], ["Sysdoc", 2018.1, 2020.6],
  ].map(bar).join("")}<li class="axis"><span></span><span><span>2018</span><span>Now</span></span></li></ul>`;

  const items = [
    { q: $("q").textContent, topic: "current_role", a: $("a").textContent, extra: $("extra").innerHTML },
    { q: "Where have you worked?", topic: "experience", a: "Three places since moving into software. I started at Sysdoc building enterprise web apps, joined Babylon Health to work on AI for clinicians, and have been at JPMorgan Chase since 2023.", extra: timeline },
    { q: "Which AI tools do you use?", topic: "ai_skills", a: "I build with the Anthropic and OpenAI APIs, mostly on chat and research tools that stream responses and call tools. Day to day I also code with Claude Code, Cursor and Copilot.", extra: tags(["Anthropic API", "OpenAI API", "Agents", "Agent skills", "Prompt engineering"]) },
    { q: "Any awards?", topic: "awards", a: "Two. The AI tools I lead at JPMorgan won Best Use of Artificial Intelligence/Machine Learning at the UK Banking Tech Awards 2024. The Sysdoc website I led won Gold for Best Website at the UK Digital Experience Awards 2019.", extra: "" },
  ];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let timer;

  const ask = (i) => {
    const { q, topic, a, extra } = items[i];
    clearInterval(timer);
    [...$("qs").children].forEach((b, n) => b.setAttribute("aria-pressed", n === i));
    $("q").textContent = q;
    $("args").textContent = `{ "topic": "${topic}" }`;
    const finish = () => {
      clearInterval(timer);
      $("a").textContent = a;
      $("extra").innerHTML = extra;
      $("log").removeAttribute("aria-busy");
    };
    if (calm.matches) return finish();

    // Hold screen reader announcements until the whole answer has arrived.
    $("log").setAttribute("aria-busy", "true");
    $("a").textContent = $("extra").innerHTML = "";
    const words = a.split(" ");
    let n = 0;
    timer = setInterval(() => {
      if (++n >= words.length) return finish();
      $("a").textContent = words.slice(0, n).join(" ");
    }, 38);
  };

  items.forEach(({ q }, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = q;
    b.setAttribute("aria-pressed", i === 0);
    b.onclick = () => ask(i);
    $("qs").append(b);
  });
}

// Hero background: a grid of squares that swell and brighten as a slow signal passes through.
{
  const canvas = document.getElementById("field");
  const ctx = canvas.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const GAP = 20;
  let w = 0, h = 0, visible = true, last = 0, frame = 0;

  const draw = (t) => {
    ctx.clearRect(0, 0, w, h);
    const wide = w > 900;
    for (let y = GAP / 2; y < h; y += GAP) {
      for (let x = GAP / 2; x < w; x += GAP) {
        const u = x / 210, v = y / 150;
        const wave = Math.sin(u + Math.sin(v * 0.9 + t * 0.35) * 1.5 - t * 0.5) + Math.sin(v * 1.3 - u * 0.6 + t * 0.3);
        const level = Math.max(0, wave / 2);
        // Stay faint behind the headline so the text is easy to read.
        const fade = wide ? Math.min(1, Math.max(0.1, (x / w - 0.3) * 2.2)) : 0.1 + 0.5 * Math.max(0, y / h - 0.35);
        const size = 1.5 + level * 9;
        ctx.globalAlpha = (0.14 + level * 0.76) * fade;
        ctx.fillStyle = level > 0.72 ? "#d6ecff" : level > 0.38 ? "#6cc0ff" : "#6f8dff";
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
    }
  };

  const loop = (ms) => {
    frame = 0;
    if (ms - last > 32) { last = ms; draw(ms / 1000); }
    start();
  };
  const start = () => { if (!frame && visible && !calm.matches) frame = requestAnimationFrame(loop); };

  const resize = new ResizeObserver(() => {
    const scale = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * scale; canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw(last / 1000);
  });
  resize.observe(canvas);

  // Only animate while the hero is on screen.
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); });
  seen.observe(canvas);
  calm.addEventListener("change", start);
}

// GitHub counter: the year fills in day by day, and the number is the running total.
{
  const $ = (id) => document.getElementById(id);
  const LIVE = "https://raw.githubusercontent.com/benrout/benrout.github.io/stats/stats.json"; // Refreshed hourly.
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const format = new Intl.NumberFormat("en-GB");

  const load = async (url) => {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) throw new Error(response.status);
    const data = await response.json();
    if (!Number.isInteger(data.total) || !data.counts.every(Number.isInteger)) throw new Error("Unexpected data");
    return data;
  };

  const ago = (iso) => {
    const minutes = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
    if (minutes < 2) return "Updated just now";
    if (minutes < 60) return `Updated ${minutes} minutes ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `Updated ${hours} hour${hours > 1 ? "s" : ""} ago`;
    return `Updated ${new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`;
  };

  const draw = ({ total, start, counts, updated }) => {
    const first = new Date(`${start}T00:00:00Z`);
    const offset = first.getUTCDay();
    const weeks = Math.ceil((offset + counts.length) / 7);
    $("days").setAttribute("viewBox", `0 0 ${weeks * 10} 70`);
    const squares = counts.map((count, i) => {
      const square = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      const at = offset + i;
      square.setAttribute("x", Math.floor(at / 7) * 10 + 0.75);
      square.setAttribute("y", (at % 7) * 10 + 0.75);
      square.setAttribute("width", 8.5);
      square.setAttribute("height", 8.5);
      square.setAttribute("rx", 1.2);
      const level = Math.min(1, Math.sqrt(count / 20)); // Busy days don't drown out ordinary ones.
      square.style.setProperty("--s", 0.5 + level / 2);
      square.style.setProperty("--c", level > 0.72 ? "#d6ecff" : level > 0.38 ? "#6cc0ff" : "#5f7dff");
      const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      const day = new Date(first.getTime() + i * 864e5);
      title.textContent = `${count} on ${day.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}`;
      square.append(title);
      return square;
    });
    $("days").replaceChildren(...squares);
    $("count-text").textContent = format.format(total);
    $("fresh").textContent = ago(updated);

    let shown = 0, sum = 0;
    const show = (until) => {
      for (; shown < until; shown++) {
        sum += counts[shown];
        if (counts[shown]) squares[shown].classList.add("on");
      }
      $("count").textContent = format.format(shown === counts.length ? total : sum);
    };
    if (calm.matches) return show(counts.length);

    show(0);
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      const began = performance.now();
      const step = (now) => {
        const part = Math.min(1, Math.max(0, now - began) / 2400);
        // Slow down at the end, so the last stretch can be read.
        show(Math.round((1 - (1 - part) ** 2) * counts.length));
        if (part < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    seen.observe($("year"));
  };

  // If GitHub can't be reached, use the copy saved with the site. Without either, the page's own number stays.
  load(LIVE).catch(() => load("stats.json")).then(draw).catch(() => $("days").remove());
}
