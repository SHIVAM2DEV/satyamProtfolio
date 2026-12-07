const client = supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY,
);
const fallback = {
  name: "SATYAM NISHAD",
  hero_tag: "GRAPHIC DESIGNER · VISUAL STORYTELLER",
  hero_title: "Ideas made impossible to ignore.",
  hero_intro:
    "I create thoughtful brand identities and visual experiences that help businesses stand out.",
  about_title: "Design with purpose.",
  about_text:
    "I’m Satyam Nishad, a graphic designer focused on creating clear, memorable visual stories.",
  experience: "3+",
  project_count: "50+",
  services: [
    "Brand Identity & Logo Design",
    "Social Media Creatives",
    "Packaging & Print Design",
    "Digital Ads & Campaigns",
  ],
  skills: ["Adobe Photoshop", "Adobe Illustrator", "AI Creative Tools"],
  email: "nishadsatyam212@gmail.com",
  contact_text: "Have an idea? Let’s talk.",
  projects: [],
};
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
async function load() {
  let d = { ...fallback };
  try {
    const { data, error } = await client
      .from("portfolio_content")
      .select("data")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw error;
    if (data?.data) d = { ...d, ...data.data };
    const { data: ps, error: pe } = await client
      .from("portfolio_projects")
      .select("*")
      .eq("published", true)
      .order("sort_order");
    if (pe) throw pe;
    d.projects = ps || [];
  } catch (e) {
    console.warn("Portfolio data not available yet:", e.message);
  }
  $("heroTag").textContent = d.hero_tag;
  $("heroTitle").innerHTML = esc(d.hero_title)
    .replace(/\n/g, "<br>")
    .replace(/(impossible to ignore\\.|purpose\\.)/gi, "<em>$1</em>");
  $("heroIntro").textContent = d.hero_intro;
  $("aboutTitle").textContent = d.about_title;
  $("aboutText").textContent = d.about_text;
  $("experience").textContent = d.experience;
  $("projectCount").textContent = d.project_count;
  $("contactText").textContent = d.contact_text;
  $("year").textContent = new Date().getFullYear();
  $("emailLink").href = "mailto:" + d.email;
  $("emailLink").textContent = (d.email || "Email me") + " ↗";
  if (d.profile_image) {
    $("profileImage").src = d.profile_image;
    $("profileImage").hidden = false;
  }
  if (d.resume_url) {
    $("cvLink").href = d.resume_url;
    $("cvLink").hidden = false;
  }
  $("projects").innerHTML =
    (d.projects || [])
      .map((p, index) => {
        const images = (
            Array.isArray(p.image_urls) && p.image_urls.length
              ? p.image_urls
              : [p.image_url]
          ).filter(Boolean),
          id = `project-carousel-${index}`;
        return `<article class="project"><div class="projectCarousel" id="${id}"><div class="carouselTrack">${images.map((url, i) => `<img src="${esc(url)}" alt="${esc(p.title)} — image ${i + 1}" loading="lazy">`).join("")}</div>${images.length > 1 ? `<button class="carouselButton previous" type="button" aria-label="Previous image">‹</button><button class="carouselButton next" type="button" aria-label="Next image">›</button><div class="carouselDots">${images.map((_, i) => `<button type="button" aria-label="Show image ${i + 1}" class="${i === 0 ? "active" : ""}"></button>`).join("")}</div>` : ""}</div><div><h3>${esc(p.title)}</h3><p>${esc(p.category || "")}</p><small>${esc(p.description || "")}</small></div></article>`;
      })
      .join("") || '<p class="muted">Selected projects will be added soon.</p>';
  document.querySelectorAll(".projectCarousel").forEach((carousel) => {
    const track = carousel.querySelector(".carouselTrack"),
      dots = [...carousel.querySelectorAll(".carouselDots button")];
    if (!track || dots.length < 2) return;
    let current = 0,
      timer;
    const show = (i) => {
      current = (i + dots.length) % dots.length;
      track.style.transform = `translateX(-${current * 100}%)`;
      dots.forEach((dot, n) => dot.classList.toggle("active", n === current));
    };
    carousel.querySelector(".previous").onclick = () => show(current - 1);
    carousel.querySelector(".next").onclick = () => show(current + 1);
    dots.forEach((dot, i) => (dot.onclick = () => show(i)));
    const start = () => (timer = setInterval(() => show(current + 1), 4500)),
      stop = () => clearInterval(timer);
    carousel.addEventListener("mouseenter", stop);
    carousel.addEventListener("mouseleave", start);
    carousel.addEventListener("focusin", stop);
    carousel.addEventListener("focusout", start);
    start();
  });
  $("serviceList").innerHTML = (d.services || [])
    .map(
      (s, i) =>
        `<div class="serviceRow"><span>0${i + 1}</span><b>${esc(s)}</b><span>↗</span></div>`,
    )
    .join("");
  $("skillList").innerHTML = (d.skills || [])
    .map((s) => `<span>${esc(s)}</span>`)
    .join("");
  $("socials").innerHTML = [
    ["Instagram", d.instagram],
    ["Behance", d.behance],
    ["LinkedIn", d.linkedin],
  ]
    .filter((x) => x[1])
    .map(
      (x) =>
        `<a href="${esc(x[1])}" target="_blank" rel="noopener">${x[0]} ↗</a>`,
    )
    .join("");
}
load();
