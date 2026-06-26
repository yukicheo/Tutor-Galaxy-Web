const toggle = document.querySelector("[data-menu-toggle]");
const nav = document.querySelector("[data-nav]");
const registrationForm = document.querySelector(".registration-form");
const registrationNote = document.querySelector("[data-form-note]");
const uploadForm = document.querySelector("[data-upload-form]");
const uploadStatus = document.querySelector("[data-upload-status]");
const studentLoginForm = document.querySelector("[data-student-login-form]");
const studentStatus = document.querySelector("[data-student-status]");
const studentMaterials = document.querySelector("[data-student-materials]");
const materialsList = document.querySelector("[data-materials-list]");
const materialTemplate = document.querySelector("[data-material-template]");
const courseFilter = document.querySelector("[data-course-filter]");
const storageKey = "tutor-galaxy-materials";

const readMaterials = () => {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || "[]");
  } catch {
    return [];
  }
};

const saveMaterials = (materials) => {
  localStorage.setItem(storageKey, JSON.stringify(materials));
};

const formatBytes = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => reject(new Error("The file could not be read.")));
    reader.readAsDataURL(file);
  });

const renderMaterials = () => {
  if (!materialsList || !materialTemplate) return;

  const selectedCourse = courseFilter?.value || "all";
  const materials = readMaterials()
    .filter((material) => selectedCourse === "all" || material.course === selectedCourse)
    .sort((a, b) => b.createdAt - a.createdAt);

  materialsList.replaceChildren();

  if (!materials.length) {
    const empty = document.createElement("p");
    empty.className = "empty-materials";
    empty.textContent = "No materials available yet. Upload a file from the admin panel.";
    materialsList.append(empty);
    return;
  }

  materials.forEach((material) => {
    const item = materialTemplate.content.firstElementChild.cloneNode(true);
    const title = item.querySelector("h4");
    const meta = item.querySelector("p");
    const download = item.querySelector(".download-link");
    const remove = item.querySelector(".delete-material");

    title.textContent = material.title;
    meta.textContent = `${material.course} | ${material.level} | ${material.fileName} | ${formatBytes(material.size)}`;
    download.href = material.dataUrl;
    download.download = material.fileName;
    remove.dataset.id = material.id;

    materialsList.append(item);
  });
};

toggle?.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("is-open");
  document.body.classList.toggle("menu-open", isOpen);
  toggle.setAttribute("aria-expanded", String(isOpen));
  toggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
});

nav?.addEventListener("click", (event) => {
  if (event.target instanceof HTMLAnchorElement) {
    nav.classList.remove("is-open");
    document.body.classList.remove("menu-open");
    toggle?.setAttribute("aria-expanded", "false");
    toggle?.setAttribute("aria-label", "Open navigation");
  }
});

registrationForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  registrationNote.textContent = "Thank you. Tutor Galaxy will contact you on WhatsApp within one working day.";
  registrationForm.reset();
});

studentLoginForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(studentLoginForm);
  const accessCode = String(formData.get("student-code")).trim().toUpperCase();

  if (accessCode !== "TG2026") {
    studentStatus.textContent = "Invalid demo access code. Please try TG2026.";
    return;
  }

  studentStatus.textContent = "Student portal unlocked. You can now download class materials.";
  studentMaterials.hidden = false;
  renderMaterials();
});

uploadForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(uploadForm);
  const file = formData.get("file");

  if (!(file instanceof File) || !file.size) {
    uploadStatus.textContent = "Choose a file before publishing.";
    return;
  }

  try {
    uploadStatus.textContent = "Uploading material...";

    const material = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      title: String(formData.get("title")).trim(),
      course: String(formData.get("course")),
      level: String(formData.get("level")),
      fileName: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
      createdAt: Date.now(),
      dataUrl: await fileToDataUrl(file),
    };

    saveMaterials([...readMaterials(), material]);
    uploadForm.reset();
    uploadStatus.textContent = `"${material.fileName}" is now available in the Tutor Galaxy student portal.`;
    renderMaterials();
  } catch (error) {
    uploadStatus.textContent = "Upload failed. Try a smaller file or clear old materials.";
  }
});

materialsList?.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const button = event.target.closest(".delete-material");
  if (!button) return;

  saveMaterials(readMaterials().filter((material) => material.id !== button.dataset.id));
  renderMaterials();
  if (uploadStatus) uploadStatus.textContent = "Material removed from the student portal.";
});

courseFilter?.addEventListener("change", renderMaterials);

renderMaterials();
