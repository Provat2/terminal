import { db } from "./firebase.js";
import {
  collection, addDoc, onSnapshot, query, orderBy, serverTimestamp,
  updateDoc, deleteDoc, doc, getDocs, where, writeBatch
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const userStatuses = ["Task Claimed", "In Progress", "ZIP Uploaded", "Prompt Run"];
const adminStatuses = ["No Status", "Run Uploaded", "Submitted", "Approved", "HDM Approved", "Rework", "Signed Off"];
const membersEl = document.querySelector("#memberTabs");
const rowsEl = document.querySelector("#taskRows");
const taskDialog = document.querySelector("#taskDialog");
const taskForm = document.querySelector("#taskForm");
const toast = document.querySelector("#toast");
let members = [];
let tasks = [];
let selectedView = "all";

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2800);
}
function safeDate(value) {
  if (!value?.toDate) return "—";
  return value.toDate().toLocaleDateString();
}
function isUnassigned(task) {
  return !task.assignedToId && !task.assignedTo;
}
function memberName(task) {
  return members.find(m => m.id === task.assignedToId)?.name || task.assignedToName || task.assignedTo || "Unknown";
}
function renderMembers() {
  membersEl.innerHTML = "";
  const views = [{id:"all", name:"All Tasks"}, {id:"get", name:"Get Task"}, ...members.map(m => ({id:m.id,name:m.name}))];
  views.forEach(view => {
    const button = document.createElement("button");
    button.className = `tab ${selectedView === view.id ? "active" : ""}`;
    button.textContent = view.name;
    button.onclick = () => {
      selectedView = view.id;
      renderMembers();
      renderView();
    };
    membersEl.append(button);
  });
}
function makeEmptyRow(colspan, text) {
  const tr = document.createElement("tr");
  const td = document.createElement("td");
  td.colSpan = colspan;
  td.className = "empty";
  td.textContent = text;
  tr.append(td);
  return tr;
}
function statusClass(value) {
  return ({
    "Task Claimed":"user-claimed", "In Progress":"user-progress", "ZIP Uploaded":"user-zip", "Prompt Run":"user-prompt",
    "No Status":"admin-none", "Run Uploaded":"admin-run", "Submitted":"admin-submitted",
    "Approved":"admin-approved", "HDM Approved":"admin-hdm", "Rework":"admin-rework", "Signed Off":"admin-signed"
  })[value] || "admin-none";
}
function statusSelect(options, value, className, onChange) {
  const select = document.createElement("select");
  select.className = `status-select ${className} ${statusClass(value)}`;
  options.forEach(option => {
    const opt = document.createElement("option");
    opt.value = option;
    opt.textContent = option;
    select.append(opt);
  });
  select.value = options.includes(value) ? value : options[0];
  select.onchange = () => { select.className = `status-select ${className} ${statusClass(select.value)}`; onChange(select.value, select); };
  return select;
}
async function changeStatus(task, field, value, control) {
  if (field === "userStatus" && value === "Prompt Run" && (task.adminStatus || "No Status") === "No Status") {
    control.value = task.userStatus || "Task Claimed";
    notify("Prompt Run is available only after an Admin Status has been selected.");
    return;
  }
  if (field === "adminStatus" && value === "No Status" && task.userStatus === "Prompt Run") {
    control.value = task.adminStatus || "No Status";
    notify("Select a different User Status before setting Admin Status to No Status.");
    return;
  }
  try {
    await updateDoc(doc(db, "tasks", task.id), { [field]: value });
    notify(`${field === "userStatus" ? "User" : "Admin"} status updated.`);
  } catch (error) {
    notify("Could not update status. Check Firestore rules.");
    console.error(error);
  }
}
function renderTasks() {
  const visible = selectedView === "all" ? tasks.filter(t => !isUnassigned(t))
    : tasks.filter(t => t.assignedToId === selectedView || (!t.assignedToId && t.assignedTo === selectedView));
  document.querySelector("#selectedMember").textContent =
    selectedView === "all" ? "All tasks" : (members.find(m => m.id === selectedView)?.name || "Member tasks");
  document.querySelector("#taskCount").textContent = `${visible.length} task${visible.length === 1 ? "" : "s"}`;
  rowsEl.innerHTML = "";
  if (!visible.length) { rowsEl.append(makeEmptyRow(6, "No tasks here yet.")); return; }
  visible.forEach(task => {
    const tr = document.createElement("tr");
    const id = document.createElement("td"); id.className = "task-number"; id.textContent = task.taskId || "—";
    const assigned = document.createElement("td"); assigned.textContent = memberName(task);
    const userCell = document.createElement("td");
    const userStatus = statusSelect(userStatuses, task.userStatus || "Task Claimed", "user-status", (value, el) => changeStatus(task,"userStatus",value,el));
    userCell.append(userStatus);
    const adminCell = document.createElement("td");
    const adminStatus = statusSelect(adminStatuses, task.adminStatus || "No Status", "admin-status", (value, el) => changeStatus(task,"adminStatus",value,el));
    adminCell.append(adminStatus);
    const created = document.createElement("td"); created.className = "muted"; created.textContent = safeDate(task.createdAt);
    const action = document.createElement("td");
    const del = document.createElement("button"); del.className = "delete-button"; del.textContent = "Delete";
    del.onclick = async () => {
      if (!window.confirm(`Permanently delete task ${task.taskId}?`)) return;
      del.disabled = true;
      try { await deleteDoc(doc(db,"tasks",task.id)); notify(`Task ${task.taskId} deleted.`); }
      catch (error) { del.disabled = false; notify("Could not delete task. Check Firestore rules."); console.error(error); }
    };
    action.append(del);
    tr.append(id,assigned,userCell,adminCell,created,action);
    rowsEl.append(tr);
  });
}
function renderPoolTable(poolType, targetId, countId) {
  const pool = tasks.filter(t => isUnassigned(t) && (t.poolType || "new") === poolType);
  const body = document.querySelector(targetId);
  body.innerHTML = "";
  document.querySelector(countId).textContent = `${pool.length} available`;
  if (!pool.length) { body.append(makeEmptyRow(3, `No ${poolType === "new" ? "new" : "reused"} tasks available.`)); return; }
  pool.forEach(task => {
    const tr = document.createElement("tr");
    const id = document.createElement("td"); id.className = "task-number"; id.textContent = task.taskId || "—";
    const created = document.createElement("td"); created.className = "muted"; created.textContent = safeDate(task.createdAt);
    const action = document.createElement("td");
    const claim = document.createElement("button"); claim.className = "button primary"; claim.textContent = "Claim";
    claim.onclick = () => openClaimDialog(task);
    action.append(claim); tr.append(id,created,action); body.append(tr);
  });
}
function renderView() {
  const getView = selectedView === "get";
  document.querySelector("#getTaskView").classList.toggle("hidden", !getView);
  document.querySelector("#getTaskActions").classList.toggle("hidden", !getView);
  document.querySelector("#taskBoardView").classList.toggle("hidden", getView);
  if (getView) {
    renderPoolTable("new","#newTaskRows","#newTaskCount");
    renderPoolTable("reused","#reusedTaskRows","#reusedTaskCount");
  } else renderTasks();
}
function openClaimDialog(task) {
  if (!members.length) return notify("Add a member in the admin panel first.");
  document.querySelector("#claimTitle").textContent = `Assign task ${task.taskId}`;
  const container = document.querySelector("#claimMemberButtons");
  container.innerHTML = "";
  members.forEach(member => {
    const button = document.createElement("button");
    button.className = "button secondary member-choice";
    button.textContent = member.name;
    button.onclick = async () => {
      button.disabled = true;
      try {
        await updateDoc(doc(db,"tasks",task.id), {
          assignedToId: member.id,
          assignedToName: member.name,
          userStatus: "Task Claimed",
          adminStatus: task.adminStatus || "No Status"
        });
        document.querySelector("#claimDialog").close();
        selectedView = member.id;
        renderMembers();
        renderView();
        notify(`Task ${task.taskId} assigned to ${member.name}.`);
      } catch (error) {
        button.disabled = false;
        notify("Could not assign task. Check Firestore rules.");
        console.error(error);
      }
    };
    container.append(button);
  });
  document.querySelector("#claimDialog").showModal();
}

