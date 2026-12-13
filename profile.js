// Profile page: shows who is logged in and the study groups they joined.
// makeGroupCard, makeCopyLinkButton, addLine and logOut come from groupCard.js.
const groupList = document.querySelector(".groupList");

async function loadProfile() {
    const { data: { session } } = await db.auth.getSession();

    // Only logged-in users have a profile, so send everyone else to the login page
    if (!session) {
        window.location.href = "account.html";
        return;
    }

    const user = session.user;
    document.querySelector(".profileName").textContent = user.user_metadata?.name || "My Profile";
    document.querySelector(".profileEmail").textContent = user.email;
    document.querySelector(".logOutButton").addEventListener("click", () => {
        logOut(() => { window.location.href = "homepage.html"; });
    });

    await loadMyGroups();
}

async function loadMyGroups() {
    // groups(*) pulls in the full group row for each membership.
    // The database only returns this user's own memberships (see group_members in database/schema.sql).
    const { data: memberships, error } = await db
        .from("group_members")
        .select("joined_at, groups(*)")
        .order("joined_at", { ascending: false });

    if (error) {
        addLine(groupList, "groupMessage", "Could not load your groups: " + error.message);
        return;
    }

    if (memberships.length === 0) {
        showNoGroupsMessage();
        return;
    }

    memberships.forEach((membership) => {
        groupList.appendChild(makeMyGroupCard(membership.groups, membership.joined_at));
    });
}

function makeMyGroupCard(group, joinedAt) {
    const card = makeGroupCard(group, true);
    addLine(card, "groupJoined", "Joined " + new Date(joinedAt).toLocaleDateString());

    const leaveButton = document.createElement("button");
    leaveButton.className = "groupButton";
    leaveButton.textContent = "Leave group";
    leaveButton.addEventListener("click", async () => {
        if (!confirm("Leave " + group.course_name + " - Section " + group.section_number + "?")) {
            return;
        }

        leaveButton.disabled = true;
        const { error } = await db.from("group_members").delete().eq("group_id", group.id);

        if (error) {
            alert("Could not leave this group: " + error.message);
            leaveButton.disabled = false;
            return;
        }

        card.remove();
        if (groupList.children.length === 0) {
            showNoGroupsMessage();
        }
    });
    card.appendChild(makeButtonRow(makeCopyLinkButton(group), leaveButton));

    return card;
}

function showNoGroupsMessage() {
    const message = addLine(groupList, "groupMessage", "You haven't joined any groups yet. ");
    const link = document.createElement("a");
    link.href = "homepage.html";
    link.textContent = "Find one on the homepage.";
    message.appendChild(link);
}

loadProfile();
