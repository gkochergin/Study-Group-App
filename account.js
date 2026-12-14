//Connecting JS to the HTML by finding elements in the HTML file and storing
//references to them in JS variables
const signupForm = document.querySelector("#signup-form");
const loginForm = document.querySelector("#login-form");
const authMessage = document.querySelector("#auth-message");

// Used to display messages to the user
function showAuthMessage(message) {
    authMessage.textContent = message;
}

function getErrorMessage(error) {
    if (error instanceof Error) {
        return error.message;
    }

    if (typeof error === "object" && error !== null && "message" in error) {
        return String(error.message);
    }

    return String(error);
}

// Goes back to the page that sent them here (e.g. a shared group link), or the homepage.
// Only plain pages on this site are allowed, so a link can't send people to an outside website.
function goAfterLogin() {
    // Gets the destination by reading information from the URL
    const next = new URLSearchParams(location.search).get("next");
    // Checking if the destination looks like a permitted page on the website
    const isSafePage = next && /^[\w-]+\.html(\?[\w=&-]*)?$/.test(next);
    
    if(isSafePage)
    {
        window.location.href = next;
    }
    else
    {
        window.location.href = "homepage.html";
    }

}

// JS is to listen for submissions of the sign up form through a event listener
// The code runs when the user submits the sign up form
signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    //Collecting information
    //Puts them in formData, a JS object that collects values from a form's inputs
    const formData = new FormData(signupForm);
    const name = formData.get("name").trim();
    const email = formData.get("email").trim();
    const password = formData.get("password");
    const submitButton = signupForm.querySelector('button[type="submit"]');

    // If the user does not input a name
    if (!name) {
        showAuthMessage("Please enter your name.");
        return;
    }

    // Disables the sign up button so users can't click it while the request processes
    submitButton.disabled = true;
    showAuthMessage("Creating your account...");

    // Handling possible errors that could come up
    try {
        const { data, error } = await db.auth.signUp({
            email,
            password,
            options: { data: { name } },
        });

        if (error) {
            showAuthMessage(`Could not create account: ${error.message}`);
        } else if (data.session) {
            // Signed in right away, so send them on (homepage, or the group link they came from).
            goAfterLogin();
        } else {
            showAuthMessage("Account created!");
            signupForm.reset();
        }
    } catch (error) {
        showAuthMessage(`Could not create account: ${getErrorMessage(error)}`);
    } finally {
        //Re-enabling button
        submitButton.disabled = false;
    }
});

//Waiting for the user to submit log in information so it can run
//same purpose as the block above
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const email = formData.get("email").trim();
    const password = formData.get("password");
    const submitButton = loginForm.querySelector('button[type="submit"]');

    submitButton.disabled = true;
    showAuthMessage("Logging in...");

    try {
        const { data, error } = await db.auth.signInWithPassword({ email, password });

        if (error) {
            showAuthMessage(`Could not log in: ${error.message}`);
        } else {
            // Logged in, so send them on (homepage, or the group link they came from).
            goAfterLogin();
        }
    } catch (error) {
        showAuthMessage(`Could not log in: ${getErrorMessage(error)}`);
    } finally {
        submitButton.disabled = false;
    }
});
