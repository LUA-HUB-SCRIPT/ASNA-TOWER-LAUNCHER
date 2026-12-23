
/* =========================================
   ASNA TOWER LAUNCHER
   JAVASCRIPT - LUAHUB
========================================= */

const CONFIG = {
    clientId: "ISI_CLIENT_ID_ROBLOX",
    redirectUri: window.location.origin + window.location.pathname,
    scopes: "openid profile"
};

// =========================================
// GAME DATABASE
// =========================================

const GAMES = [
    {
        name: "ASNA TOWER",
        id: "15963204401"
    },
    {
        name: "ASNA TOWER 2",
        id: "110529422047015"
    },
    {
        name: "ASNA TOWER 3",
        id: "75451438784747"
    },
    {
        name: "ASNA TOWER 4",
        id: "105989584342853"
    }
];

// =========================================
// ROBLOX GAME LAUNCHER
// =========================================

function playGame(id) {
    const game = GAMES.find(item => item.id === id);

    if (!game) {
        alert("Game tidak ditemukan!");
        return;
    }

    const appLink = `roblox://placeId=${id}`;
    const webLink = `https://www.roblox.com/games/${id}`;

    // Coba buka aplikasi Roblox
    window.location.href = appLink;

    // Link alternatif jika aplikasi tidak terbuka
    setTimeout(() => {
        const openWeb = confirm(
            `Jika Roblox tidak terbuka, tekan OK untuk membuka ${game.name} melalui browser.`
        );

        if (openWeb) {
            window.location.href = webLink;
        }
    }, 1800);
}

// =========================================
// SHARE GAME
// =========================================

async function shareGame(id) {
    const game = GAMES.find(item => item.id === id);

    if (!game) return;

    const url = `https://www.roblox.com/games/${id}`;

    const data = {
        title: game.name,
        text: `Yuk main ${game.name}!`,
        url: url
    };

    try {
        if (navigator.share) {
            await navigator.share(data);
        } else {
            await navigator.clipboard.writeText(url);
            alert("Link game berhasil disalin!");
        }
    } catch (error) {
        if (error.name !== "AbortError") {
            alert("Gagal membagikan link game.");
        }
    }
}

// =========================================
// SHARE ALL GAMES
// =========================================

async function shareAllGames() {
    const links = GAMES.map(game =>
        `${game.name}\nhttps://www.roblox.com/games/${game.id}`
    ).join("\n\n");

    try {
        if (navigator.share) {
            await navigator.share({
                title: "ASNA TOWER GAMES",
                text: "Ayo main semua game ASNA TOWER!\n\n" + links
            });
        } else {
            await navigator.clipboard.writeText(links);
            alert("Semua link game berhasil disalin!");
        }
    } catch (error) {
        if (error.name !== "AbortError") {
            alert("Tidak dapat membagikan game.");
        }
    }
}

// =========================================
// ROBLOX OAUTH - PKCE
// =========================================

function randomString(length = 64) {
    const chars =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

    const values = crypto.getRandomValues(
        new Uint8Array(length)
    );

    return Array.from(values)
        .map(value => chars[value % chars.length])
        .join("");
}

