import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";
import { ApiError } from "../src/utils/ApiErrors.js";
import { ApiResponse } from "../src/utils/ApiResponse.js";
import { User } from "../src/models/user.model.js";
import { app } from "../src/app.js";

process.env.ACCESS_TOKEN_SECRET = "test-access-secret";
process.env.ACCESS_TOKEN_EXPIRY = "1d";
process.env.REFRESH_TOKEN_SECRET = "test-refresh-secret";
process.env.REFRESH_TOKEN_EXPIRY = "10d";

const startTestServer = () =>
    new Promise((resolve) => {
        const server = http.createServer(app);
        server.listen(0, "127.0.0.1", () => {
            const { port } = server.address();
            resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
        });
    });

test("ApiError and ApiResponse construct structured payloads", () => {
    const err = new ApiError(400, "Validation failed", ["email"]);
    assert.equal(err.statusCode, 400);
    assert.equal(err.message, "Validation failed");
    assert.equal(err.success, false);
    assert.equal(err.data, null);
    assert.deepEqual(err.errors, ["email"]);

    const res = new ApiResponse(201, { id: 1 }, "Created");
    assert.equal(res.statusCode, 201);
    assert.equal(res.success, true);
    assert.deepEqual(res.data, { id: 1 });
});

test("User model generates valid access and refresh JWTs", () => {
    const user = new User({
        username: "ayushrai",
        email: "ayush@example.com",
        fullName: "Ayush Rai",
        avatar: "https://example.com/avatar.png",
        password: "secretpassword",
    });

    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    const decodedAccess = jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET);
    const decodedRefresh = jwt.verify(
        refreshToken,
        process.env.REFRESH_TOKEN_SECRET
    );

    assert.equal(decodedAccess.username, "ayushrai");
    assert.equal(decodedAccess.email, "ayush@example.com");
    assert.equal(decodedRefresh._id, user._id.toString());
});

test("Express app serves healthcheck, frontend, and enforces JWT auth", async () => {
    const { server, baseUrl } = await startTestServer();
    try {
        const health = await fetch(`${baseUrl}/api/v1/healthcheck`);
        assert.equal(health.status, 200);
        const healthBody = await health.json();
        assert.equal(healthBody.success, true);
        assert.equal(healthBody.data.status, "OK");

        const home = await fetch(`${baseUrl}/`);
        assert.equal(home.status, 200);
        const html = await home.text();
        assert.match(html, /StreamVault/);

        const unauth = await fetch(`${baseUrl}/api/v1/users/current-user`);
        assert.equal(unauth.status, 401);
        const unauthBody = await unauth.json();
        assert.equal(unauthBody.success, false);

        const badLogin = await fetch(`${baseUrl}/api/v1/users/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
        });
        assert.equal(badLogin.status, 400);
        const badLoginBody = await badLogin.json();
        assert.equal(badLoginBody.success, false);
    } finally {
        server.close();
    }
});
