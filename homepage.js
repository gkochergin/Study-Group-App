// Shows every study group on the homepage, newest first.
// If someone is logged in, it also shows their name + profile link and lets them join groups.
// makeGroupCard, makeJoinControl, makeCopyLinkButton etc. come from groupCard.js.
const groupList = document.querySelector(".groupList");
const userBar = document.querySelector(".userBar");
const loginLink = document.querySelector(".loginLink");

let currentUser = null;           // null when nobody is logged in
let joinedGroupIds = new Set();   // ids of groups the logged-in user already joined

async function loadPage() {
    const { data: { session } } = await db.auth.getSession();
    currentUser = session ? session.user : null;

    if (currentUser) {
        showUserBar();
        await loadMyMemberships();
    }

    await loadGroups();
}

// Top-right "Hi, Name · Profile · Log out"
function showUserBar() {
    userBar.querySelector(".userName").textContent = currentUser.user_metadata?.name || currentUser.email;
    userBar.querySelector(".logOutButton").addEventListener("click", () => logOut(() => location.reload()));
    userBar.hidden = false;
    loginLink.hidden = true;
    document.querySelector(".joinWord").textContent = " or ";   // "create one or browse users"
}

async function loadMyMemberships() {
    const { data, error } = await db.from("group_members").select("group_id");
    if (!error) {
        joinedGroupIds = new Set(data.map((row) => row.group_id));
    }
}

async function loadGroups() {
    const { data: groups, error } = await db
        .from("groups")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        addLine(groupList, "groupMessage", "Could not load study groups: " + error.message);
        return;
    }

    if (groups.length === 0) {
        addLine(groupList, "groupMessage", "No study groups yet. Be the first to create one!");
        return;
    }

    groups.forEach((group) => {
        const card = makeGroupCard(group, true);
        card.appendChild(makeButtonRow(
            makeJoinControl(group, currentUser, joinedGroupIds.has(group.id)),
            makeCopyLinkButton(group)
        ));
        groupList.appendChild(card);
    });
}

loadPage();