document.querySelector("#createTaskButton").onclick = () => {
  document.querySelector("#taskMessage").textContent = "";
  document.querySelector("#taskForm").reset();
  taskDialog.showModal();
};
document.querySelectorAll("[data-close]").forEach(button => button.onclick = () => document.getElementById(button.dataset.close).close());

taskForm.addEventListener("submit", async event => {
  event.preventDefault();
  const taskId = document.querySelector("#taskId").value.trim();
  const poolType = document.querySelector("#taskType").value;
  const message = document.querySelector("#taskMessage");
  if (!/^\d{4}$/.test(taskId)) { message.textContent = "Task ID must contain exactly four digits."; return; }
  try {
    const duplicate = await getDocs(query(collection(db,"tasks"),where("taskId","==",taskId)));
    if (poolType === "new" && !duplicate.empty) {
      message.textContent = "That task ID already exists. Choose another, or create it as Reused Task.";
      return;
    }
    const batch = writeBatch(db);
    if (poolType === "reused" && !duplicate.empty) {
      duplicate.docs.forEach(item => batch.delete(item.ref));
    }
    const newTaskRef = doc(collection(db,"tasks"));
    batch.set(newTaskRef, {
      taskId,
      poolType,
      assignedToId: null,
      assignedToName: "",
      userStatus: null,
      adminStatus: "No Status",
      createdAt: serverTimestamp()
    });
    await batch.commit();
    taskForm.reset(); taskDialog.close();
    selectedView = "get"; renderMembers(); renderView();
    notify(`${poolType === "new" ? "New" : "Reused"} task ${taskId} created.`);
  } catch (error) {
    message.textContent = "Could not create task. Check Firestore rules and try again.";
    console.error(error);
  }
});

onSnapshot(query(collection(db,"members"),orderBy("name")), snapshot => {
  members = snapshot.docs.map(d => ({id:d.id,...d.data()}));
  renderMembers(); renderView();
}, error => { rowsEl.innerHTML = ""; rowsEl.append(makeEmptyRow(6,"Cannot read members. Check Firestore rules.")); console.error(error); });
onSnapshot(query(collection(db,"tasks"),orderBy("createdAt","desc")), snapshot => {
  tasks = snapshot.docs.map(d => ({id:d.id,...d.data()}));
  renderView();
}, error => { rowsEl.innerHTML = ""; rowsEl.append(makeEmptyRow(6,"Cannot read tasks. Check Firestore rules.")); console.error(error); });
