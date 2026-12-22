const $ = (s) => document.querySelector(s);
const form = $("form"),
  modal = $("dialog"),
  api = "/api/students";
let page = 1,
  id,
  version = 0;
async function request(path = "", method = "GET", data) {
  const res = await fetch(api + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok)
    throw Error((await res.json().catch(() => ({}))).error || "Хатои сервер");
  if (res.status !== 204) return res.json();
}
function edit(row = {}) {
  id = row.id;
  form.reset();
  $("h2").textContent = id ? "Таҳрири маълумот" : "Донишҷӯи нав";
  for (const input of form.elements) {
    if (!input.name) continue;
    if (input.type === "checkbox") input.checked = row.is_active ?? true;
    else input.value = row[input.name] ?? "";
  }
  modal.showModal();
}
async function load() {
  const token = ++version;
  try {
    const params = new URLSearchParams({
      page,
      search: $("#search").value,
      filter: $("#filter").value,
      sort: $("#sort").value,
    });
    const { rows, total, active } = await request("?" + params);
    if (token !== version) return;
    const pages = Math.max(1, Math.ceil(total / 5));
    if (page > pages) {
      page = pages;
      return load();
    }
    $("#stats").textContent =
      "Ҳамагӣ " +
      total +
      "   ·   Фаъол " +
      active +
      "   ·   Ғайрифаъол " +
      (total - active);
    $("#page").textContent = "Саҳифаи " + page + " аз " + pages;
    $("#prev").disabled = page === 1;
    $("#next").disabled = page === pages;
    const body = $("tbody");
    body.replaceChildren();
    if (!rows.length)
      body.insertRow().insertCell().textContent = "Донишҷӯ ёфт нашуд";
    for (const r of rows) {
      const tr = body.insertRow();
      tr.innerHTML =
        '<td><i></i><b></b></td><td></td><td></td><td></td><td><em></em></td><td><button>Таҳрир</button><button class="red">Нест кардан</button></td>';
      tr.querySelector("i").textContent = r.name[0] + r.surname[0];
      const full = r.name + " " + r.surname;
      tr.querySelector("b").textContent = full;
      tr.cells[1].textContent = r.age;
      tr.cells[2].textContent = r.city || "—";
      tr.cells[3].textContent = r.email || "—";
      const status = tr.querySelector("em");
      status.textContent = r.is_active ? "Фаъол" : "Ғайрифаъол";
      status.classList.toggle("on", r.is_active);
      tr.querySelector("button").onclick = () => edit(r);
      tr.querySelector(".red").onclick = async () => {
        if (confirm(full + "-ро нест мекунед?")) {
          try {
            await request("/" + r.id, "DELETE");
            await load();
          } catch (e) {
            alert(e.message);
          }
        }
      };
    }
  } catch (e) {
    $("#stats").textContent = e.message;
  }
}
function reset() {
  page = 1;
  load();
}
for (const el of document.querySelectorAll("aside > *")) el.oninput = reset;
$("#add").onclick = () => edit();
$("#cancel").onclick = () => modal.close();
$("#prev").onclick = () => {
  page--;
  load();
};
$("#next").onclick = () => {
  page++;
  load();
};
form.onsubmit = async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.age = Number(data.age);
  data.is_active = !!data.is_active;
  const save = form.querySelector(".blue");
  save.disabled = true;
  try {
    await request(id ? "/" + id : "", id ? "PUT" : "POST", data);
    modal.close();
    if (!id) {
      for (const el of document.querySelectorAll("aside > *")) el.value = "";
      reset();
    } else load();
  } catch (e) {
    alert(e.message);
  } finally {
    save.disabled = false;
  }
};
load();
