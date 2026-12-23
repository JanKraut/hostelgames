// The idea generator on "Gift ideas" (art/generator.astro): a random idea from the chosen rooms, all of them without a choice.
import { pickOther } from "./lib.js";

const root = document.getElementById("generator");
if (root) {
  const rooms = JSON.parse(document.getElementById("generator-data").textContent);
  const boxes = [...root.querySelectorAll('input[type="checkbox"]')];
  const idea = root.querySelector(".gen-idea");
  const room = root.querySelector(".gen-room");
  let last = null;

  const next = () => {
    const chosen = boxes.filter((box) => box.checked).map((box) => box.value);
    const pool = rooms.filter((r) => !chosen.length || chosen.includes(r.id)).flatMap((r) => r.list.map((text) => ({ room: r.name, text })));
    last = pickOther(pool, pool.find((item) => item.text === last?.text));
    room.textContent = last.room;
    idea.textContent = last.text;
  };
  root.querySelector(".gm-btn").addEventListener("click", next);
  boxes.forEach((box) => box.addEventListener("change", next));
  next();
}
