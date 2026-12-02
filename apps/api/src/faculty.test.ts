import {describe,expect,it} from "vitest";
import request from "supertest";
import {createApp} from "./app.js";
describe("Faculty directory and teaching assignment access",()=>{
 const app=createApp(),id="000000000000000000000001";
 it("requires authentication for the faculty directory",async()=>{expect((await request(app).get("/api/v1/institutions/"+id+"/faculty")).status).toBe(401);});
 it("requires authentication for course instructor assignment",async()=>{expect((await request(app).patch("/api/v1/institutions/"+id+"/course-offerings/"+id+"/instructor").send({instructorId:id})).status).toBe(401);});
 it("requires authentication for timetable scheduling",async()=>{expect((await request(app).post("/api/v1/institutions/"+id+"/class-sessions").send({})).status).toBe(401);});
});
