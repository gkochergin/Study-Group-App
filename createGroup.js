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
    //Getting the dropdown from the HTML file
    const dropdown = document.getElementById("class-select");

    // Getting the classes and section numbers from the DB
    const { data, error } = await db
        // Tells DB which table to access
        .from("classes")
        // Tells DB which columns to retrieve
        .select("id, course_name, section_number");

    if (error) {
        console.error("Error loading classes:", error);
        dropdown.innerHTML = '<option value="">Could not load classes</option>';
        return;
    }

    // Default dropdown option that shows before the dropdown is clicked and a class is selected
    dropdown.innerHTML = '<option value="" disabled selected hidden>Select a class</option>';

    // Looping through every classes the DB returns so Js can create an option for each one
    data.forEach(course => {
        const option = document.createElement("option");

        option.value = course.id;
        option.textContent = `${course.course_name} - Section ${course.section_number}`;

        option.dataset.courseName = course.course_name;
        option.dataset.sectionNumber = course.section_number;

        // Adds the option to the dropdown menu
        dropdown.appendChild(option);
    });
}
// Calling the function so JS can execute everything inside it
loadClasses();
