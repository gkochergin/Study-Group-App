// One study group's page, opened from a shared link like group.html?id=1234-...
// makeGroupCard, makeJoinControl, makeCopyLinkButton etc. come from groupCard.js.
const groupList = document.querySelector(".groupList");
const headerLinks = document.querySelector(".headerLinks");

async function loadGroupPage() {
    const { data: { session } } = await db.auth.getSession();
    const user = session ? session.user : null;
    showHeaderLinks(user);

    const groupId = new URLSearchParams(location.search).get("id");
    if (!groupId) {
        showNotFound();
        return;
    }

    // A badly typed id comes back as an error, a correct-looking id that doesn't exist comes back as null.
    // Either way the link is wrong.
    const { data: group, error } = await db
        .from("groups")
        .select("*")
        .eq("id", groupId)
        .maybeSingle();

    if (error || !group) {
        showNotFound();
        return;
    }

    document.title = "StudyCircle - " + group.course_name + " Section " + group.section_number;

    let isMember = false;
    if (user) {
        const { data: membership } = await db
            .from("group_members")
            .select("group_id")
            .eq("group_id", group.id)
            .maybeSingle();
        isMember = Boolean(membership);
    }

    const card = makeGroupCard(group);
    card.appendChild(makeButtonRow(makeJoinControl(group, user, isMember), makeCopyLinkButton(group)));
    groupList.appendChild(card);
}

// "Profile · Log out" when logged in, "Log in" when not
function showHeaderLinks(user) {
    if (user) {
        const profile = document.createElement("a");
        profile.href = "profile.html";
        profile.textContent = "Profile";

        const logOutButton = document.createElement("button");
        logOutButton.type = "button";
        logOutButton.className = "logOutButton";
        logOutButton.textContent = "Log out";
        logOutButton.addEventListener("click", () => logOut(() => location.reload()));

        headerLinks.append(profile, logOutButton);
    } else {
        const login = document.createElement("a");
        login.href = "account.html?next=" + encodeURIComponent(currentPage());
        login.textContent = "Log in";
        headerLinks.append(login);
    }
}

function showNotFound() {
    const message = addLine(groupList, "groupMessage", "This study group doesn't exist (the link may be wrong). ");
    const link = document.createElement("a");
    link.href = "homepage.html";
    link.textContent = "See all study groups.";
    message.appendChild(link);
}

loadGroupPage();
