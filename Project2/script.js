// Firestone Key
const firebaseConfig = {
    apiKey: "AIzaSyA_pH0Ef4HtlAfecu1b7_bBcVMz9IWT_sw",
    authDomain: "task-d73a7.firebaseapp.com",
    projectId: "task-d73a7",
    storageBucket: "task-d73a7.firebasestorage.app",
    messagingSenderId: "437846626499",
    appId: "1:437846626499:web:50ec8e1cda3d2b9c9a1276",
    measurementId: "G-07Z6WERWTW"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Connect to Firestore
const db = firebase.firestore();

// Connect to Authentication
const auth = firebase.auth();

// sign in
const email = document.getElementById('email');
const password = document.getElementById('password');
const log = document.getElementById('log');
const message = document.getElementById('message');
if (log) {
    log.addEventListener('click', async () => {
        try {
            const cred = await auth.signInWithEmailAndPassword(
                email.value.trim(), password.value
            );
            window.location.href = "index.html";
        } catch (error) {
            message.textContent = "Invalid email or password";
            console.error(error);
        }
    });
}

// load assignments when signed in
if (document.getElementById("assignmentList")) {
    auth.onAuthStateChanged((user) => {
        if (user === null) {
            window.location.href = "login.html";
        } else {
            getAssignments(user.uid);
        }
    });
}

// today's date
const today = document.getElementById("today");
if (today) {
    today.textContent = new Date().toLocaleDateString();
}

// sign out
const logout = document.getElementById("logout");
if (logout) {
    logout.addEventListener("click", async () => {
        await auth.signOut();
        window.location.href = "login.html";
    });
}

// get assignments from firestore
async function getAssignments(uid) {
    const userDoc = await db.collection("Users").doc(uid).collection("Assignments").orderBy("dueDate", "asc").get();
    const assignmentList = document.getElementById("assignmentList");
    assignmentList.innerHTML = "";
    let total = 0;
    let pending = 0;
    let done = 0;
    userDoc.forEach((doc) => {
        const task = doc.data();
        total++;
        if (task.completed) {
            done++;
        } else {
            pending++;
        }
        const row = assignmentList.insertRow();
        row.insertCell().textContent = task.dueDate;
        row.insertCell().textContent = task.taskName;
        row.insertCell().textContent = task.className;
        row.insertCell().textContent = task.taskType;
        row.insertCell().textContent = task.completed ? "Completed" : "Pending";
        row.insertCell().innerHTML = `
            <button onclick="editAssignment('${doc.id}')">Edit</button>
            <button onclick="deleteAssignment('${doc.id}')">Delete</button>
            <button onclick="doneAssignment('${doc.id}')">Done</button>
        `;
    });
    document.getElementById("total").textContent = total;
    document.getElementById("pending").textContent = pending;
    document.getElementById("done").textContent = done;
}

// add assignment
const assignmentForm = document.getElementById("assignmentForm");
if (assignmentForm) {
    assignmentForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        try {
            const uid = auth.currentUser.uid;
            await db.collection("Users").doc(uid).collection("Assignments").add({
                taskName: document.getElementById("taskName").value.trim(),
                className: document.getElementById("className").value.trim(),
                dueDate: document.getElementById("dueDate").value,
                taskType: document.getElementById("taskType").value,
                completed: false
            });
            assignmentForm.reset();
            getAssignments(uid);
        } catch (error) {
            console.error(error);
        }
    });
}

// apply filter
const applyFilters = document.getElementById("applyFilters");
if (applyFilters) {
    applyFilters.addEventListener("click", () => {
        const search = document.getElementById("search").value.toLowerCase().trim();
        const filterClass = document.getElementById("filterClass").value.toLowerCase().trim();
        const filterDate = document.getElementById("filterDate").value;
        const filterType = document.getElementById("filterType").value;
        const assignmentList = document.getElementById("assignmentList");
        const rows = Array.from(assignmentList.rows);
        rows.reverse().forEach(row => {
            const date = row.cells[0].textContent;
            const name = row.cells[1].textContent.toLowerCase();
            const className = row.cells[2].textContent.toLowerCase();
            const type = row.cells[3].textContent;
            if (
                name.includes(search) &&
                className.includes(filterClass) &&
                (filterDate === "" || date === filterDate) &&
                (filterType === "" || type === filterType) &&
                (search || filterClass || filterDate || filterType)
            ) {
                row.style.backgroundColor = "lightgray";
                assignmentList.prepend(row);
            } else {
                row.style.backgroundColor = "";
            }
        });
    });
}

// clear filter
const clearFilters = document.getElementById("clearFilters");
if (clearFilters) {
    clearFilters.addEventListener("click", () => {
        document.getElementById("search").value = "";
        document.getElementById("filterClass").value = "";
        document.getElementById("filterDate").value = "";
        document.getElementById("filterType").value = "";
        getAssignments(auth.currentUser.uid);
    });
}

// remove assignment
async function deleteAssignment(id) {
    const uid = auth.currentUser.uid;
    if (confirm("Do you really want to delete this assignment?")) {
        await db.collection("Users").doc(uid).collection("Assignments").doc(id).delete();
        getAssignments(uid);
    }
}

// edit assignment
async function editAssignment(id) {
    const uid = auth.currentUser.uid;
    const assignment = db.collection("Users").doc(uid).collection("Assignments").doc(id);
    const doc = await assignment.get();
    const task = doc.data();

    const taskName = prompt("Edit Assignment Name:", task.taskName);
    const className = prompt("Edit Class Name:", task.className);
    const dueDate = prompt("Edit Due Date (YYYY-MM-DD):", task.dueDate);
    const taskType = prompt("Edit Assignment Type:", task.taskType);
    const status = prompt("Edit Status (Pending or Completed):", task.completed ? "Completed" : "Pending");

    if (!taskName?.trim() || !className?.trim() || !dueDate?.trim() || !taskType?.trim() || !status?.trim()) {
        alert("All fields must be filled.");
        return;
    }

    if (status.toLowerCase().trim() !== "pending" && status.toLowerCase().trim() !== "completed") {
        alert("Must be Pending or Completed.");
        return;
    }

    await assignment.update({
        taskName: taskName.trim(),
        className: className.trim(),
        dueDate: dueDate.trim(),
        taskType: taskType.trim(),
        completed: status.toLowerCase().trim() === "completed"
    });
    getAssignments(uid);
}

// done assignment
async function doneAssignment(id) {
    const uid = auth.currentUser.uid;
    await db.collection("Users").doc(uid).collection("Assignments").doc(id).update(
        { completed: true }
    );
    getAssignments(uid);
}