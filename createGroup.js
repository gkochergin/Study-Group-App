// Saves a new study group to the database when CREATE is clicked.

const createButton = document.querySelector(".createButton");

createButton.addEventListener("click", async () => {

    // Get the selected class from the dropdown
    const dropdown = document.querySelector("#class-select");
    const selectedClass = dropdown.selectedOptions[0];

    // This is to make sure a class was selected
    if (!selectedClass || !selectedClass.value) {
        alert("Please select a class.");
        return;
    }

    // Collect the information for the group being made to be sent to the DB
    const group = {
        course_name: selectedClass.dataset.courseName,
        section_number: selectedClass.dataset.sectionNumber,
        meeting_times: document.querySelector(".meetingTimes").value.trim(),
        meeting_days: document.querySelector(".meetingDays").value.trim(),
        description: document.querySelector(".description2").value.trim(),
    };

    // Disable the button so a double-click doesn't create the group twice
    createButton.disabled = true;
    const { error } = await db.from("groups").insert(group);
    createButton.disabled = false;

    if (error) {
        alert("Could not create the group: " + error.message);
        return;
    }

    alert("Study group created!");
    document.querySelectorAll("input, textarea").forEach((box) => (box.value = ""));
});

// Populates the drop down menu for group creation file
async function loadClasses() {
    const dropdown = document.getElementById("class-select");

    const { data, error } = await db
        .from("classes")
        .select("id, course_name, section_number");

    if (error) {
        console.error("Error loading classes:", error);
        dropdown.innerHTML = '<option value="">Could not load classes</option>';
        return;
    }

    dropdown.innerHTML = '<option value="" disabled selected hidden>Select a class</option>';

    data.forEach(course => {
        const option = document.createElement("option");

        option.value = course.id;
        option.textContent = `${course.course_name} - Section ${course.section_number}`;

        option.dataset.courseName = course.course_name;
        option.dataset.sectionNumber = course.section_number;

        dropdown.appendChild(option);
    });
}

loadClasses();
