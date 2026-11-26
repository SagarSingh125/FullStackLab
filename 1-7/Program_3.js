function addTask() {
    let input = document.getElementById("taskInput");
    let task = input.value.trim();

    if (task === "") {
        alert("Please enter a task");
        return;
    }

    let li = document.createElement("li");

    // Checkbox
    let checkbox = document.createElement("input");
    checkbox.type = "checkbox";

    // Task text
    let span = document.createElement("span");
    span.innerText = task;
    span.className = "task-text";

    // Mark task completed
    checkbox.onchange = function () {
        span.classList.toggle("completed");
    };

    // Move Up button (Light Blue)
    let upBtn = document.createElement("button");
    upBtn.innerHTML = "&#9650;";
    upBtn.className = "move-up";
    upBtn.title = "Move Up";

    upBtn.onclick = function () {
        let prev = li.previousElementSibling;
        if (prev) {
            li.parentNode.insertBefore(li, prev);
        }
    };

    // Move Down button (Light Pink)
    let downBtn = document.createElement("button");
    downBtn.innerHTML = "&#9660;";
    downBtn.className = "move-down";
    downBtn.title = "Move Down";

    downBtn.onclick = function () {
        let next = li.nextElementSibling;
        if (next) {
            li.parentNode.insertBefore(next, li);
        }
    };

    // Delete button
    let delBtn = document.createElement("button");
    delBtn.innerText = "Delete";
    delBtn.className = "delete";

    delBtn.onclick = function () {
        li.remove();
    };

    // Add all elements to list
    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(upBtn);
    li.appendChild(downBtn);
    li.appendChild(delBtn);

    document.getElementById("taskList").appendChild(li);

    input.value = "";
}

function resetList() {
    let taskList = document.getElementById("taskList");
    if (taskList.children.length === 0) {
        alert("The task list is already empty!");
        return;
    }
    if (confirm("Are you sure you want to clear all tasks?")) {
        taskList.innerHTML = "";
    }
}
function addTask() {
    let input = document.getElementById("taskInput");
    let task = input.value.trim();

    if (task === "") {
        alert("Please enter a task");
        return;
    }

    let li = document.createElement("li");

    // Checkbox
    let checkbox = document.createElement("input");
    checkbox.type = "checkbox";

    // Task text
    let span = document.createElement("span");
    span.innerText = task;
    span.className = "task-text";

    // Mark task completed
    checkbox.onchange = function () {
        span.classList.toggle("completed");
    };

    // Move Up button (Light Blue)
    let upBtn = document.createElement("button");
    upBtn.innerHTML = "&#9650;";
    upBtn.className = "move-up";
    upBtn.title = "Move Up";

    upBtn.onclick = function () {
        let prev = li.previousElementSibling;
        if (prev) {
            li.parentNode.insertBefore(li, prev);
        }
    };

    // Move Down button (Light Pink)
    let downBtn = document.createElement("button");
    downBtn.innerHTML = "&#9660;";
    downBtn.className = "move-down";
    downBtn.title = "Move Down";

    downBtn.onclick = function () {
        let next = li.nextElementSibling;
        if (next) {
            li.parentNode.insertBefore(next, li);
        }
    };

    // Delete button
    let delBtn = document.createElement("button");
    delBtn.innerText = "Delete";
    delBtn.className = "delete";

    delBtn.onclick = function () {
        li.remove();
    };

    // Add all elements to list
    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(upBtn);
    li.appendChild(downBtn);
    li.appendChild(delBtn);

    document.getElementById("taskList").appendChild(li);

    input.value = "";
}

function resetList() {
    let taskList = document.getElementById("taskList");
    if (taskList.children.length === 0) {
        alert("The task list is already empty!");
        return;
    }
    if (confirm("Are you sure you want to clear all tasks?")) {
        taskList.innerHTML = "";
    }
}
