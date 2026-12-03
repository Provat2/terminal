import { db } from "./firebase.js";
import {
  collection, addDoc, onSnapshot, query, orderBy, serverTimestamp,
  updateDoc, deleteDoc, doc, getDocs, where
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const statuses = ["Uploaded", "Run Downloaded", "Run command done", "Rework", "Signed off"];
const membersEl = document.querySelector("#memberTabs");
const rowsEl = document.querySelector("#taskRows");
const taskDialog = document.querySelector("#taskDialog");
const taskForm = document.querySelector("#taskForm");
const taskMember = document.querySelector("#taskMember");
const toast = document.querySelector("#toast");
let members = [];
let tasks = [];
let selectedMember = "all";

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2800);
}
function safeDate(value) {
  if (!value?.toDate) return "—";
  return value.toDate().toLocaleDateString();
}
function renderMembers() {
  membersEl.innerHTML = "";
  const all = document.createElement("button");
  all.className = `tab ${selectedMember === "all" ? "active" : ""}`;
  all.textContent = "All tasks";
  all.onclick = () => { selectedMember = "all"; renderMembers(); renderTasks(); };
  membersEl.append(all);
  members.forEach(member => {
    const button = document.createElement("button");
    button.className = `tab ${selectedMember === member.id ? "active" : ""}`;
    button.textContent = member.name;
    button.onclick = () => { selectedMember = member.id; renderMembers(); renderTasks(); };
    membersEl.append(button);
  });
  taskMember.innerHTML = "";
  members.forEach(member => {
    const option = document.createElement("option");
    option.value = member.id;
    option.textContent = member.name;
    taskMember.append(option);
  });
}
function renderTasks() {
  const visible = selectedMember === "all" ? tasks : tasks.filter(t => t.assignedToId === selectedMember);
  document.querySelector("#selectedMember").textContent =
    selectedMember === "all" ? "All tasks" : (members.find(m => m.id === selectedMember)?.name || "Member tasks");
  document.querySelector("#taskCount").textContent = `${visible.length} task${visible.length === 1 ? "" : "s"}`;
  rowsEl.innerHTML = "";
  if (!visible.length) {
    rowsEl.innerHTML = '<tr><td colspan="5" class="empty">No tasks here yet.</td></tr>';
    return;
  }
  visible.forEach(task => {
    const member = members.find(m => m.id === task.assignedToId);
    const tr = document.createElement("tr");
    const id = document.createElement("td"); id.className = "task-number"; id.textContent = task.taskId;
    const assigned = document.createElement("td"); assigned.textContent = member?.name || task.assignedToName || "Unknown";
    const statusCell = document.createElement("td");
    const status = document.createElement("button");
    status.className = `status status-${statuses.indexOf(task.status)}`;
    status.textContent = task.status;
    status.title = "Click to advance status";
    status.onclick = async () => {
      const next = statuses[(statuses.indexOf(task.status) + 1) % statuses.length];
      try { await updateDoc(doc(db, "tasks", task.id), { status: next }); }
      catch (error) { notify("Could not update status. Check Firestore rules."); console.error(error); }
    };
    statusCell.append(status);
    const created = document.createElement("td"); created.className = "muted"; created.textContent = safeDate(task.createdAt);
    const actionCell = document.createElement("td");
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.title = `Permanently delete task ${task.taskId}`;
    deleteButton.onclick = async () => {
      const confirmed = window.confirm(`Delete task ${task.taskId}? This will permanently remove it from Firestore.`);
      if (!confirmed) return;
      deleteButton.disabled = true;
      try {
        await deleteDoc(doc(db, "tasks", task.id));
        notify(`Task ${task.taskId} deleted.`);
      } catch (error) {
        deleteButton.disabled = false;
        notify("Could not delete task. Check Firestore rules.");
        console.error(error);
      }
    };
    actionCell.append(deleteButton);
    tr.append(id, assigned, statusCell, created, actionCell); rowsEl.append(tr);
  });
}
document.querySelector("#openAddTask").onclick = () => {
  if (!members.length) return notify("Add a member in the admin panel first.");
  document.querySelector("#taskMessage").textContent = "";
  taskDialog.showModal();
};
document.querySelectorAll("[data-close]").forEach(button => button.onclick = () => document.getElementById(button.dataset.close).close());
taskForm.addEventListener("submit", async event => {
  event.preventDefault();
  const taskId = document.querySelector("#taskId").value.trim();
  const assignedToId = taskMember.value;
  const member = members.find(m => m.id === assignedToId);
  const message = document.querySelector("#taskMessage");
  if (!/^\d{4}$/.test(taskId)) { message.textContent = "Task ID must contain exactly four digits."; return; }
  try {
    const duplicate = await getDocs(query(collection(db, "tasks"), where("taskId", "==", taskId)));
    if (!duplicate.empty) { message.textContent = "That task ID already exists. Choose another."; return; }
    await addDoc(collection(db, "tasks"), {
      taskId, assignedToId, assignedToName: member?.name || "",
      status: "Uploaded", createdAt: serverTimestamp()
    });
    taskForm.reset(); taskDialog.close(); notify(`Task ${taskId} created.`);
  } catch (error) {
    message.textContent = "Could not create task. Firestore may still be locked by its security rules.";
    console.error(error);
  }
});

onSnapshot(query(collection(db, "members"), orderBy("name")), snapshot => {
  members = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  renderMembers(); renderTasks();
}, error => { rowsEl.innerHTML = '<tr><td colspan="5" class="empty">Cannot read members. Check Firestore rules.</td></tr>'; console.error(error); });
onSnapshot(query(collection(db, "tasks"), orderBy("createdAt", "desc")), snapshot => {
  tasks = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  renderTasks();
}, error => { rowsEl.innerHTML = '<tr><td colspan="5" class="empty">Cannot read tasks. Check Firestore rules.</td></tr>'; console.error(error); });
