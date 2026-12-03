import { db } from "./firebase.js";
import {
  collection, addDoc, onSnapshot, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const form = document.querySelector("#memberForm");
const list = document.querySelector("#memberList");
const message = document.querySelector("#memberMessage");
const toast = document.querySelector("#toast");

function notify(text) {
  toast.textContent = text; toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2800);
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  const name = document.querySelector("#memberName").value.trim();
  const email = document.querySelector("#memberEmail").value.trim().toLowerCase();
  if (!name || !email) return;
  try {
    await addDoc(collection(db, "members"), {
      name, email, role: "member", createdAt: serverTimestamp()
    });
    form.reset(); message.textContent = ""; notify(`${name} added. Their tab will appear on the task board.`);
  } catch (error) {
    message.textContent = "Could not add member. Firestore may still be locked by its security rules.";
    console.error(error);
  }
});
onSnapshot(query(collection(db, "members"), orderBy("name")), snapshot => {
  list.innerHTML = "";
  if (snapshot.empty) { list.innerHTML = '<p class="empty">No members added yet.</p>'; return; }
  snapshot.forEach(item => {
    const data = item.data();
    const row = document.createElement("div"); row.className = "member-row";
    const initials = document.createElement("span"); initials.className = "avatar";
    initials.textContent = (data.name || "?").slice(0, 1).toUpperCase();
    const details = document.createElement("div"); details.className = "member-details";
    const name = document.createElement("strong"); name.textContent = data.name || "Unnamed";
    const email = document.createElement("span"); email.textContent = data.email || "";
    details.append(name, email);
    const role = document.createElement("span"); role.className = "role"; role.textContent = data.role || "member";
    row.append(initials, details, role); list.append(row);
  });
}, error => { list.innerHTML = '<p class="empty">Cannot read members. Check Firestore rules.</p>'; console.error(error); });
