// Shared by homepage.js, profile.js and group.js: builds the grey box for one study group
// and the buttons that go on it.

// The unique link for one group, e.g. http://127.0.0.1:5500/group.html?id=1234-...
function groupLink(group) {
    return new URL("group.html?id=" + group.id, location.href).href;
}

// linkTitle = true makes the "CSCI 271 - Section 01" title a link to the group's own page
function makeGroupCard(group, linkTitle = false) {
    const card = document.createElement("div");
    card.className = "groupCard";

    const titleText = group.course_name + " - Section " + group.section_number;
    const title = addLine(card, "groupTitle", linkTitle ? "" : titleText, "h3");
    if (linkTitle) {
        const link = document.createElement("a");
        link.href = groupLink(group);
        link.textContent = titleText;
        title.appendChild(link);
    }

    const meeting = [group.meeting_days, group.meeting_times].filter(Boolean).join(" at ");
    if (meeting) {
        addLine(card, "groupMeeting", "Meets: " + meeting);
    }

    if (group.description) {
        addLine(card, "groupDescription", group.description);
    }

    return card;
}

// Holds the buttons at the bottom of a card so they sit side by side
function makeButtonRow(...buttons) {
    const row = document.createElement("div");
    row.className = "groupButtons";
    buttons.forEach((button) => row.appendChild(button));
    return row;
}

// "Copy link" button: copies the group's unique link so it can be pasted anywhere
function makeCopyLinkButton(group) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "groupButton";
    button.textContent = "Copy link";

    button.addEventListener("click", async () => {
        const url = groupLink(group);
        try {
            await navigator.clipboard.writeText(url);
            button.textContent = "Link copied!";
            setTimeout(() => { button.textContent = "Copy link"; }, 2000);
        } catch {
            // Clipboard isn't allowed here, so show the link for the user to copy by hand
            prompt("Copy this link:", url);
        }
    });

    return button;
}

// Join button. user is null when nobody is logged in; isMember = already joined this group.
function makeJoinControl(group, user, isMember) {
    if (!user) {
        // After logging in, account.js sends them back to the page they were on
        const link = document.createElement("a");
        link.className = "groupButton";
        link.href = "account.html?next=" + encodeURIComponent(currentPage());
        link.textContent = "Log in to join";
        return link;
    }

    const button = document.createElement("button");
    button.type = "button";
    button.className = "groupButton";

    if (isMember) {
        markJoined(button);
        return button;
    }

    button.textContent = "Join";
    button.addEventListener("click", async () => {
        button.disabled = true;
        button.textContent = "Joining...";

        const { error } = await db.from("group_members").insert({ group_id: group.id });

        if (error) {
            alert("Could not join this group: " + error.message);
            button.disabled = false;
            button.textContent = "Join";
            return;
        }

        markJoined(button);
    });
    return button;
}

function markJoined(button) {
    button.textContent = "Joined ✓";
    button.disabled = true;
}

// e.g. "group.html?id=1234-..." or "homepage.html"
function currentPage() {
    return location.pathname.split("/").pop() + location.search;
}

// Uses textContent so whatever a user typed is shown as plain text, never run as HTML
function addLine(parent, className, text, tag = "p") {
    const line = document.createElement(tag);
    line.className = className;
    line.textContent = text;
    parent.appendChild(line);
    return line;
}

// Logs out and runs whatever should happen next (reload, redirect, etc.)
async function logOut(afterLogOut) {
    await db.auth.signOut();
    afterLogOut();
}
