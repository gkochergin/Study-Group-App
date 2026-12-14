// One study group's page, opened from a shared link like group.html?id=1234-...
// makeGroupCard, makeJoinControl, makeCopyLinkButton etc. come from groupCard.js.

// This lets the js file access the discussion area and post text box in group.html
const groupList = document.querySelector(".groupList");
const headerLinks = document.querySelector(".headerLinks");
const postsContainer = document.querySelector("#postsContainer");
const postContent = document.querySelector("#postContent");

// Loads the study group page
async function loadGroupPage() 
{
    //Checking if the user is logged in
    const { data: { session } } = await db.auth.getSession();
    let user;
    if(session)
    {
        user = session.user;
    }
    else
    {
        user = null;
    }

    showHeaderLinks(user);

    // Getting the group ID from the URL to know which group's board to pull up
    const groupId = new URLSearchParams(location.search).get("id");
    if (!groupId) 
    {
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

    if (error || !group) 
    {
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
            .eq("user_id", user.id)
            .maybeSingle();
        isMember = Boolean(membership);
    }

    // Creating the group card, join controls, and copy-link button
    const card = makeGroupCard(group);
    card.appendChild(makeButtonRow(makeJoinControl(group, user, isMember), makeCopyLinkButton(group)));
    groupList.appendChild(card);

    await loadPosts(group.id, user, isMember); // Load posts for the group being viewed at that time
    const submitPost = document.querySelector("#submitPost");

    submitPost.addEventListener("click", () => {
    if (!user) {
        alert("Please log in to create a post.");
        return;
    }

    if (!isMember) {
        alert("You must join this study group before posting.");
        return;
    }

    createPost(group.id, user.id, user, isMember);
    });
}
// A function to retrieve the current group's posts from the DB
async function loadPosts(groupId, user, isMember) 
{

    const { data: posts, error } = await db
        .from("posts")
        .select("*")
        .eq("group_id", groupId)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error loading posts:", error);
        return;
    }

    postsContainer.innerHTML = "";

    posts.forEach(post => {
        const postCard = document.createElement("div");
        postCard.className = "postCard";

        const postText = document.createElement("p");
        postText.className = "postContent";
        postText.textContent = post.content;

        const postDate = document.createElement("small");
        postDate.textContent = new Date(post.created_at).toLocaleString();

        //Adds post information to the post
        postCard.append(postDate, postText);

    // Comments area
    //This creates a container for the comments section of a post
    const commentsSection = document.createElement("div");
    commentsSection.className = "commentsSection";

    //"Show Comments" button
    const commentsButton = document.createElement("button");
    commentsButton.textContent = "Show Comments";

    const commentsContainer = document.createElement("div");

    const commentsList = document.createElement("div");
    commentsList.className = "commentsList";
    commentsList.style.display = "none";

    // Text box and reply button under posts
    const commentForm = document.createElement("div");
    commentForm.className = "commentForm";

    const commentInput = document.createElement("textarea");
    commentInput.placeholder = "Write a comment...";
    commentInput.rows = 2;

    const replyButton = document.createElement("button");
    replyButton.textContent = "Reply";
    replyButton.type = "button";

    commentForm.append(commentInput, replyButton);

    // Making the reply button work with an event listener set to wait for a click
    replyButton.addEventListener("click", async () => {
        const content = commentInput.value.trim();
    
        if (!content) {
            alert("Please write a comment first.");
            return;
        }
    
        if (!user) {
            alert("Please log in to comment.");
            return;
        }
    
        if (!isMember) {
            alert("You must join this group before commenting.");
            return;
        }
    
        await createComment(post.id, user.id, content, commentsContainer);
    
        commentInput.value = "";
    });

    // Whenever someone clicks the button, the function inside the parentheses runs
    commentsButton.addEventListener("click", async () => {
        if (commentsList.style.display === "none") {
            commentsList.style.display = "block";
            commentsButton.textContent = "Hide Comments";
            await loadComments(post.id, commentsContainer);
        } else {
            commentsList.style.display = "none";
            commentsButton.textContent = "Show Comments";
        }
    });

    //Establishing HTML hierarchy so each post gets its own
    //independent comment section
    commentsContainer.append(commentsList, commentForm);
    commentsSection.append(commentsButton, commentsContainer);
    postCard.appendChild(commentsSection);

    postsContainer.appendChild(postCard);
    });
}

// Saves a new post to the DB by retrieving the text from the textbox and
// putting it in the "posts" table in the DB
async function createPost(groupId, userId, user, isMember)
{

    const content = postContent.value.trim();

    // Don't allow empty posts
    if (!content) {
        alert("Please write something before posting.");
        return;
    }

    //Saving the post's group and user Id and the content of the post (the text)
    const { error } = await db
        .from("posts")
        .insert({
            group_id: groupId,
            user_id: userId,
            content: content
        });

    if (error) 
    {
        console.error("Error creating post:", error);
        alert("Couldn't create your post. Please try again.");
        return;
    }

    // Clear the textbox and reload posts
    postContent.value = "";
    await loadPosts(groupId, user, isMember);
}

// A function to retrieve comments from the DB for that post and display them
async function loadComments(postId, commentsContainer) 
{
    //DB query to actually get the comments
    const { data: comments, error } = await db
        .from("comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });

    if (error) 
    {
        console.error("Error loading comments:", error);
        return;
    }

    const commentsList = commentsContainer.querySelector(".commentsList");
    commentsList.innerHTML = "";

    //Looping through every comment retrieved frmo the DB
    //Each time it loops, the comment variable will represent a new comment
    comments.forEach(comment => {
        const commentBox = document.createElement("div");
        commentBox.className = "comment";

        const commentText = document.createElement("p");
        commentText.textContent = comment.content;

        const commentDate = document.createElement("small");
        commentDate.textContent = new Date(comment.created_at).toLocaleString();

        //Puts the date and comment text inside the comment box
        commentBox.append(commentDate, commentText);

        //Puts the comment box inside the comments container
        commentsList.appendChild(commentBox);
    });
}

// Saves a comment to the DB by getting its post and user Id and content of the post
//and putting it in the DB's "comments" table
async function createComment(postId, userId, content, commentsContainer)
{
    const { error } = await db
        .from("comments")
        .insert({
            post_id: postId,
            user_id: userId,
            content: content
        });

    if (error) {
        console.error("Error creating comment:", error);
        alert("Couldn't submit your comment. Please try again.");
        return;
    }

    // Reload comments to display the new comment
    await loadComments(postId, commentsContainer);
}

// "Profile · Log out" when logged in, "Log in" when not
function showHeaderLinks(user)
{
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