function base64url(buffer) {
    return btoa(
        String.fromCharCode(...new Uint8Array(buffer))
    )
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

async function createChallenge(verifier) {
    const data = new TextEncoder().encode(verifier);

    const hash = await crypto.subtle.digest(
        "SHA-256",
        data
    );

    return base64url(hash);
}

// =========================================
// CONNECT ROBLOX
// =========================================

async function connectRoblox() {
    if (CONFIG.clientId === "ISI_CLIENT_ID_ROBLOX") {
        alert(
            "OAuth Roblox belum dikonfigurasi. Isi Client ID dan daftarkan Redirect URL terlebih dahulu."
        );
        return;
    }

    try {
        const verifier = randomString(64);
        const challenge = await createChallenge(verifier);
        const state = randomString(32);

        sessionStorage.setItem(
            "asna_pkce_verifier",
            verifier
        );

        sessionStorage.setItem(
            "asna_oauth_state",
            state
        );

        const params = new URLSearchParams({
            client_id: CONFIG.clientId,
            redirect_uri: CONFIG.redirectUri,
            response_type: "code",
            scope: CONFIG.scopes,
            code_challenge: challenge,
            code_challenge_method: "S256",
            state: state
        });

        window.location.href =
            "https://apis.roblox.com/oauth/v1/authorize?" +
            params.toString();

    } catch (error) {
        console.error(error);
        alert("Gagal memulai koneksi Roblox.");
    }
}

// =========================================
// OAUTH CALLBACK
// =========================================

async function handleOAuthCallback() {
    const params = new URLSearchParams(
        window.location.search
    );

    const code = params.get("code");
    const returnedState = params.get("state");
    const error = params.get("error");

    if (error) {
        alert("Login Roblox dibatalkan atau gagal.");
        cleanURL();
        return;
    }

    if (!code) return;

    const savedState = sessionStorage.getItem(
        "asna_oauth_state"
    );

    const verifier = sessionStorage.getItem(
        "asna_pkce_verifier"
    );

    if (
        !savedState ||
        returnedState !== savedState ||
        !verifier
    ) {
        alert("Verifikasi login gagal. Silakan coba lagi.");
        cleanURL();
        return;
    }

    try {
        const body = new URLSearchParams({
            grant_type: "authorization_code",
            client_id: CONFIG.clientId,
            code: code,
            redirect_uri: CONFIG.redirectUri,
            code_verifier: verifier
        });

        const response = await fetch(
            "https://apis.roblox.com/oauth/v1/token",
            {
                method: "POST",
                headers: {
                    "Content-Type":
                        "application/x-www-form-urlencoded"
                },
                body: body
            }
        );

        if (!response.ok) {
            throw new Error("Token exchange gagal");
        }

        const tokens = await response.json();

        // Token hanya disimpan dalam sesi tab.
        // Tidak menyimpan password atau cookie Roblox.
        sessionStorage.setItem(
            "asna_access_token",
            tokens.access_token
        );

        if (tokens.refresh_token) {
            sessionStorage.setItem(
                "asna_refresh_token",
                tokens.refresh_token
            );
        }

        sessionStorage.setItem(
            "asna_token_expiry",
            String(Date.now() + tokens.expires_in * 1000)
        );

        await loadRobloxProfile();

        alert("Berhasil terhubung ke Roblox!");

    } catch (error) {
        console.error(error);
        alert(
            "Login belum berhasil. Periksa konfigurasi OAuth atau dukungan koneksi browser."
        );
    } finally {
        sessionStorage.removeItem("asna_pkce_verifier");
        sessionStorage.removeItem("asna_oauth_state");
        cleanURL();
    }
}

// =========================================
// ROBLOX PROFILE
// =========================================

async function loadRobloxProfile() {
    const token = sessionStorage.getItem(
        "asna_access_token"
    );

    if (!token) return;

    const response = await fetch(
        "https://apis.roblox.com/oauth/v1/userinfo",
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    if (!response.ok) {
        throw new Error("Profil Roblox tidak dapat diambil");
    }

    const user = await response.json();

    const status = document.getElementById(
        "accountStatus"
    );

    if (status) {
        status.textContent =
            `Terhubung: ${user.preferred_username || user.name}`;
    }

    const loginBtn = document.getElementById("loginBtn");
    const logoutBtn = document.getElementById("logoutBtn");

    if (loginBtn) loginBtn.hidden = true;
    if (logoutBtn) logoutBtn.hidden = false;
}

// =========================================
// LOGOUT
// =========================================

function logoutRoblox() {
    sessionStorage.removeItem("asna_access_token");
    sessionStorage.removeItem("asna_refresh_token");
    sessionStorage.removeItem("asna_token_expiry");

    const status = document.getElementById(
        "accountStatus"
    );

    if (status) {
        status.textContent =
            "Belum terhubung ke Roblox";
    }

    const loginBtn = document.getElementById("loginBtn");
    const logoutBtn = document.getElementById("logoutBtn");

    if (loginBtn) loginBtn.hidden = false;
    if (logoutBtn) logoutBtn.hidden = true;
}

// =========================================
// CLEAN URL
// =========================================

function cleanURL() {
    window.history.replaceState(
        {},
        document.title,
        window.location.pathname
    );
}

// =========================================
// INITIALIZATION
// =========================================

document.addEventListener("DOMContentLoaded", async () => {
    const loginBtn = document.getElementById("loginBtn");
    const logoutBtn = document.getElementById("logoutBtn");

    if (loginBtn) {
        loginBtn.addEventListener(
            "click",
            connectRoblox
        );
    }

    if (logoutBtn) {
        logoutBtn.addEventListener(
            "click",
            logoutRoblox
        );
    }

    await handleOAuthCallback();

    if (sessionStorage.getItem("asna_access_token")) {
        try {
            await loadRobloxProfile();
        } catch (error) {
            logoutRoblox();
        }
    }
});

console.log(
    "ASNA TOWER LAUNCHER | LUAHUB READY"
);
