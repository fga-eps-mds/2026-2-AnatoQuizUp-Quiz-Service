jest.mock("puppeteer", () => ({}));
import request from "supertest";
import { aplicacao } from "@/config/app";

describe("GET /ready", () => {
  it("deve responder 200 sem token interno nem autenticacao", async () => {
    const response = await request(aplicacao).get("/ready");

    expect(response.status).toBe(200);
  });
});
