const db = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY),
  $ = (id) => document.getElementById(id);
let projects = [];
const keys = [
  "name",
  "hero_tag",
  "hero_title",
  "hero_intro",
  "about_title",
  "about_text",
  "experience",
  "project_count",
  "email",
  "instagram",
  "behance",
  "linkedin",
  "contact_text",
];
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function msg(t) {
  $("status").textContent = t;
}
function configReady() {
  return (
    !window.SUPABASE_URL.includes("PASTE_") &&
    !window.SUPABASE_ANON_KEY.includes("PASTE_")
  );
}
$("loginBtn").onclick = async () => {
  if (!configReady())
    return ($("loginMsg").textContent =
      "Add your Supabase URL and anon/publishable key in config.js first.");
  const { error } = await db.auth.signInWithPassword({
    email: $("loginEmail").value,
    password: $("loginPassword").value,
  });
  $("loginMsg").textContent = error ? error.message : "";
  if (!error) await start();
};
async function start() {
  const {
    data: { session },
  } = await db.auth.getSession();
  if (!session) return;
  $("login").hidden = true;
  $("dashboard").hidden = false;
  await refresh();
}
db.auth.onAuthStateChange((_event, session) => {
  if (!session) {
    $("login").hidden = false;
    $("dashboard").hidden = true;
  }
});
async function refresh() {
  const { data, error } = await db
    .from("portfolio_content")
    .select("data")
    .eq("id", 1)
    .single();
  if (error) {
    msg("Could not load profile: " + error.message);
    return;
  }
  const d = data.data || {};
  keys.forEach((k) => ($(k).value = d[k] || ""));
  $("services").value = (d.services || []).join("\n");
  $("skills").value = (d.skills || []).join("\n");
  $("testimonials").value = (d.testimonials || []).map((t) => [t.name || "", t.role || "", t.quote || ""].join(" | ")).join("\n");
  const { data: rows, error: pe } = await db
    .from("portfolio_projects")
    .select("*")
    .order("sort_order");
  if (pe) {
    msg(pe.message);
    return;
  }
  projects = rows || [];
  renderProjects();
}
$("saveProfile").onclick = async () => {
  const d = await currentData();
  keys.slice(0, 8).forEach((k) => (d[k] = $(k).value.trim()));
  if ($("profile_file").files[0])
    d.profile_image = await upload($("profile_file").files[0], "profile");
  await saveData(d);
};
async function currentData() {
  const { data } = await db
    .from("portfolio_content")
    .select("data")
    .eq("id", 1)
    .single();
  return data?.data || {};
}
async function saveData(d) {
  const { error } = await db
    .from("portfolio_content")
    .upsert({ id: 1, data: d });
  msg(
    error
      ? "Save failed: " + error.message
      : "Saved successfully. Public website updated.",
  );
}
$("saveServices").onclick = async () => {
  const d = await currentData();
  d.services = $("services")
    .value.split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  d.skills = $("skills")
    .value.split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  await saveData(d);
};
$("saveContact").onclick = async () => {
  const d = await currentData();
  ["email", "instagram", "behance", "linkedin", "contact_text"].forEach(
    (k) => (d[k] = $(k).value.trim()),
  );
  if ($("resume_file").files[0])
    d.resume_url = await upload($("resume_file").files[0], "resume");
  await saveData(d);
};
$("saveTestimonials").onclick = async () => {
  const d = await currentData();
  d.testimonials = $("testimonials").value.split("\n").map((line) => line.split("|").map((part) => part.trim())).filter((parts) => parts.length === 3 && parts.every(Boolean)).map(([name, role, quote]) => ({ name, role, quote }));
  await saveData(d);
};
async function upload(file, folder) {
  const ext = file.name.split(".").pop().toLowerCase(),
    path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage
    .from("portfolio-media")
    .upload(path, file, { upsert: false, contentType: file.type });
  if (error) throw error;
  const { data } = db.storage.from("portfolio-media").getPublicUrl(path);
  return data.publicUrl;
}
$("saveProject").onclick = async () => {
  try {
    const id = $("projectId").value,
      existing = id ? projects.find((p) => p.id === id) : null,
      files = [...$("p_image").files];
    let image_urls = existing ? projectImages(existing) : [];
    if (files.length)
      image_urls = [
        ...image_urls,
        ...(await Promise.all(files.map((file) => upload(file, "projects")))),
      ];
    if (!image_urls.length) throw Error("Choose at least one project image.");
    const payload = {
      title: $("p_title").value.trim(),
      category: $("p_category").value.trim(),
      description: $("p_description").value.trim(),
      image_url: image_urls[0],
      image_urls,
      published: true,
      sort_order: id ? (existing?.sort_order ?? 0) : projects.length,
    };
    if (!payload.title) throw Error("Enter a project title.");
    const result = id
      ? await db.from("portfolio_projects").update(payload).eq("id", id)
      : await db.from("portfolio_projects").insert(payload);
    if (result.error) throw result.error;
    clearProject();
    await refresh();
    msg("Project saved.");
  } catch (e) {
    msg(e.message);
  }
};
function projectImages(p) {
  return Array.isArray(p.image_urls) && p.image_urls.length
    ? p.image_urls
    : [p.image_url].filter(Boolean);
}
function renderProjects() {
  $("projectRows").innerHTML =
    projects
      .map(
        (p) =>
          `<div class="projectRow"><img src="${esc(projectImages(p)[0])}"><div><b>${esc(p.title)}</b><small>${esc(p.category || "")} · ${projectImages(p).length} image${projectImages(p).length === 1 ? "" : "s"}</small></div><button data-edit="${p.id}">Edit</button><button data-del="${p.id}" class="danger">Delete</button></div>`,
      )
      .join("") || '<p class="muted">No projects yet.</p>';
  document.querySelectorAll("[data-edit]").forEach(
    (b) =>
      (b.onclick = () => {
        const p = projects.find((x) => x.id === b.dataset.edit);
        $("projectId").value = p.id;
        $("p_title").value = p.title;
        $("p_category").value = p.category || "";
        $("p_description").value = p.description || "";
        $("existingProjectImages").innerHTML = projectImages(p)
          .map((url) => `<img src="${esc(url)}" alt="Existing project image">`)
          .join("");
        $("existingProjectImages").hidden = false;
        $("projectFormTitle").textContent = "Edit project";
        $("cancelEdit").hidden = false;
      }),
  );
  document.querySelectorAll("[data-del]").forEach(
    (b) =>
      (b.onclick = async () => {
        if (!confirm("Delete this project?")) return;
        const { error } = await db
          .from("portfolio_projects")
          .delete()
          .eq("id", b.dataset.del);
        if (error) msg(error.message);
        else {
          await refresh();
          msg("Project deleted.");
        }
      }),
  );
}
function clearProject() {
  $("projectId").value = "";
  ["p_title", "p_category", "p_description", "p_image"].forEach(
    (k) => ($(k).value = ""),
  );
  $("existingProjectImages").innerHTML = "";
  $("existingProjectImages").hidden = true;
  $("projectFormTitle").textContent = "Add a project";
  $("cancelEdit").hidden = true;
}
$("cancelEdit").onclick = clearProject;
document.querySelectorAll(".tab").forEach(
  (b) =>
    (b.onclick = () => {
      document
        .querySelectorAll(".tab")
        .forEach((x) => x.classList.toggle("active", x === b));
      document.querySelectorAll(".tabPanel").forEach((x) => (x.hidden = true));
      $(b.dataset.tab + "Panel").hidden = false;
    }),
);
$("logout").onclick = () => db.auth.signOut();
if (configReady()) start();
